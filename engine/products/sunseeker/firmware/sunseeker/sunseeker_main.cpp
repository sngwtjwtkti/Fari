// Sunseeker firmware - Seeed XIAO ESP32S3 (Arduino-ESP32 core 4.x)
// Libraries: Adafruit ADS1X15, Adafruit MAX1704X
//
// Power architecture
//   LiPo 2500 mAh -> XIAO BAT pads (controller + 3V3 rail, always on; 14 uA in deep sleep)
//                 -> PowerBoost 1000C BAT (charger + 5 V boost). The boost feeds ONLY the two DRV8833
//                    boards (motors, pump) and the soil sensor. It is switched OFF between wake-ups through
//                    its EN pin (TPS61090 load disconnect: <1 uA), so none of them can draw anything asleep.
//
// Pin map
//   D0  EDGE_PWR        gate of IRLB8721 #1, which switches the GND of all 8 edge sensors: HIGH = sensors on.
//                       (Their CTRL pins are left unconnected. Holding CTRL low would NOT do: each board's
//                        10k CTRL pull-up would then draw 0.33 mA, 2.6 mA for eight - Pololu schematic.)
//                       100k gate pull-down keeps them off while the controller boots.
//   D1  SENSE_PWR       powers the 4 photocell dividers (10k each) only while measuring
//   D2  (A2) SOIL       DFRobot SEN0193 analog output (0-3.0 V, higher = drier); sensor powered from the boost
//   D3  BOOST_OFF       gate of IRLB8721 #2, which pulls PowerBoost EN to GND: HIGH = boost off.
//                       10k pull-up from the gate to 3V3 keeps the boost OFF while the controller boots
//                       (D6/D7 are UART0 pins and toggle during boot; with the boost off nothing can move)
//                       (EN is pulled to VBAT by the board's 200k; a 3.3 V pin cannot drive it high
//                        directly because the TPS61090 needs 0.8 x VBAT = 3.36 V on a full cell)
//   D4 / D5             I2C SDA / SCL (pull-ups on the always-on 3V3 rail):
//                         ADS1115 0x48 light   ch0 front, ch1 right, ch2 back, ch3 left
//                         ADS1115 0x49 front edge  ch0 FL25, ch1 FR25, ch2 FL74, ch3 FR74  (ADDR -> VDD)
//                         ADS1115 0x4A rear edge   ch0 RR25, ch1 RL25, ch2 RR74, ch3 RL74  (ADDR -> SDA)
//                         MAX17048 fuel gauge 0x36
//   D6, D7              DRV8833 #1 AIN1/AIN2 -> left motor
//   D8, D9              DRV8833 #1 BIN1/BIN2 -> right motor
//   D10                 DRV8833 #2 AIN1 -> pump (AIN2 tied to GND)
//   GPIO40 (MTDO pad, under the board)  USB_SENSE: PowerBoost USB (VBUS) through 68k / 100k divider
//                       (5 V -> 2.98 V, 5.25 V -> 3.13 V): HIGH = cable plugged in. Works whether or not the
//                       cell is still charging, unlike the gauge's charge rate, which falls to 0 when full.
//
// Edge sensors: 8x Pololu QTRX-HD-01A (optimal 10 mm, max 30 mm; sensors sit 13 mm above the desk).
// Unpowered (GND open) they read like a drop (output pulled to VCC), so the robot can never drive blind.
// Layout: 25 deg pairs at r = 82 mm (+-34.7, +-74.3) and side pairs just outboard of the wheels (+-80, +-18),
// front and rear, from the approach-angle analysis and the twin: at every angle the robot can drive toward an
// edge, a sensor crosses it before any wheel or caster.

#include <Arduino.h>
#include <Wire.h>
#include <Adafruit_ADS1X15.h>
#include "Adafruit_MAX1704X.h"
#include "esp_sleep.h"
#include "esp_system.h"
#include "driver/gpio.h"

