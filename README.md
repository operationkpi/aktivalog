# AktivaLog

> Setiap aktivitas tercatat.

Aplikasi web untuk mencatat setiap aktivitas tim warehouse. Frontend statis (GitHub Pages), backend Google Apps Script yang menulis ke Google Sheet **WRH - AktivaLog Database**.

## Struktur

| File | Isi |
|---|---|
| `index.html`, `styles.css`, `app.js` | Aplikasi (tanpa build step) |
| `config.js` | Isi `API_URL` dengan URL Web App Apps Script |
| `apps-script/Code.gs` | Backend: baca master `Uraian`, tulis ke tab `Log`, login dari tab `Karyawan` |

## Tab di Google Sheet

- **Uraian** (sudah ada) — master aktivitas. Tambah/ubah baris di sini dan aplikasi otomatis ikut berubah. Kolom Satuan bernilai `-` berarti field itu disembunyikan di form.
- **Log** (dibuat otomatis) — satu baris per aktivitas: tanggal, nama, shift, kategori, sub kategori, qty + satuan, jumlah dokumen + satuan, jam mulai/selesai, durasi (menit), status, catatan.
- **Karyawan** (dibuat otomatis) — `Nama | Jabatan | PIN | Aktif`. PIN opsional; kalau diisi, user wajib memasukkannya saat login. Isi `Aktif` = `Tidak` untuk menonaktifkan.

## Setup (sekali saja, ±5 menit)

1. Buka Google Sheet → **Extensions → Apps Script**.
2. Hapus isi `Code.gs`, tempel isi `apps-script/Code.gs`, simpan.
3. Pilih fungsi `setup` → **Run** → izinkan akses. Tab `Log` dan `Karyawan` akan dibuat.
4. Isi nama tim di tab **Karyawan**.
5. **Deploy → New deployment → Web app**. Execute as: *Me*, Who has access: *Anyone*. Salin URL-nya.
6. Tempel URL itu ke `API_URL` di `config.js`, commit.
7. Repo publik `operationkpi/aktivalog`, GitHub Pages dari branch `main` (root). Alamat aplikasi: **https://operationkpi.github.io/aktivalog/**. Di HP pakai "Add to Home Screen" agar terbuka seperti aplikasi.

Kalau `Code.gs` diubah, buat versi baru lewat **Deploy → Manage deployments → Edit → New version** agar URL tetap sama.

## Mode demo

Kalau `API_URL` kosong, aplikasi berjalan dalam mode demo: data contoh, tersimpan di browser saja.

## Catatan keamanan

URL Web App bisa dipanggil siapa pun yang tahu URL-nya. PIN per karyawan membatasi siapa yang bisa mencatat atas nama siapa. Jangan bagikan link Sheet ke publik.

## Halaman lain di repo ini

- `aset/` — halaman scan label aset (QR): https://operationkpi.github.io/aktivalog/aset/
- `logbook/` dan `jaga/`: hanya pengalihan ke alamat baru (repo `logbook` dan `jaga`). Jangan dihapus, label QR Jaga.in yang sudah dicetak memakai alamat lama.
