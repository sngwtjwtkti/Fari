#pragma once
#include <stdint.h>
#define RATE_ADS1115_860SPS 0x00E0
struct Adafruit_ADS1115 { uint8_t addr = 0; bool begin(uint8_t a) { addr = a; return true; }
  void setDataRate(uint16_t) {} int16_t readADC_SingleEnded(uint8_t ch); };