// ---------- tuning ----------
const uint32_t WAKE_INTERVAL_S = 15 * 60;   // check every 15 minutes
const uint16_t SOIL_DRY_MV     = 2300;      // factory-calibrated per unit (BUILD.md bench step 6)
const float    PUMP_ML_PER_S   = 1.0f;      // factory-calibrated per unit (BUILD.md bench step 7)
const float    DOSE_ML         = 60.0f;
const float    TANK_ML         = 480.0f;    // from CAD
const uint8_t  DRIVE_PWM       = 80;        // ~0.1 m/s under load
const uint8_t  TURN_PWM        = 70;
const float    WHEEL_TRACK_M   = 0.140f;
const float    SPEED_MPS       = 0.10f;
const float    MIN_DAYLIGHT    = 2000;      // summed light counts; below this it is night, stay put
const float    FLAT_FRAC       = 0.02f;     // light difference across the body below 2% of the mean = at the peak
const float    AIM_DEG         = 15.0f;
const uint32_t STEP_MS         = 500;
const uint32_t MAX_SEEK_MS     = 90000;
const int      MAX_EDGE_HITS   = 3;
const int      MIN_LEGS        = 4;         // first search of the day: look around at least this many legs
const int      MAX_LEGS        = 14;        // search legs per wake-up
const int      LEG_BUDGET      = 40;        // search legs per day while no direct sun is found (~5 min of driving)
const float    SUN_RATIO       = 2.0f;      // "in direct sun" = at least 2x the darkest reading seen today
const uint32_t LEG_MS          = 4000;
const int      STALL_STEPS     = 4;         // climbing steps without a 1% gain = circling the peak: park
const float    STAY_FRAC       = 0.95f;     // next wake-up: stay parked while the light is >= 95% of the parked reading
const float    BATT_NO_DRIVE   = 15.0f;
const float    BATT_CRITICAL   = 5.0f;

const int EDGE_PWR = D0, SENSE_PWR = D1, SOIL_PIN = A2, BOOST_OFF = D3, USB_SENSE = 40;
const int L1 = D6, L2 = D7, R1 = D8, R2 = D9, PUMP = D10;

Adafruit_ADS1115 light, frontEdge, rearEdge;
Adafruit_MAX17048 gauge;
RTC_DATA_ATTR float tankLeftMl = TANK_ML;
RTC_DATA_ATTR int   frontThresh[4], rearThresh[4];
RTC_DATA_ATTR float bestToday = 0;          // brightest reading seen today (reset at night)
RTC_DATA_ATTR int   legsToday = 0;
RTC_DATA_ATTR float parkedLight = 0;        // light where it last parked
RTC_DATA_ATTR float dayMin = 1e9;           // darkest reading seen today (ambient / shade level)

void blink(int n);

// ---------- power switches ----------
void boost(bool on) {
  digitalWrite(BOOST_OFF, on ? LOW : HIGH);
  if (on) delay(20);                        // TPS61090 soft start into the 100 uF output capacitor
}
void edgeSensors(bool on) { digitalWrite(EDGE_PWR, on ? HIGH : LOW); if (on) delay(2); }
void sensePower(bool on) { digitalWrite(SENSE_PWR, on ? HIGH : LOW); if (on) delay(5); }

// ---------- motors ----------
void motor(int a, int b, int pwm) {           // pwm -255..255; DRV8833 slow-decay drive
  if (pwm > 0)      { analogWrite(a, 255); analogWrite(b, 255 - pwm); }
  else if (pwm < 0) { analogWrite(a, 255 + pwm); analogWrite(b, 255); }
  else              { analogWrite(a, 255); analogWrite(b, 255); }   // both high = brake
}
void drive(int l, int r) { motor(L1, L2, l); motor(R1, R2, -r); }   // right motor mounted mirrored
void brake() { drive(0, 0); delay(250); }        // hold the brake until fully stopped (stop takes ~0.17 s)
void coast() { analogWrite(L1, 0); analogWrite(L2, 0); analogWrite(R1, 0); analogWrite(R2, 0); }

// ---------- edge sensors ----------
// QTRX: desk under it reflects -> low reading; nothing under it -> high reading.
// ADS1115 default gain (+-6.144 V): 3.3 V ~ 17600 counts; 860 SPS -> ~1.3 ms per reading incl. I2C.
int readFront(int i) { return frontEdge.readADC_SingleEnded(i); }
int readRear(int i)  { return rearEdge.readADC_SingleEnded(i); }
bool edgeAhead(bool forward) {
  for (int i = 0; i < 4; i++) {
    if (forward ? readFront(i) > frontThresh[i] : readRear(i) > rearThresh[i]) return true;
  }
  return false;
}
void calibrateEdges() {                       // at power-on, robot standing on the desk
  edgeSensors(true);
  for (int i = 0; i < 4; i++) {
    long f = 0, r = 0;
    for (int k = 0; k < 32; k++) { f += readFront(i); r += readRear(i); delay(2); }
    f /= 32; r /= 32;
    frontThresh[i] = f + (17600 - f) / 2;
    rearThresh[i]  = r + (17600 - r) / 2;
  }
  edgeSensors(false);
}

