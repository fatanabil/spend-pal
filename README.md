# Spend-Pal

Spend-Pal adalah aplikasi _expense tracker_ sederhana yang terdiri dari backend Golang (Gin + GORM + MySQL) dan frontend Next.js (App Router) berpadu dengan TailwindCSS serta komponen shadcn/ui. Dokumentasi ini merangkum cara menyiapkan kedua sisi aplikasi sekaligus gambaran arsitektur dan alur utama sistem.

---

## Ringkasan Fitur

- **Autentikasi JWT**: registrasi dan login pengguna, token disimpan di browser.
- **Dashboard Ringkas**: total pemasukan, pengeluaran, dan saldo tersinkron dari backend.
- **Manajemen Transaksi**: CRUD transaksi dengan kategori dan wallet, dialog konfirmasi shadcn.
- **Manajemen Kategori & Wallet**: kelompokkan transaksi, lacak saldo per wallet.
- **Laporan & Visualisasi**: ringkasan keuangan, grafik distribusi pengeluaran per kategori.

---

## Persyaratan Lingkungan

| Komponen | Versi yang diuji |
|----------|------------------|
| Go       | 1.23+            |
| Node.js  | 20+              |
| npm      | 9+               |
| MySQL    | 8+ (atau kompatibel) |

> Gunakan `nvm`, `asdf`, atau manajer versi lainnya untuk menyesuaikan versi lokal bila perlu.

---

## Struktur Proyek

```
spend-pal/
├── backend/    # Service Gin + GORM
├── frontend/   # Aplikasi Next.js 14 App Router
└── README.md   # Dokumen ini
```

### Backend

- `cmd/server/main.go` – titik masuk server Gin.
- `internal/` – layanan domain (auth, categories, wallets, transactions, reports).
- `pkg/middleware`, `pkg/utils` – middleware auth dan utilitas JWT.

### Frontend

- `app/` – direktori App Router (auth segment, dashboard, modul CRUD, reports).
- `components/` – komponen UI (shadcn, layout dashboard, form, tabel, toast, dialog).
- `lib/` – wrapper API fetch dan utilitas format.

---

## Konfigurasi Backend

1. **Salin contoh environment** (buat sendiri jika belum ada):

   ```bash
   cp backend/.env.example backend/.env
   ```

   Atur variabel penting:

   ```env
   SERVER_PORT=8080
   DB_USER=your_user
   DB_PASSWORD=your_password
   DB_HOST=127.0.0.1
   DB_PORT=3306
   DB_NAME=spend_pal
   JWT_SECRET=super-secret
   JWT_EXPIRES_IN=24h
   CORS_ALLOWED_ORIGINS=http://localhost:3000
   ```

2. **Install dependensi dan migrasi** (opsional bila memakai module cache):

   ```bash
   cd backend
   go mod tidy
   go run cmd/server/main.go
   ```

   Server Gin akan berjalan di `http://localhost:8080`.

---

## Konfigurasi Frontend

1. **Siapkan environment** (opsional):

   ```bash
   cp frontend/.env.example frontend/.env.local
   ```

   Minimal isi:

   ```env
   NEXT_PUBLIC_API_URL=http://localhost:8080/api
   ```

2. **Instalasi dan menjalankan aplikasi**:

   ```bash
   cd frontend
   npm install
   npm run dev
   ```

   Frontend dapat diakses di `http://localhost:3000`.

> Pastikan backend sudah berjalan sebelum mencoba login/register. Token JWT akan disimpan di `localStorage` dan cookies untuk middlewares.

---

## Alur Pengembangan

### Backend

- **Menjalankan server**: `go run cmd/server/main.go`
- **Menjalankan tes**: `go test ./...`
- **Menambah migrasi**: saat ini migrasi otomatis di `db.Migrate`, edit sesuai kebutuhan.

### Frontend

- **Dev server**: `npm run dev`
- **Build produksi**: `npm run build`
- **Linting**: `npm run lint`

> Re-run `npm install` jika menambahkan dependensi baru ke `package.json`.

---

## Catatan Tambahan

- **CORS** dikontrol dari `backend/cmd/server/main.go`, gunakan `CORS_ALLOWED_ORIGINS` bila frontend tidak berada di `localhost:3000`.
- **Toast & Dialog** menggunakan shadcn/ui, dapat dikustom di `frontend/components/ui/`.
- **Perubahan API**: sinkronkan struktur response backend dengan tipe di `frontend/lib/api.ts` untuk menghindari error runtime.

---

Selamat menggunakan Spend-Pal! Silakan buat _issue_ atau _pull request_ kalau menemukan bug atau ingin menambah fitur baru.

