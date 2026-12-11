// Digital twin: simulated world behind the mock hardware calls.
// The firmware (../firmware/sunseeker/sunseeker_main.cpp) is compiled unchanged against ./mock.
#include "mock/Arduino.h"
#include "mock/Wire.h"
#include "mock/Adafruit_ADS1X15.h"
#include "mock/esp_system.h"
#include "mock/driver/gpio.h"
#include "mock/Adafruit_MAX1704X.h"
#include "mock/esp_sleep.h"
#include <cstdio>
#include <cstdlib>
#include <random>
#include <vector>
#include <algorithm>
#include <string>

void setup(); void loop();
static void wake();
TwoWire Wire;

// ---------------- geometry (from CAD) ----------------
static const double TRACK = 0.140, VMAX = 0.32;            // VMAX: wheel speed at full PWM under load (=> PWM 80 ~ 0.10 m/s)
static const double CONTACTS[4][2] = {{-0.070, 0}, {0.070, 0}, {0, 0.040}, {0, -0.040}};
// front FL25, FR25, FL74, FR74 (ADS1115 0x49) and rear RR25, RL25, RR74, RL74 (ADS1115 0x4A); positions from cad_report.json
static const double FRONTP[4][2] = {{-0.0347, 0.0743}, {0.0347, 0.0743}, {-0.0800, 0.0180}, {0.0800, 0.0180}};
static const double REARP[4][2]  = {{0.0347, -0.0743}, {-0.0347, -0.0743}, {0.0800, -0.0180}, {-0.0800, -0.0180}};
static const double LDRP[4][2] = {{0, 0.080}, {0.080, 0}, {-0.0274, -0.0752}, {-0.080, 0}};
static const double BODY_R = 0.090;

// ---------------- energy model (battery-side watts; sources in BUILD.md) ----------------
static const double BATT_WH      = 2.5 * 3.7;          // Adafruit #328: 2500 mAh, 3.7 V nominal
static const double P_AWAKE      = 0.022 * 3.8;        // XIAO ESP32S3 running, on BAT (Seeed: 22 mA @ 3.8 V)
static const double P_SENSE      = 0.0019 * 3.3;       // 4 photocell dividers <=1.3 mA + 3x ADS1115 0.2 mA
static const double P_SOIL       = 0.005 * 5.0 / 0.9;  // SEN0193 5 mA from the 5 V boost
static const double P_BOOST_IDLE = 0.005 * 3.7;        // PowerBoost enabled, no load (Adafruit: 5 mA)
static const double P_EDGE_LEDS  = 8 * 0.005 * 3.3;    // QTRX-HD-01A max board current 5 mA each
static const double P_DRIVE      = 2 * 0.2 * 5.2 / 0.9;// 2 motors x 0.2 A @ 5.2 V through a 90% boost (physics.py, conservative)
static const double P_PUMP       = 0.5 * 5.2 / 0.9;    // pump 0.5 A @ 5.2 V (Adafruit #3910 datasheet figure)
static const double I_SLEEP      = 200e-6;             // sleep ceiling, A: datasheet figures sum to 136 uA (BUILD.md); the XIAO's 14 uA is a
                                                       // typical figure (no max published), so the twin uses 200 uA and bench step 9 must measure <= 200 uA

struct Fall { std::string what; };
struct Sample { double t, x, y, th, vL, vR, light, batt, soil; int boost, pump, leds, wake; };
std::vector<Sample>* REC = nullptr; int WAKE_NO = 0; double lastRec = -1e18;
int SLEEP_MOVING = 0, NO_BOOST = 0, LED_OFF_READS = 0, SLEEP_VIOL = 0;
bool TRACE=false;
struct World {
  double W, H;                 // desk size (m), desk spans [0,W]x[0,H]
  double x, y, th;             // pose; th = heading of body +y, CCW from world +y
  double vL = 0, vR = 0;
  double sunx, suny, sunr;     // bright patch
  double sunvx = 0, sunvy = 0; // m per hour (sun patch drifts over the day)
  double t_ms = 0;
  int duty[64] = {0};
  double soil = 1200, battWh = BATT_WH, battCap = BATT_WH;
  bool night = false, asleepOnce = false, charging = false;
  double pumpMs = 0, minEdge = 1e9, driveMs = 0;
  int powerViolations = 0, lowBattDrives = 0, pumpEmptyRuns = 0, noBoostCmds = 0, sleepViolations = 0, ledOffReads = 0;
  int pin[64] = {0};
  bool driving = false;
  std::mt19937 rng;
} S;

