# WeatherSense — IoT Mini Weather Station

Aplikasi web monitoring lingkungan IoT berbasis **ESP32 DevKit V1**, sensor **DHT11** (suhu & kelembapan), dan sensor **LDR** (intensitas cahaya relatif ADC) dengan desain modern **Glassmorphism** (Light Mode & Dark Mode), komunikasi real-time **Socket.IO**, basis data **PostgreSQL**, serta pembatasan hak akses **Admin** dan **Publik**.

## Fitur Utama
- **Tanpa Weather API Eksternal**: Seluruh indikasi kondisi lingkungan dihitung oleh algoritma internal berbasis pembacaan 3 parameter sensor (suhu DHT11, kelembapan DHT11, dan intensitas cahaya relatif LDR ADC).
- **Sistem Role & Keamanan (Frontend + Backend)**:
  - **Pengunjung Publik**: Dapat langsung membuka Dashboard, Live Monitoring, Ringkasan Historical Data (24 jam terakhir, maks 50 data), Analisis Kondisi Lingkungan, dan informasi lokasi perangkat (hanya baca).
  - **Administrator**: Wajib login melalui `/login` (JWT + hashing `bcryptjs`), memiliki akses penuh CRUD Manajemen Perangkat (termasuk pengubahan lokasi pemasangan tanpa menghapus riwayat sensor), arsip historis lengkap + Ekspor CSV, dan Pengaturan Sistem.
- **Transparansi Data**:
  - Data pengembangan ditandai jelas dengan badge **Data Simulasi** dan otomatis beralih ke **Data Sensor ESP32** begitu ESP32 mengirim payload asli ke `POST /api/sensors/ingest`.
  - Nilai `light_raw` (0–4095) ditampilkan jujur sebagai nilai ADC relatif / kategori pencahayaan, bukan lux.

## Struktur Proyek
```text
WeatherMiniStation/
├── frontend/     # React + Vite + TypeScript + Tailwind CSS + Framer Motion + Recharts
├── backend/      # Node.js + Express.js + Socket.IO + PostgreSQL (pg) + Zod + JWT
└── firmware/     # Kode ESP32 DevKit V1 (Arduino IDE C++) & panduan wiring
```

## Cara Menjalankan Proyek

### 1. Konfigurasi Backend & Database PostgreSQL
1. Buat database PostgreSQL bernama `weathersense`:
   ```sql
   CREATE DATABASE weathersense;
   ```
2. Salin `backend/.env.example` menjadi `backend/.env`, lalu isi:
   - `DATABASE_URL` / `PGPASSWORD` sesuai kredensial PostgreSQL Anda.
   - `JWT_SECRET` (minimal 32 karakter acak).
   - `ADMIN_INITIAL_EMAIL` dan `ADMIN_INITIAL_PASSWORD` untuk membuat akun Admin pertama (password di-hash dengan bcryptjs, tidak pernah disimpan polos di source code).
3. Inisialisasi tabel dan data awal di PostgreSQL:
   ```powershell
   cd backend
   npm install
   npm run db:setup
   ```
4. Jalankan server Backend:
   ```powershell
   npm run dev
   ```
   > Catatan: Dengan `STORAGE_MODE=auto`, jika PostgreSQL belum dikonfigurasi saat tahap pengembangan awal, backend tetap dapat berjalan sementara dalam mode simulasi lokal berlabel **Data Simulasi**. Ubah ke `STORAGE_MODE=postgres` untuk produksi wajib PostgreSQL.

### 2. Jalankan Frontend
```powershell
cd frontend
npm install
npm run dev
```
Buka browser ke `http://localhost:5173`.

### 3. Integrasi ESP32 DevKit V1
Lihat panduan pengkabelan dan kode Arduino di [firmware/README.md](firmware/README.md).

