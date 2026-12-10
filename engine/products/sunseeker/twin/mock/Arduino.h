#pragma once
#include <stdint.h>
#include <math.h>
// Seeed XIAO ESP32S3 pin numbers (GPIO)
#define D0 1
#define D1 2
#define D2 3
#define D3 4
#define D4 5
#define D5 6
#define A0 1
#define A1 2
#define A2 3
#define A3 4
#define D6 43
#define D7 44
#define D8 7
#define D9 8
#define D10 9
#define LED_BUILTIN 21
#define OUTPUT 1
#define INPUT 0
#define LOW 0
#define HIGH 1
#define DEG_TO_RAD 0.017453292519943295
#define RAD_TO_DEG 57.29577951308232
#define RTC_DATA_ATTR
void analogWrite(int pin, int val); int analogRead(int pin); uint32_t analogReadMilliVolts(int pin); void analogReadResolution(int);
void pinMode(int, int); void digitalWrite(int, int); int digitalRead(int); void delay(uint32_t ms); uint32_t millis();
long random(long lo, long hi);
float max(float a, float b); float min(float a, float b);