static void bodyToWorld(double bx, double by, double& wx, double& wy) {
  double fx = -sin(S.th), fy = cos(S.th), rx = cos(S.th), ry = sin(S.th);
  wx = S.x + bx * rx + by * fx; wy = S.y + bx * ry + by * fy;
}
static bool onDesk(double wx, double wy) { return wx >= 0 && wx <= S.W && wy >= 0 && wy <= S.H; }
static double edgeDist(double wx, double wy) { return std::min(std::min(wx, S.W - wx), std::min(wy, S.H - wy)); }
double light(double wx, double wy) {
  if (S.night) return 10;
  double h = S.t_ms / 3.6e6, sx = S.sunx + S.sunvx * h, sy = S.suny + S.sunvy * h;
  double d2 = (wx - sx) * (wx - sx) + (wy - sy) * (wy - sy);
  return 200 + 900 * exp(-d2 / (2 * S.sunr * S.sunr));
}

// wheel command from DRV8833 pin pair (slow-decay convention used by the firmware)
static double wheelCmd(int a, int b) {
  int A = S.duty[a], B = S.duty[b];
  if (A == 255 && B == 255) return 1e9;         // brake
  if (A == 0 && B == 0) return 2e9;             // coast
  if (A == 255) return (255 - B) / 255.0;       // forward
  if (B == 255) return -(255 - A) / 255.0;      // reverse
  return 0;
}
static void approach(double& v, double cmd, double dt) {
  if (cmd > 1.5e9) { double d = 0.3 * dt; v = fabs(v) <= d ? 0 : v - copysign(d, v); return; }   // coast
  if (cmd > 0.5e9) { double d = 0.6 * dt; v = fabs(v) <= d ? 0 : v - copysign(d, v); return; }   // brake (conservative)
  double target = cmd * VMAX; v += (target - v) * std::min(1.0, dt / 0.05);                     // 50 ms motor lag
}
static bool boostOn() { return S.pin[D3] == LOW; }
static void step(double dt) {
  double cL = wheelCmd(D6, D7), cR = wheelCmd(D8, D9);
  bool motorsPowered = (fabs(cL) < 0.5e9 && cL != 0) || (fabs(cR) < 0.5e9 && cR != 0);
  if (motorsPowered && !boostOn()) NO_BOOST++;
  if (!boostOn()) { cL = 2e9; cR = 2e9; }              // no motor supply: wheels just roll out
  approach(S.vL, cL, dt);
  double vRcmd = (cR > 0.5e9) ? cR : -cR;      // right motor mounted mirrored
  approach(S.vR, vRcmd, dt);
  double v = (S.vL + S.vR) / 2, w = (S.vR - S.vL) / TRACK;
  S.x += v * -sin(S.th) * dt; S.y += v * cos(S.th) * dt; S.th += w * dt;
  bool moving = fabs(S.vL) + fabs(S.vR) > 1e-4;
  double P = P_AWAKE;
  if (S.pin[D1] == HIGH) P += P_SENSE;
  if (boostOn()) P += P_BOOST_IDLE + P_SOIL;
  if (S.pin[D0] == HIGH) P += P_EDGE_LEDS;
  if (moving) { S.driveMs += dt * 1000; P += P_DRIVE; }
  if (S.duty[D10] > 0) {
    if (!boostOn()) NO_BOOST++;
    else { S.pumpMs += dt * 1000; P += P_PUMP; S.soil += 12.0 * 1.0 * dt; }   // 1 ml/s, 12 counts per ml
    if (motorsPowered) S.powerViolations++;
  }
  S.battWh -= P * dt / 3600;
  for (auto& c : CONTACTS) {
    double wx, wy; bodyToWorld(c[0], c[1], wx, wy);
    if (!onDesk(wx, wy)) { char b[200]; snprintf(b,200,"contact (%.3f,%.3f) left desk at pose x=%.3f y=%.3f th=%.0fdeg vL=%.3f vR=%.3f",c[0],c[1],S.x,S.y,S.th*57.3,S.vL,S.vR); throw Fall{b}; }
    S.minEdge = std::min(S.minEdge, edgeDist(wx, wy));
  }
  S.t_ms += dt * 1000;
  if (REC && S.t_ms - lastRec >= 50) { lastRec = S.t_ms; REC->push_back({S.t_ms, S.x, S.y, S.th, S.vL, S.vR, light(S.x, S.y), 100.0 * S.battWh / S.battCap, S.soil, boostOn(), S.duty[D10] > 0, S.pin[D0] == HIGH, WAKE_NO}); }
  static double lastTr = -1e18; if (TRACE && S.t_ms - lastTr >= 250 && ((lastTr = S.t_ms), true)) printf("t=%7.0f x=%.3f y=%.3f th=%5.0f vL=%+.3f vR=%+.3f dutyL=%d,%d R=%d,%d\n",S.t_ms,S.x,S.y,fmod(S.th*57.3,360),S.vL,S.vR,S.duty[D6],S.duty[D7],S.duty[D8],S.duty[D9]);
}

