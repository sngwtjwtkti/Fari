# Sunseeker — build sheet (rev C)

A self-driving plant pot. It finds the brightest spot on your desk, waters the plant when the soil is dry, and never drives off the edge.

## Spec and results

| Requirement | Result | How it was checked |
| --- | --- | --- |
| Never falls off the desk | 0 falls in 1,000 random desks, 500 full days and 100 multi-week runs; closest wheel or caster to an edge: 4.4 mm | Digital twin: the real firmware running against a physics model of the robot |
| Finds the light | In good light (≥80% of the best spot) 90% of the day on average; median 98% | Digital twin, sun patch moving across the desk all day |
| Battery | Mean 44.9 days per charge, shortest 17.1 days | Digital twin, day/night cycle, until the gauge reads 15% |
| Driving | 3.6–6.8 minutes per day on average | Digital twin |
| Water | 482 ml tank, 8 doses of 60 ml | CAD volume |
| Never drives off while charging | 0 drives in 100 plugged-in tests (92 without the guard) | Digital twin, with a negative control |
| Strength | 0.053 mm sag at 3× full load, safety factor 32.9 | gmsh + CalculiX stress simulation of the real chassis |
| Fit | 0 mm³ interference between any two parts; sensor pockets fully inside the floor | CAD fit checks (`cad_report.json`) |
| Firmware | Compiles for the real chip with all warnings on: 0 warnings, 10% of flash | arduino-cli, ESP32-S3 core 4.0.0 |

## What rev C changed, and why