struct Light { float f, r, b, l, total; };
Light readLight() {                           // SENSE_PWR must be on
  Light L;
  L.f = light.readADC_SingleEnded(0); L.r = light.readADC_SingleEnded(1);
  L.b = light.readADC_SingleEnded(2); L.l = light.readADC_SingleEnded(3);
  L.total = L.f + L.r + L.b + L.l;
  return L;
}
bool inSun(const Light& L) { dayMin = min(dayMin, L.total); return L.total >= SUN_RATIO * dayMin; }
bool searchDone(const Light& L) { return legsToday >= MIN_LEGS && (inSun(L) || legsToday >= LEG_BUDGET); }
bool lightFlat(const Light& L) { return hypot(L.f - L.b, L.r - L.l) < FLAT_FRAC * L.total / 4; }

// ---------- safe motion primitives (boost and edge LEDs must be on) ----------
bool moveFor(int pwm, uint32_t ms) {
  bool forward = pwm > 0;
  if (edgeAhead(forward)) return false;
  uint32_t t0 = millis();
  drive(pwm, pwm);
  while (millis() - t0 < ms) {
    if (edgeAhead(forward)) { brake(); return false; }   // one check = 4 readings = ~5.2 ms
  }
  brake();
  return true;
}
// An in-place spin sweeps the wheels round a 70 mm circle, so it is only allowed when no sensor sees an edge
// (in every direction some sensor reaches at least 73.6 mm from the centre). Near one edge it steps away first;
// boxed in (edges seen ahead and behind, e.g. in a corner) it refuses and the caller parks.
bool rotateDeg(float deg) {
  for (int tries = 0; tries < 3; tries++) {
    bool f = edgeAhead(true), r = edgeAhead(false);
    if (!f && !r) {
      float arc = fabs(deg) * DEG_TO_RAD * WHEEL_TRACK_M / 2;
      uint32_t ms = arc / SPEED_MPS * 1000;
      int s = deg > 0 ? TURN_PWM : -TURN_PWM;
      drive(s, -s); delay(ms); brake(); delay(150);
      return true;
    }
    if (f && r) return false;
    if (f) moveFor(-DRIVE_PWM, 400); else moveFor(DRIVE_PWM, 400);
  }
  return false;
}

// ---------- behaviours ----------
// Gradient climb toward the brighter side; when the light is even all round but dimmer than the best
// seen today (or on the first search of the day), drive zig-zag search legs.
void seekSun() {
  boost(true); edgeSensors(true);
  uint32_t t0 = millis();
  int edgeHits = 0, legs = 0, stall = 0;
  float seekBest = 0, climbBest = 0;
  Light L;
  while (millis() - t0 < MAX_SEEK_MS) {
    L = readLight();
    bestToday = max(bestToday, L.total);
    seekBest = max(seekBest, L.total);
    if (L.total > climbBest * 1.01f) { climbBest = L.total; stall = 0; } else stall++;
    if (lightFlat(L) || stall >= STALL_STEPS) {              // on a peak: light even all round, or circling it
      bool dimmer = L.total < 0.85f * bestToday;
      if (!dimmer && searchDone(L)) break;                    // on the brightest spot (or today's search budget is spent)
      if (legs >= MAX_LEGS) { bestToday = seekBest; break; }  // the earlier peak is gone (sun moved off the desk):
                                                              // lower the bar so the next wake-up doesn't search again
      if (!rotateDeg(legs % 2 ? 100 : -80 + random(-20, 20))) break;   // zig-zag sweep; boxed in: park
      if (!moveFor(DRIVE_PWM, LEG_MS)) moveFor(-DRIVE_PWM, 0.04 / SPEED_MPS * 1000);
      legs++; legsToday++; stall = 0; climbBest = 0;
      continue;
    }
    float heading = atan2(L.r - L.l, L.f - L.b) * RAD_TO_DEG;   // + = brighter to the right
    if (fabs(heading) > AIM_DEG && !rotateDeg(heading)) break;        // can't turn safely here: park
    if (!moveFor(DRIVE_PWM, STEP_MS)) {
      moveFor(-DRIVE_PWM, 0.04 / SPEED_MPS * 1000);         // always back off 40 mm from an edge
      if (++edgeHits >= MAX_EDGE_HITS || !rotateDeg(120)) break;
    }
  }
  coast(); edgeSensors(false); boost(false);
  parkedLight = readLight().total;
}
void daytime() {
  Light L = readLight();
  if (L.total < MIN_DAYLIGHT) { bestToday = 0; legsToday = 0; dayMin = 1e9; return; }   // night: stay put, reset the day
  bestToday = max(bestToday, L.total);
  bool onPeak = searchDone(L) && L.total >= STAY_FRAC * parkedLight && L.total >= 0.85f * bestToday;
  if (!onPeak) seekSun();                                   // the motors stay unpowered when nothing changed
}
void waterIfDry() {
  boost(true); delay(500);                                  // SEN0193 runs from the boost; let its output settle
  long mv = 0;
  for (int k = 0; k < 16; k++) mv += analogReadMilliVolts(SOIL_PIN);
  mv /= 16;
  if (mv <= SOIL_DRY_MV) { boost(false); return; }          // moist enough
  if (tankLeftMl < DOSE_ML) { boost(false); blink(6); return; }   // tank empty: signal, never run the pump dry
  coast();                                                  // never run the pump with the motors
  analogWrite(PUMP, 255);
  delay(DOSE_ML / PUMP_ML_PER_S * 1000);
  analogWrite(PUMP, 0);
  boost(false);
  tankLeftMl -= DOSE_ML;
}