// ---------------- mocked Arduino / library API ----------------
long random(long lo, long hi) { std::uniform_int_distribution<long> d(lo, hi - 1); return d(S.rng); }
float max(float a, float b) { return a > b ? a : b; }
float min(float a, float b) { return a < b ? a : b; }
void analogWrite(int pin, int val) { S.duty[pin] = val; }
void pinMode(int, int) {}
void digitalWrite(int p, int v) { S.pin[p] = v; }
void analogReadResolution(int) {}
uint32_t millis() { return (uint32_t)(uint64_t)fmod(S.t_ms, 4294967296.0); }   // wraps after 49.7 days, like the real one
void delay(uint32_t ms) { for (uint32_t i = 0; i < ms; i++) step(0.001); }
int analogRead(int) { return 0; }
static int16_t edgeRead(const double P[2]) {         // QTRX-HD-01A through ADS1115 @ 860 SPS: ~1.3 ms per reading
  for (int k = 0; k < 13; k++) step(0.0001);
  double wx, wy; bodyToWorld(P[0], P[1], wx, wy);
  std::normal_distribution<double> n(0, 150);
  bool lit = S.pin[D0] == HIGH;                      // sensor GND switched off -> output pulled to VCC -> reads like a drop
  if (!lit) LED_OFF_READS++;
  return (int16_t)std::max(0.0, std::min(17600.0, ((onDesk(wx, wy) && lit) ? 2580 : 16700) + n(S.rng)));
}
int16_t Adafruit_ADS1115::readADC_SingleEnded(uint8_t ch) {
  if (addr == 0x49) return edgeRead(FRONTP[ch]);
  if (addr == 0x4A) return edgeRead(REARP[ch]);
  for (int k = 0; k < 9; k++) step(0.001);        // light channel at default 128 SPS ~9 ms
  if (S.pin[D1] != HIGH) return 0;                // divider unpowered
  double wx, wy; bodyToWorld(LDRP[ch][0], LDRP[ch][1], wx, wy);
  std::normal_distribution<double> n(0, 30);
  return (int16_t)std::max(0.0, std::min(32767.0, 15.0 * light(wx, wy) + n(S.rng)));
}
uint32_t analogReadMilliVolts(int pin) {           // SEN0193: ~2500 mV dry (200 counts) .. 1200 mV wet (2000 counts)
  if (pin != A2 || !boostOn()) return 0;             // SEN0193 is powered from the boost
  double m = std::max(200.0, std::min(2000.0, S.soil));
  std::normal_distribution<double> n(0, 15);
  return (uint32_t)(2500 - (m - 200) / 1800 * 1300 + n(S.rng));
}
float Adafruit_MAX17048::cellPercent() { return (float)std::max(0.0, 100.0 * S.battWh / S.battCap); }
float Adafruit_MAX17048::chargeRate() { return -0.5f; }                     // not used for plug detection any more
int digitalRead(int p) { return p == 40 ? (S.charging ? HIGH : LOW) : S.pin[p]; }   // USB_SENSE divider
esp_reset_reason_t esp_reset_reason() { return S.asleepOnce ? ESP_RST_DEEPSLEEP : ESP_RST_POWERON; }
int gpio_hold_en(gpio_num_t) { return 0; } int gpio_hold_dis(gpio_num_t) { return 0; } void gpio_deep_sleep_hold_en() {}
void esp_sleep_enable_timer_wakeup(uint64_t) {}
struct Slept {};
void esp_deep_sleep_start() {                    // 15 min asleep: soil dries, sleep current drains the cell
  if (fabs(S.vL) + fabs(S.vR) > 1e-4) SLEEP_MOVING++;   // firmware must be stopped before sleeping
  if (boostOn() || S.pin[D0] == HIGH || S.duty[D10] > 0) SLEEP_VIOL++;
  S.vL = S.vR = 0;
  S.t_ms += 15 * 60 * 1000.0; S.soil -= 2.5;     // ~60 ml (720 counts) used per 3 days
  S.battWh -= I_SLEEP * 3.7 * 0.25;
  S.asleepOnce = true;
  throw Slept{};
}
static void wake() { try { setup(); } catch (Slept&) {} }

