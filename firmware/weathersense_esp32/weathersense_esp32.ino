/*
 * WeatherSense — Firmware ESP32 DevKit V1 (Arduino IDE C++)
 * Sensor:
 *   1. DHT11 (Suhu & Kelembapan Udara) -> GPIO 4
 *   2. LDR (Pembagi tegangan 10k Ohm)  -> GPIO 34 (ADC1_CH6, 12-bit 0-4095)
 *
 * Pustaka Arduino IDE yang diperlukan:
 *   - DHT sensor library (by Adafruit) + Adafruit Unified Sensor
 *   - ArduinoJson (v7.x by Benoit Blanchon)
 *   - WiFi & HTTPClient (bawaan board package esp32)
 *
 * Format JSON yang dikirim ke Backend WeatherSense:
 *   POST http://<IP_SERVER>:5000/api/sensors/ingest
 *   {
 *     "device_id": "WEATHER-001",
 *     "temperature": 29.5,
 *     "humidity": 75,
 *     "light_raw": 2150
 *   }
 */

#include <WiFi.h>
#include <HTTPClient.h>
#include <ArduinoJson.h>
#include <DHT.h>

// ===================== KONFIGURASI PENGGUNA =====================
const char* WIFI_SSID     = "NAMA_WIFI_ANDA";
const char* WIFI_PASSWORD = "PASSWORD_WIFI_ANDA";

// Ganti dengan alamat IP lokal PC/Server yang menjalankan backend WeatherSense
const char* SERVER_BASE_URL  = "http://192.168.1.100:5000/api";
const char* SERVER_ENDPOINT  = "http://192.168.1.100:5000/api/sensors/ingest";
const char* HEARTBEAT_URL    = "http://192.168.1.100:5000/api/devices/heartbeat";

// Identitas unik ESP32 ini (otomatis terdeteksi di Manajemen Lokasi Admin saat terhubung)
const char* DEVICE_ID = "WEATHER-001";

// Opsional: isi jika DEVICE_INGEST_KEY diaktifkan pada backend/.env
const char* DEVICE_INGEST_KEY = "";

// Konfigurasi Pin ESP32 DevKit V1
#define DHT_PIN   4
#define DHT_TYPE  DHT11
#define LDR_PIN   34   // Gunakan pin ADC1 (GPIO 32-39) agar tidak bentrok dengan Wi-Fi

// Interval pengiriman default (ms), dapat disinkronkan dari respons server
unsigned long sendIntervalMs = 5000;
unsigned long lastSendMs     = 0;

DHT dht(DHT_PIN, DHT_TYPE);

void connectWiFi() {
  if (WiFi.status() == WL_CONNECTED) return;

  Serial.print("[WiFi] Menghubungkan ke ");
  Serial.println(WIFI_SSID);
  WiFi.mode(WIFI_STA);
  WiFi.begin(WIFI_SSID, WIFI_PASSWORD);

  unsigned long startAttempt = millis();
  while (WiFi.status() != WL_CONNECTED && millis() - startAttempt < 15000) {
    delay(500);
    Serial.print(".");
  }

  if (WiFi.status() == WL_CONNECTED) {
    Serial.println("\n[WiFi] Terhubung! IP ESP32: " + WiFi.localIP().toString());
  } else {
    Serial.println("\n[WiFi] Gagal terhubung, akan dicoba ulang pada siklus berikutnya.");
  }
}

// Rata-rata 10 sampel ADC 12-bit untuk mengurangi noise pembacaan LDR
int readLightRawAverage() {
  long total = 0;
  const int samples = 10;
  for (int i = 0; i < samples; i++) {
    total += analogRead(LDR_PIN);
    delay(5);
  }
  int avg = total / samples;
  return constrain(avg, 0, 4095);
}

void sendSensorReading() {
  float humidity    = dht.readHumidity();
  float temperature = dht.readTemperature();
  int lightRaw      = readLightRawAverage();

  if (isnan(humidity) || isnan(temperature)) {
    Serial.println("[DHT11] Gagal membaca sensor! Periksa kabel data pada GPIO 4.");
    return;
  }

  // Bangun payload JSON sesuai kontrak API WeatherSense
  JsonDocument doc;
  doc["device_id"]   = DEVICE_ID;
  doc["temperature"] = round(temperature * 10.0) / 10.0;
  doc["humidity"]    = round(humidity * 10.0) / 10.0;
  doc["light_raw"]   = lightRaw;

  String jsonPayload;
  serializeJson(doc, jsonPayload);

  Serial.println("[HTTP] Mengirim: " + jsonPayload);

  HTTPClient http;
  http.begin(SERVER_ENDPOINT);
  http.setTimeout(5000);
  http.addHeader("Content-Type", "application/json");
  if (strlen(DEVICE_INGEST_KEY) > 0) {
    http.addHeader("X-Device-Key", DEVICE_INGEST_KEY);
  }

  int httpCode = http.POST(jsonPayload);
  if (httpCode > 0) {
    String response = http.getString();
    Serial.printf("[HTTP] Kode %d: %s\n", httpCode, response.c_str());

    // Sinkronkan interval pengiriman dari pengaturan Admin jika tersedia
    if (httpCode == 201) {
      JsonDocument respDoc;
      if (!deserializeJson(respDoc, response)) {
        int serverIntervalSec = respDoc["data"]["sendIntervalSeconds"] | 0;
        if (serverIntervalSec >= 2 && serverIntervalSec <= 3600) {
          sendIntervalMs = (unsigned long)serverIntervalSec * 1000UL;
        }
      }
    }
  } else {
    Serial.printf("[HTTP] Gagal mengirim (%s)\n", http.errorToString(httpCode).c_str());
  }

  http.end();
}

void sendHeartbeat() {
  if (WiFi.status() != WL_CONNECTED) return;

  JsonDocument doc;
  doc["device_id"] = DEVICE_ID;
  String payload;
  serializeJson(doc, payload);

  HTTPClient http;
  http.begin(HEARTBEAT_URL);
  http.setTimeout(4000);
  http.addHeader("Content-Type", "application/json");
  if (strlen(DEVICE_INGEST_KEY) > 0) {
    http.addHeader("X-Device-Key", DEVICE_INGEST_KEY);
  }
  int code = http.POST(payload);
  Serial.printf("[Heartbeat] Kode %d (%s)\n", code, DEVICE_ID);
  http.end();
}

void setup() {
  Serial.begin(115200);
  delay(500);
  Serial.println("\n=== WeatherSense ESP32 DevKit V1 Firmware ===");

  analogReadResolution(12); // Rentang 0 - 4095
  dht.begin();
  connectWiFi();
  sendHeartbeat();
}

void loop() {
  if (WiFi.status() != WL_CONNECTED) {
    connectWiFi();
  }

  unsigned long now = millis();
  if (WiFi.status() == WL_CONNECTED && (now - lastSendMs >= sendIntervalMs)) {
    lastSendMs = now;
    sendSensorReading();
  }
}

