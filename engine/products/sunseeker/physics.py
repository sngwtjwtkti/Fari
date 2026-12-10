"""Sunseeker engineering checks. Run: python physics.py
Sourced specs are marked SRC; assumptions are marked ASSUME."""
import math

g = 9.81

# ---------------- Mass budget (grams) ----------------
mass = {
    "plant + soil in 12 cm nursery pot (ASSUME)": 600,
    "water, full 480 ml tank (CAD: 482 ml)": 480,
    "printed parts (from CAD volume, PETG 1.27 g/cm3)": None,  # filled from CAD
    "2x HPCB 100:1 gearmotor (SRC 9.5 g each)": 19,
    "2x 60x8 mm wheels (SRC 0.4 oz each)": 23,
    "peristaltic pump Adafruit #3910 (SRC 104 g)": 104,
    "2500 mAh LiPo Adafruit #328 (SRC 50 g)": 50,
    "soil sensor SEN0193 (SRC 15 g) + USB-C panel cable overmold (SRC 18 g) + MAX17048 board (SRC 2.6 g) + 8x QTRX (SRC 0.25 g)": 37.6,
    "other boards, wires, screws, tray (ALLOWANCE: several boards publish no weight; bench step 1 weighs the build)": 80,
}
try:
    import json
    mass["printed parts (from CAD volume, PETG 1.27 g/cm3)"] = json.load(open("cad_report.json"))["printed_mass_g"]
except Exception:
    mass["printed parts (from CAD volume, PETG 1.27 g/cm3)"] = 350
m_total = sum(mass.values()) / 1000
print("== Mass budget ==")
for k, v in mass.items():
    print(f"  {v:7.0f} g  {k}")
print(f"  TOTAL {m_total:.2f} kg\n")

# ---------------- Drive torque ----------------
r_wheel = 0.030                     # 60 mm wheel SRC
crr = 0.05                          # ASSUME conservative: silicone tyre + 2 ball casters on wood desk
a_target = 0.20                     # ASSUME gentle start, m/s^2
v_cruise = 0.10                     # ASSUME desk-safe speed, m/s
F = m_total * g * crr + m_total * a_target
tau_motor = F * r_wheel / 2         # two driven wheels
tau_kgcm = tau_motor / g * 100
stall_6v = 1.6                      # SRC HPCB 6V 100:1 stall torque, kg.cm (Pololu #3065)
I_stall_6v = 1.5                    # SRC HPCB stall current @6V
R_sense = 0.43                      # 1206 sense resistor on each DRV8833 AISEN/BISEN (E24 value)
I_limit = 0.2 / R_sense             # DRV8833 chopping current = 200 mV / R_ISEN (TI datasheet) = 0.465 A
stall_52 = stall_6v * 5.2 / 6       # stall torque scales ~linearly with voltage
limit = min(0.25 * stall_52, stall_52 * I_limit / (I_stall_6v * 5.2 / 6))  # <=25% of stall AND current-limited torque
print("== Drive ==")
print(f"  required per motor: {tau_kgcm:.3f} kg.cm")
print(f"  HPCB motor @5.2 V stall {stall_52:.2f} kg.cm, 25% continuous limit {limit:.3f} kg.cm")
print(f"  margin vs limit: {limit / tau_kgcm:.2f}x  -> {'PASS' if limit >= tau_kgcm else 'FAIL'}")
rpm_needed = v_cruise / (2 * math.pi * r_wheel) * 60
print(f"  wheel speed at {v_cruise} m/s: {rpm_needed:.0f} rpm (driven by PWM)\n")

# ---------------- Desk-edge stopping ----------------
sensor_lead = 0.034     # from CAD: cliff sensor 34.3 mm ahead of caster contact
loop_dt = 4 * 0.0013    # firmware edge loop: 4 ADS1115 readings at 860 SPS incl. I2C, s
decel = 0.6             # active braking, m/s^2 (ASSUME, motors shorted by DRV8833 brake mode)
stop = v_cruise * loop_dt + v_cruise ** 2 / (2 * decel)
print("== Edge safety ==")
print(f"  stopping distance at {v_cruise} m/s: {stop * 1000:.1f} mm vs sensor lead {sensor_lead * 1000:.0f} mm "
      f"-> {'PASS' if stop < sensor_lead * 0.5 else 'FAIL'} (needs 2x safety margin)")
v_max_safe = math.sqrt(2 * decel * (sensor_lead / 2))
print(f"  max safe speed with 2x margin: {v_max_safe:.2f} m/s\n")