// ---------------- scenarios ----------------
static double bestReachable() {
  double best = 0;
  for (double x = BODY_R; x <= S.W - BODY_R; x += 0.01)
    for (double y = BODY_R; y <= S.H - BODY_R; y += 0.01) best = std::max(best, light(x, y));
  return best;
}
struct Result { bool fell; std::string why; double ratio, minEdge, pumpMs, soilMin; int waterings; int powerV; int lowBattDrive; };

Result runScenario(unsigned seed, int wakes, double battStartFrac) {
  S = World(); S.rng.seed(seed);
  std::uniform_real_distribution<double> U(0, 1);
  S.W = 0.6 + U(S.rng) * 1.0; S.H = 0.5 + U(S.rng) * 0.4;
  S.x = BODY_R + 0.01 + U(S.rng) * (S.W - 2 * BODY_R - 0.02);
  S.y = BODY_R + 0.01 + U(S.rng) * (S.H - 2 * BODY_R - 0.02);
  S.th = U(S.rng) * 2 * M_PI;
  S.sunx = U(S.rng) * S.W; S.suny = U(S.rng) * S.H; S.sunr = 0.08 + U(S.rng) * 0.15;
  S.soil = 500 + U(S.rng) * 900; S.battWh = S.battCap * battStartFrac;
  Result r{}; double soilMin = 1e9;
  int pumpsBefore = 0;
  try {
    for (int k = 0; k < wakes; k++) {
      double pct = 100.0 * S.battWh / S.battCap, d0 = S.driveMs, p0 = S.pumpMs;
      wake();
      if (pct < 15.0 && S.driveMs > d0) r.lowBattDrive++;
      if (S.pumpMs > p0) pumpsBefore++;
      soilMin = std::min(soilMin, S.soil);
    }
  } catch (Fall& f) { r.fell = true; r.why = f.what; }
  r.ratio = light(S.x, S.y) / bestReachable();
  r.minEdge = S.minEdge; r.pumpMs = S.pumpMs; r.soilMin = soilMin; r.waterings = pumpsBefore;
  r.powerV = S.powerViolations;
  return r;
}

