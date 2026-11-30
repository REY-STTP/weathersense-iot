# Firmware ESP32 DevKit V1 — WeatherSense

## Skema Pengkabelan (Wiring)

| Komponen | Pin Sensor | Pin ESP32 DevKit V1 | Keterangan |
| :--- | :--- | :--- | :--- |
| **DHT11** | VCC (+) | `3V3` | Tegangan suplai 3.3V |
| **DHT11** | DATA (OUT) | `GPIO 4` | Tambahkan resistor pull-up 10kΩ ke 3.3V jika memakai modul 4-pin polos |
| **DHT11** | GND (-) | `GND` | Ground bersama |
| **LDR (Pembagi Tegangan)** | Titik Tengah (LDR + Resistor 10kΩ) | `GPIO 34` (`ADC1_CH6`) | Wajib gunakan ADC1 agar tidak terganggu saat Wi-Fi aktif |
| **LDR** | Sisi Atas | `3V3` | Nilai ADC naik saat cahaya makin terang |
| **Resistor 10kΩ** | Sisi Bawah | `GND` | Ground bersama |

> **Catatan Kalibrasi Cahaya**: Pembacaan `light_raw` adalah nilai mentah ADC 12-bit (`0–4095`), **bukan** nilai lux. Website WeatherSense menampilkannya secara jujur sebagai tingkat pencahayaan relatif sampai kalibrasi dengan luxmeter dilakukan.

## Langkah Upload di Arduino IDE
1. Install board package **esp32 by Espressif Systems** melalui Boards Manager.
2. Install library **DHT sensor library** (Adafruit) dan **ArduinoJson** (v7).
3. Buka [weathersense_esp32.ino](weathersense_esp32/weathersense_esp32.ino).
4. Sesuaikan `WIFI_SSID`, `WIFI_PASSWORD`, `SERVER_ENDPOINT` (IP LAN komputer yang menjalankan backend), dan `DEVICE_ID` (misal `WEATHER-001`).
5. Pilih board **DOIT ESP32 DEVKIT V1**, lalu klik **Upload**.

## Uji Kirim Payload Tanpa Hardware (cURL / PowerShell)
```powershell
Invoke-RestMethod -Uri "http://localhost:5000/api/sensors/ingest" `
  -Method Post `
  -ContentType "application/json" `
  -Body '{"device_id":"WEATHER-001","temperature":29.5,"humidity":75,"light_raw":2150}'
```
Setelah payload asli masuk, label pada dashboard otomatis beralih dari **Data Simulasi** menjadi **Data Sensor ESP32** secara real-time melalui Socket.IO!

