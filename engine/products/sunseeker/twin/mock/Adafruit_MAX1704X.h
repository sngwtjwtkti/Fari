#pragma once
struct Adafruit_MAX17048 { bool begin() { return true; } float cellPercent(); float chargeRate(); };