struct DayResult { bool fell; std::string why; double goodFrac; };
DayResult runDay(unsigned seed) {
  S = World(); S.rng.seed(seed);
  std::uniform_real_distribution<double> U(0, 1);
  S.W = 0.6 + U(S.rng) * 1.0; S.H = 0.5 + U(S.rng) * 0.4;
  S.x = BODY_R + 0.01 + U(S.rng) * (S.W - 2 * BODY_R - 0.02);
  S.y = BODY_R + 0.01 + U(S.rng) * (S.H - 2 * BODY_R - 0.02);
  S.th = U(S.rng) * 2 * M_PI;
  double ex = U(S.rng) * S.W, ey = U(S.rng) * S.H;          // sun patch drifts from (sunx,suny) to (ex,ey) over 10 h
  S.sunx = U(S.rng) * S.W; S.suny = U(S.rng) * S.H; S.sunr = 0.08 + U(S.rng) * 0.15;
  S.sunvx = (ex - S.sunx) / 10; S.sunvy = (ey - S.suny) / 10;
  S.soil = 1200;
  DayResult r{}; int good = 0, n = 0;
  try {
    for (int k = 0; k < 40; k++) { double d0 = S.driveMs; wake(); if (getenv("PERWAKE")) printf("w%d drove %.0fs light %.0f best %.0f pos %.2f,%.2f\n", k, (S.driveMs - d0) / 1000, light(S.x, S.y), bestReachable(), S.x, S.y); n++; if (light(S.x, S.y) >= 0.8 * bestReachable()) good++; }
  } catch (Fall& f) { r.fell = true; r.why = f.what; }
  r.goodFrac = n ? (double)good / n : 0;
  if (getenv("BADDAYS") && r.goodFrac < 0.3) printf("bad seed %u good %.2f desk %.2fx%.2f sunr %.2f\n", seed, r.goodFrac, S.W, S.H, S.sunr);
  return r;
}

// Days on one charge: real day/night cycle (10 h of daylight with the sun patch drifting to a new place
// every day, 14 h of night), until the gauge drops below 15% and the firmware stops driving.
struct BattResult { double days; double driveMinPerDay; double whPerDay; bool fell; };
BattResult runBattery(unsigned seed) {
  S = World(); S.rng.seed(seed);
  std::uniform_real_distribution<double> U(0, 1);
  S.W = 0.6 + U(S.rng) * 1.0; S.H = 0.5 + U(S.rng) * 0.4;
  S.x = BODY_R + 0.01 + U(S.rng) * (S.W - 2 * BODY_R - 0.02);
  S.y = BODY_R + 0.01 + U(S.rng) * (S.H - 2 * BODY_R - 0.02);
  S.th = U(S.rng) * 2 * M_PI; S.sunr = 0.08 + U(S.rng) * 0.15; S.soil = 1200;
  BattResult r{};
  try {
    for (int d = 0; d < 60; d++) {
      double t0 = S.t_ms / 3.6e6;
      double sx = U(S.rng) * S.W, sy = U(S.rng) * S.H, ex = U(S.rng) * S.W, ey = U(S.rng) * S.H;
      S.sunvx = (ex - sx) / 10; S.sunvy = (ey - sy) / 10;
      S.sunx = sx - S.sunvx * t0; S.suny = sy - S.sunvy * t0;    // patch starts at (sx,sy) this morning
      for (int k = 0; k < 96; k++) {
        S.night = k >= 40;
        if (getenv("TRACEDAY") && d >= atoi(getenv("TRACEDAY")) && k >= atoi(getenv("TRACEWAKE"))) TRACE = true;
        wake();
        if (100.0 * S.battWh / S.battCap < 15.0) { r.days = d + (k + 1) / 96.0; goto done; }
      }
    }
    r.days = 60;
  } catch (Fall& f) { r.fell = true; printf("BATTERY FALL seed %u day %.2f: %s\n", seed, S.t_ms / 8.64e7, f.what.c_str()); }
done:
  r.driveMinPerDay = S.driveMs / 60000.0 / std::max(r.days, 1e-9);
  r.whPerDay = (S.battCap - S.battWh) / std::max(r.days, 1e-9);
  return r;
}