# ---------------- Tip-over ----------------
cg_h = 0.090            # ASSUME from CAD layout, full tank + pot, m
half_base = 0.040       # wheel axle to caster, CAD 40 mm
a_tip = g * half_base / cg_h
print("== Tip-over ==")
print(f"  tips forward only above {a_tip:.1f} m/s^2 deceleration; braking uses {decel} -> "
      f"{'PASS' if a_tip > 3 * decel else 'FAIL'}\n")

# ---------------- Caster load (the "few pounds" question) ----------------
# CAD: wheels touch at z=0, casters sit 0.15 mm above the desk, so the wheels carry the
# weight and a caster only takes load when the body rocks onto it.
m_fwd = {"battery +33 mm": (50, 0.033), "pump -55 mm": (104, -0.055)}  # off-centre masses, CAD positions
cg_y = sum(mm * y for mm, y in m_fwd.values()) / (m_total * 1000)
static_rear = m_total * g * abs(cg_y) / half_base           # rocks onto the caster on the heavy side
brake_shift = m_total * decel * cg_h / half_base            # extra load on front caster when braking
accel_shift = m_total * a_target * cg_h / half_base
worst = max(static_rear + accel_shift, brake_shift)
pololu_limit = 3 * 4.448                                    # "a few pounds" read as 3 lb, N
print("== Caster load ==")
print(f"  CG offset {cg_y * 1000:.1f} mm toward the pump; static caster load {static_rear:.2f} N")
print(f"  worst case {worst:.2f} N ({worst / g * 1000:.0f} g) vs ~{pololu_limit:.1f} N (3 lb) -> "
      f"{'PASS' if worst < pololu_limit / 2 else 'FAIL'} with 2x margin\n")

# ---------------- Battery ----------------
# Asleep (deep sleep, boost off, edge sensors / photocells unpowered): every always-on load, datasheet figures.
sleep_uA = {
    "XIAO ESP32S3 deep sleep (Seeed, typ, @3.8 V)": 14,
    "MCP73871 charger, no USB (Microchip max)": 50,
    "PowerBoost EN pull-up 200k held low (4.2 V / 200k, Adafruit schematic)": 21,
    "TPS61090 shutdown (TI max)": 1,
    "PowerBoost LBO divider 1.87M + 340k (Adafruit schematic)": 1.9,
    "MAX17048 active (ADI max; it hibernates at 4 uA when idle)": 40,
    "3x ADS1115 power-down (TI max 2 uA each)": 6,
    "2x IRLB8721 leakage (Infineon max 1 uA each)": 2,
}
sleep_total = sum(sleep_uA.values())
print("== Sleep current (between wake-ups) ==")
for k, v in sleep_uA.items():
    print(f"  {v:6.1f} uA  {k}")
print(f"  total {sleep_total:.1f} uA -> twin uses a 200 uA ceiling; bench step 9 must measure <= 200 uA")
print(f"  = {sleep_total * 24 / 1000:.1f} mAh/day ({200 * 24 / 1000:.1f} mAh/day at the ceiling) of a 2500 mAh cell\n")
# Awake + driving: simulated in the digital twin (twin/world.cpp energy model, firmware unchanged), day/night cycle,
# 100 random desks, sun patch moving to a new place every day, until the gauge reads 15% and driving stops.
try:
    twin = open("twin/battery_result.txt").read().strip()
except Exception:
    twin = "(run: cd twin && ./twin battery 100 > battery_result.txt)"
print("== Battery (digital twin) ==")
print("  " + twin + "\n")

# ---------------- Peak current ----------------
peak = 2 * I_limit + 0.005         # boost feeds only the DRV8833s (stall capped by their current limit) + soil sensor 5 mA
print("== Power rail ==")
print(f"  worst case both motors stalled (current-limited to {I_limit:.3f} A each by {R_sense} ohm sense resistors) + soil sensor: "
      f"{peak:.2f} A vs PowerBoost 1000C 1.0 A rated output -> {'PASS' if peak <= 1.0 else 'FAIL'}; firmware never runs pump with motors;"
      f" the controller runs straight from the cell, so a boost dip cannot reset it\n")

# ---------------- Water ----------------
tank_ml = 480
dose_ml = 60      # ASSUME per watering for a 12 cm pot (firmware DOSE_ML; tune per plant)
print("== Water ==")
print(f"  {tank_ml // dose_ml} waterings per fill; at one every ~3 days = ~{tank_ml // dose_ml * 3} days per fill")