1. **Edge sensors.** The QTR-1A works best at 3 mm, but the sensors sit 11–13 mm above the desk, and its LED drew 17 mA all the time. Replaced with 8× Pololu QTRX-HD-01A (best at 10 mm, 5 mA). Their power is cut completely between moves.
2. **Sleep power.** The old design idled at about 2 mA. Now the controller deep-sleeps at 14 µA, and the boost converter, motor drivers, pump, soil sensor, edge sensors and light sensors are all switched off. The sleep total from datasheet figures is 136 µA (table below). The PowerBoost's own 5 mA no longer counts, because it is off.
3. **A trap found in Pololu's schematic.** Turning the edge sensors' LEDs off through their CTRL pin would still draw 2.6 mA, through a 10k pull-up on each board. So the sensors' ground is switched with a MOSFET instead.
4. **Driving 39 → 4–7 minutes a day.** The twin showed every wake-up circling the light peak for the full 90 seconds. The firmware now:
   - parks when four steps in a row gain less than 1%;
   - stays parked while the light holds at 95% of its parked level;
   - searches for direct sun (2× the day's shade level) with a daily budget of 40 search legs.

   Time in good light went up from 88% to 90% while driving fell by about 85%. Battery life went from 4.2 days to 17–60+ days.
5. **Corner trap.** A 60-day twin run found one fall: boxed into a corner, the robot spun even though a wheel's turning circle crossed the edge. Spins are now refused unless no sensor sees an edge. Boxed in, it parks.
6. **Charging.** It never drives while the cable is in. A divider (68k/100k) from the PowerBoost USB pad to the XIAO's spare MTDO pad (GPIO40, under the board) reads the cable directly. The fuel gauge's charge rate was tried first and rejected: it falls to zero once the cell is full, while the cable is still in.
7. **Boot safety.** Two UART pins drive a motor input and toggle at boot. A pull-up keeps the boost off until the firmware takes over, so nothing can twitch.
8. **Mechanics.**
   - Side edge sensors moved outboard of the wheels, to (±80, ±18) mm; the twin re-verified 0 falls.
   - Wheel wells narrowed to 11 mm.
   - Base round reduced to 3 mm, so all 8 sensor pockets sit in flat floor.
   - USB-C charge port added at the back, routed above the pump.
   - Pump moved 10 mm back to make room for the electronics deck.
9. **Current limit.** The sense resistors changed to 0.43 Ω, so both motors stalled draw 0.94 A, within the PowerBoost's 1 A rating. Torque margin is unchanged at 1.69×.

## Sleep current (datasheet figures)

| Load | µA |
| --- | --- |
| XIAO ESP32S3 deep sleep (Seeed, typical) | 14 |
| MCP73871 charger, no USB (Microchip max) | 50 |
| PowerBoost EN pull-up held low (4.2 V / 200 kΩ, Adafruit schematic) | 21 |
| TPS61090 boost shut down (TI max) | 1 |
| PowerBoost low-battery divider (Adafruit schematic) | 1.9 |
| MAX17048 gauge (ADI max active; idles at 4) | 40 |
| 3× ADS1115 powered down (TI max) | 6 |
| 2× IRLB8721 off (Infineon max) | 2 |
| **Total** | **136** |

The twin uses a 200 µA ceiling, because the XIAO publishes only a typical figure. Bench step 9 measures it.

## Parts list

| # | Part | Qty | Unit price | Source |
| --- | --- | --- | --- | --- |
| 1 | Seeed XIAO ESP32S3 | 1 | $7.49 | seeedstudio.com |
| 2 | Pololu 100:1 Micro Metal Gearmotor HPCB 6V (#3065) | 2 | $26.45 | pololu.com/product/3065 |
| 3 | Pololu wheel 60×8 mm pair (#1424) | 1 | $6.75 | pololu.com/product/1424 |
| 4 | Pololu ball caster 1/2" plastic (#952) | 2 | $2.95 | pololu.com/product/952 |
| 5 | Pololu DRV8833 dual motor driver carrier (#2130) | 2 | $4.95 | pololu.com/product/2130 |
| 6 | Pololu QTRX-HD-01A reflectance sensor (#4401) | 8 | $3.75 | pololu.com/product/4401 |
| 7 | Adafruit ADS1115 16-bit ADC (#1085) | 3 | $14.95 | adafruit.com/product/1085 |
| 8 | DFRobot SEN0193 capacitive soil sensor | 1 | $5.90 | dfrobot.com (SEN0193) |
| 9 | Adafruit peristaltic pump 5–6 V (#3910) | 1 | $24.95 | adafruit.com/product/3910 |
| 10 | Adafruit PowerBoost 1000C (#2465) | 1 | $19.95 | adafruit.com/product/2465 |
| 11 | Adafruit MAX17048 fuel gauge (#5580) | 1 | £5.70 | The Pi Hut (ADA5580) |
| 12 | Adafruit LiPo 3.7 V 2500 mAh (#328) | 1 | $14.95 | adafruit.com/product/328 |
| 13 | Adafruit IRLB8721 N-MOSFET (#355) | 2 | $2.25 | adafruit.com/product/355 |
| 14 | Adafruit USB-C to Micro-B panel-mount cable (#4056) | 1 | £4.60 | The Pi Hut |
| 15 | Adafruit photocell (#161) | 4 | $0.95 | adafruit.com/product/161 |
| 16 | Passives: 5× 10 kΩ, 2× 100 kΩ, 1× 68 kΩ, 4× 0.43 Ω 1206 | 1 set | live quote pending | Digi-Key / Mouser |
| 17 | Wire, JST-PH leads, M2 ×8 and M3 ×2 screws | 1 set | live quote pending | any |
| 18 | Printed parts: chassis, tank, bezel (430 cm³ PETG, 547 g) | 1 set | live quote pending | Craftcloud / JLC3DP |

**Priced so far: $231.84 plus £10.30.** Lines 16–18 get live prices as soon as the supplier logins are connected.

The tank must be watertight: order it in SLA resin, or FDM PETG with 4+ perimeters and a food-safe sealant coat.

## Wiring

- **Battery.** One cell feeds three things in parallel through JST-PH: the PowerBoost BAT input, the XIAO BAT pads (the controller runs straight from the cell), and the MAX17048 board.
- **PowerBoost 5 V.** Feeds VM on both DRV8833 boards and the SEN0193 VCC only.
- **MOSFET #1 (edge sensors).** Gate to D0, with 100 kΩ to GND. Source to GND. Drain to the GND of all 8 QTRX boards. The QTRX VCC goes to 3V3. Leave their CTRL pins unconnected.
- **MOSFET #2 (boost switch).** Gate to D3, with 10 kΩ to 3V3. Source to GND. Drain to the PowerBoost EN pad.
- **Photocells.** Each runs from D1 to its photocell, then 10 kΩ to GND. The four midpoints go to ADS1115 0x48 channels 0–3: front, right, back, left.
- **Edge sensors to ADS1115s.**
  - 0x49 (ADDR to VDD), front: FL25, FR25, FL-side, FR-side.
  - 0x4A (ADDR to SDA), rear: RR25, RL25, RR-side, RL-side.
- **Soil sensor.** Its signal goes to D2.
- **Cable detect.** PowerBoost USB pad, then 68 kΩ to the XIAO MTDO pad (GPIO40, back of the board), then 100 kΩ to GND.
- **Motors and pump.**
  - D6/D7: left motor.
  - D8/D9: right motor.
  - D10: pump on DRV8833 #2 AIN1 (AIN2 to GND).
  - Fit the 0.43 Ω sense resistors on both drivers: cut the ISEN traces, solder the 1206 resistors.

## Assembly (about 75 minutes, light soldering)

1. Press each motor into its clamp block, shaft outward; press on the wheels.
2. Screw both ball casters under the floor.
3. Fit the 8 edge sensors into their pockets under the floor, sensor side down. Fix each with one M2 screw and feed its wires up through the slot.
4. Stick the battery on the floor at the front. Clip the printed electronics tray over it, holding the XIAO, 3× ADS1115 and the gauge.
5. On the floor between battery and pump, mount the PowerBoost and both MOSFETs behind the motor clamps, and both DRV8833 boards between the clamps. Wire as above.
6. Screw the USB-C panel socket to the back wall boss (2× M3) and plug its micro-B end into the PowerBoost.
7. Fix the pump in the rear bay. Run the intake tube into the tank and the outlet to the bezel nozzle.
8. Set the tank on the chassis, then the bezel. Push the four photocells into the domes.
9. Put the pot on the saucer ribs, push the soil sensor into the soil, and fill the tank.
10. Flash the firmware. Place it on the desk and press reset: it calibrates the edge sensors on the desk surface.

## Done at our bench before shipping (not by the customer)

1. Weigh the finished build. Pass: ≤ 1.94 kg full, which is what the torque and caster checks used.
2. Flash `firmware/build/sunseeker.ino.merged.bin`.
3. Desk test: 50 approaches to a table edge from different angles. Pass: zero falls.
4. Speed: adjust `DRIVE_PWM` until it covers 1 m in 10 s.
5. Charging: plug in the USB-C cable during daylight, once with a part-empty and once with a full battery. Pass: it doesn't move for a full hour either time.
6. Soil: read the sensor in air and in water. Set `SOIL_DRY_MV` to the air reading minus a third of the difference.
7. Pump: run it 30 s into a measuring cup and set `PUMP_ML_PER_S`.
8. Leak test the tank for 24 h.
9. Sleep current: put a meter in the battery lead between wake-ups. Pass: ≤ 200 µA.

Known limit: turns and distances are timed, not measured, so the heading toward the light is approximate. It corrects itself by re-reading the light every half second.

## Files

- `cad.py` → `out/*.step|stl`, `cad_report.json`: parametric CAD with fit checks
- `physics.py` → `physics_report.txt`: torque, edge stopping, tipping, caster load, sleep budget, power rail
- `fea.py` → `fea/fea_report.json`: stress simulation
- `twin/`: digital twin (the real firmware compiled against a simulated world). Run it with `./twin 1000`, `./twin day 500` and `./twin battery 100`. Results are in `twin_report.txt`.
- `firmware/sunseeker/`: firmware source. `firmware/build/` holds the compiled binaries.
- `sunseeker_*_final.png`: renders of the real CAD