int main(int argc, char** argv) {
  if (argc > 1 && std::string(argv[1]) == "play") {
    // ./twin play W H x y heading_deg sunx suny sunr soil battery_pct wakes night charging seed
    auto A = [&](int i, double d) { return argc > i ? atof(argv[i]) : d; };
    S = World(); S.rng.seed((unsigned)A(15, 1));
    S.W = A(2, 1.0); S.H = A(3, 0.7); S.x = A(4, 0.5); S.y = A(5, 0.35); S.th = A(6, 0) * M_PI / 180;
    S.sunx = A(7, 0.5); S.suny = A(8, 0.35); S.sunr = A(9, 0.15); S.soil = A(10, 1200);
    S.battWh = S.battCap * A(11, 100) / 100; int wakes = (int)A(12, 4); S.night = A(13, 0) > 0; S.charging = A(14, 0) > 0;
    std::vector<Sample> rec; REC = &rec; std::string fell; int done = 0;
    try { for (int k = 0; k < wakes; k++) { WAKE_NO = k; wake(); done++; if (k + 1 < wakes) S.t_ms += 0; } }
    catch (Fall& f) { fell = f.what; }
    printf("{\"fell\":%s,\"why\":\"%s\",\"wakes\":%d,\"minEdgeMm\":%.1f,\"driveS\":%.1f,\"pumpS\":%.1f,\"best\":%.0f,\"light\":%.0f,\"s\":[", fell.empty() ? "false" : "true", fell.c_str(), done, S.minEdge * 1000, S.driveMs / 1000, S.pumpMs / 1000, bestReachable(), light(S.x, S.y));
    for (size_t i = 0; i < rec.size(); i++) { auto& r = rec[i];
      printf("%s[%.0f,%.4f,%.4f,%.3f,%.3f,%.3f,%.0f,%.2f,%.0f,%d,%d,%d,%d]", i ? "," : "", r.t, r.x, r.y, r.th, r.vL, r.vR, r.light, r.batt, r.soil, r.boost, r.pump, r.leds, r.wake); }
    printf("]}\n"); return 0;
  }
  if (argc > 1 && std::string(argv[1]) == "battery") {
    int N = argc > 2 ? atoi(argv[2]) : 20, falls = 0, first = argc > 3 ? atoi(argv[3]) : 7000; std::vector<double> days, drv, wh;
    for (int i = 0; i < N; i++) {
      BattResult r = runBattery(first + i);
      if (r.fell) { falls++; continue; }
      days.push_back(r.days); drv.push_back(r.driveMinPerDay); wh.push_back(r.whPerDay);
    }
    if (days.empty()) days.push_back(0), drv.push_back(0), wh.push_back(0);
    std::sort(days.begin(), days.end());
    double md = 0, mdrv = 0, mwh = 0; int M = days.size(); for (int i = 0; i < M; i++) { md += days[i]; mdrv += drv[i]; mwh += wh[i]; } N = M;
    printf("BATTERY %d desks, day/night cycle until 15%%: falls %d | days per charge: mean %.1f, shortest %.1f, longest %.1f%s | driving %.1f min/day | %.2f Wh/day\n",
           N, falls, md / N, days.front(), days.back(), days.back() >= 60 ? "+ (simulation stops at 60)" : "", mdrv / N, mwh / N);
    printf("CHECKS  motor/pump commanded with boost off: %d | edge read with sensors unpowered: %d | asleep with boost/emitters/pump on: %d\n",
           NO_BOOST, LED_OFF_READS, SLEEP_VIOL);
    return 0;
  }
  if (argc > 1 && std::string(argv[1]) == "day") {
    int N = argc > 2 ? atoi(argv[2]) : 100, falls = 0, first = argc > 3 ? atoi(argv[3]) : 9000; std::vector<double> g, drv; double minEdgeAll = 1e9;
    for (int i = 0; i < N; i++) {
      DayResult r = runDay(first + i);
      if (r.fell) { falls++; printf("DAY FALL seed %d: %s\n", 9000 + i, r.why.c_str()); }
      g.push_back(r.goodFrac); minEdgeAll = std::min(minEdgeAll, S.minEdge); drv.push_back(S.driveMs / 60000.0);
    }
    std::sort(g.begin(), g.end()); double mean = 0; for (double v : g) mean += v; mean /= N;
    printf("DAY    %d full days (sun patch moving): falls %d | closest contact to edge %.1f mm | time in good light: mean %.0f%%, median %.0f%%, worst 10%% %.0f%%\n",
           N, falls, minEdgeAll * 1000, 100 * mean, 100 * g[N / 2], 100 * g[N / 10]);
    std::sort(drv.begin(), drv.end()); double dm = 0; for (double v : drv) dm += v; dm /= N;
    printf("DRIVE  minutes of driving per day: mean %.1f, worst %.1f\n", dm, drv.back());
    printf("CHECKS  motor/pump commanded with boost off: %d | edge read with sensors unpowered: %d | asleep with boost/emitters/pump on: %d\n", NO_BOOST, LED_OFF_READS, SLEEP_VIOL);
    return 0;
  }
  if (argc > 2) { TRACE = true; Result r = runScenario(atoi(argv[2]), 4, 1.0); printf("desk %.2fx%.2f fell=%d %s\n", S.W, S.H, r.fell, r.why.c_str()); return 0; }
  int N = argc > 1 ? atoi(argv[1]) : 300;
  int falls = 0, powerV = 0, lowBatt = 0; std::vector<double> ratios; double minEdge = 1e9;
  for (int i = 0; i < N; i++) {
    Result r = runScenario(1000 + i, 4, 1.0);              // one hour of daytime wake-ups
    if (r.fell) { falls++; printf("FALL seed %d: %s\n", 1000 + i, r.why.c_str()); }
    ratios.push_back(r.ratio); minEdge = std::min(minEdge, r.minEdge); powerV += r.powerV;
  }
  std::sort(ratios.begin(), ratios.end());
  int good = std::count_if(ratios.begin(), ratios.end(), [](double v) { return v >= 0.8; });
  printf("LIGHT  %d desks: falls %d | closest wheel/caster to edge %.1f mm | reached >=80%% of best light: %d/%d | median %.2f | p10 %.2f\n",
         N, falls, minEdge * 1000, good, N, ratios[N / 2], ratios[N / 10]);
  // plugged in to charge: daytime wake-ups with the cable in must never drive
  int chargeDrives = 0;
  for (int i = 0; i < 100; i++) {
    runScenario(3000 + i, 1, 1.0);                        // power-on, calibrate, first wake (may drive)
    S.charging = true; double d0 = S.driveMs;
    try { for (int k = 0; k < 8; k++) wake(); } catch (Fall& f) { printf("CHARGE FALL seed %d: %s\n", 3000 + i, f.what.c_str()); chargeDrives++; }
    if (S.driveMs > d0) chargeDrives++;
  }
  printf("CHARGE 100 desks, 8 daytime wake-ups each with the cable plugged in: drove %d times\n", chargeDrives);
  // long runs: 6 days, watering + battery rules
  int lf = 0, dry = 0, waterOK = 0;
  for (int i = 0; i < 40; i++) {
    Result r = runScenario(5000 + i, 96 * 6, 1.0);
    if (r.fell) lf++;
    if (r.soilMin < 300) dry++;
    if (r.waterings > 0) waterOK++;
    lowBatt += r.lowBattDrive; powerV += r.powerV;
  }
  printf("SLEEP  went to sleep while still rolling: %d times\n", SLEEP_MOVING);
  printf("6-DAY  40 runs: falls %d | soil fell below 300 (too dry) %d | runs that watered %d/40 | drove below 15%% battery %d | pump-while-driving %d\n",
         lf, dry, waterOK, lowBatt, powerV);
    printf("CHECKS  motor/pump commanded with boost off: %d | edge read with sensors unpowered: %d | asleep with boost/emitters/pump on: %d\n", NO_BOOST, LED_OFF_READS, SLEEP_VIOL);
  return 0;
}