void blink(int n) {
  for (int i = 0; i < n; i++) { digitalWrite(LED_BUILTIN, LOW); delay(150); digitalWrite(LED_BUILTIN, HIGH); delay(150); }
}

void goToSleep() {
  coast(); analogWrite(PUMP, 0);
  sensePower(false); edgeSensors(false); boost(false);
  const int held[] = {EDGE_PWR, SENSE_PWR, BOOST_OFF};      // keep edge sensors, photocells and the boost off while asleep
  for (int p : held) gpio_hold_en((gpio_num_t)p);
  gpio_deep_sleep_hold_en();
  esp_sleep_enable_timer_wakeup((uint64_t)WAKE_INTERVAL_S * 1000000ULL);
  esp_deep_sleep_start();
}

// Every wake-up from deep sleep starts here; RTC_DATA_ATTR variables keep their values.
void setup() {
  pinMode(BOOST_OFF, OUTPUT); digitalWrite(BOOST_OFF, HIGH);   // set the levels first, then release the sleep hold,
  pinMode(EDGE_PWR, OUTPUT); digitalWrite(EDGE_PWR, LOW);      // so the pins never glitch
  pinMode(SENSE_PWR, OUTPUT); digitalWrite(SENSE_PWR, LOW);
  const int held[] = {EDGE_PWR, SENSE_PWR, BOOST_OFF};
  for (int p : held) gpio_hold_dis((gpio_num_t)p);
  pinMode(USB_SENSE, INPUT);
  pinMode(LED_BUILTIN, OUTPUT); digitalWrite(LED_BUILTIN, HIGH);
  const int outs[] = {L1, L2, R1, R2, PUMP};
  for (int p : outs) { pinMode(p, OUTPUT); analogWrite(p, 0); }
  analogReadResolution(12);
  Wire.begin();
  light.begin(0x48);
  frontEdge.begin(0x49); frontEdge.setDataRate(RATE_ADS1115_860SPS);
  rearEdge.begin(0x4A);  rearEdge.setDataRate(RATE_ADS1115_860SPS);
  gauge.begin();

  if (esp_reset_reason() != ESP_RST_DEEPSLEEP) {           // power-on / refill reset (button)
    tankLeftMl = TANK_ML;
    bestToday = 0; legsToday = 0; parkedLight = 0; dayMin = 1e9;
    calibrateEdges();
  }

  float batt = gauge.cellPercent();
  bool charging = digitalRead(USB_SENSE) == HIGH;          // cable plugged in: never drive off with it
  sensePower(true);
  if (batt >= BATT_CRITICAL) waterIfDry();
  if (charging) { /* stay put */ }
  else if (batt >= BATT_NO_DRIVE) daytime();
  else blink(3);                                            // "charge me" signal
  goToSleep();
}

void loop() {}                                              // never reached: setup() ends in deep sleep
