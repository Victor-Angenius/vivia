# Panduan Deployment Vivia Cinema ke Cloudinary dan Vercel

Panduan ini menjelaskan cara menghubungkan proyek Vivia Cinema ke Cloudinary sebagai penyimpanan video dan Vercel sebagai hosting Next.js.

## 1. Apakah file SQL boleh dihapus?

### `database.sql`

Sebaiknya **jangan dihapus**. File ini adalah schema awal database dan berguna untuk:

- Membuat database baru.
- Menyiapkan database hosted untuk Vercel.
- Backup struktur tabel.
- Memulihkan database jika terjadi masalah.
- Menjadi dokumentasi struktur aplikasi.

Anda boleh menghapusnya hanya jika sudah memiliki backup yang aman di tempat lain. Namun, menyimpannya di repository tidak masalah selama file tersebut tidak berisi password atau secret.


## 2. Kondisi proyek saat ini

Proyek ini menggunakan:

- Next.js 14 App Router.
- API autentikasi di `app/api/auth/route.ts`.
- API film di `app/api/films/route.ts`.
- MySQL melalui `mysql2`.
- Dashboard admin pada `/admin`.


---

## 6. Siapkan database online

MySQL Laragon dengan host `127.0.0.1` hanya bisa diakses komputer sendiri. Vercel tidak bisa mengakses database Laragon secara langsung.

Gunakan provider MySQL hosted, misalnya Railway, Aiven, DigitalOcean Managed MySQL, Cloud SQL, atau provider MySQL kompatibel lainnya.

Dari provider, siapkan:

- Host database.
- Port database.
- Username.
- Password.
- Nama database.
- SSL bila diwajibkan.

Import `database.sql` ke database hosted. Jika database hosted dibuat dari schema lama, jalankan migration yang diperlukan:

```sql
ALTER TABLE users
  ADD COLUMN username VARCHAR(30) NULL UNIQUE AFTER email;

ALTER TABLE users
  ADD COLUMN username_changed_at DATETIME NULL AFTER username;

ALTER TABLE users
  ADD COLUMN avatar_url MEDIUMTEXT NULL AFTER role;

ALTER TABLE films
  ADD COLUMN cloudinary_public_id VARCHAR(255) NULL AFTER video_path;
```

Jalankan setiap perintah hanya jika kolom tersebut belum ada.

Pastikan database hosted mengizinkan koneksi dari Vercel dan user database memiliki izin SELECT, INSERT, UPDATE, dan DELETE.

---

## 7. Siapkan environment variable lokal

Buat atau perbarui `.env.local` di root proyek:

```env
DB_HOST=127.0.0.1
DB_PORT=3306
DB_USER=root
DB_PASSWORD=
DB_NAME=vivia

CLOUDINARY_CLOUD_NAME=nama-cloud-anda
CLOUDINARY_API_KEY=api-key-anda
CLOUDINARY_API_SECRET=api-secret-anda
```

Untuk lokal, database Laragon boleh digunakan. Jangan commit `.env.local` ke GitHub.

---

## 8. Push project ke GitHub

Pastikan file rahasia masuk `.gitignore`:

```text
.env
.env.local
.env.*.local
```

Perintah Git:

```bash
git add .
git commit -m "Prepare Vivia for Cloudinary deployment"
git branch -M main
git remote add origin https://github.com/USERNAME/NAMA-REPOSITORY.git
git push -u origin main
```

Jika repository sudah terhubung:

```bash
git add .
git commit -m "Connect video uploads to Cloudinary"
git push origin main
```

Jangan commit:

- Password database.
- `CLOUDINARY_API_SECRET`.
- Token session.
- File `.env.local`.

Jika secret pernah masuk GitHub, segera ganti secret tersebut dari dashboard provider.

---

## 9. Deploy ke Vercel

1. Buka [https://vercel.com](https://vercel.com).
2. Login dengan GitHub.
3. Klik **Add New** lalu **Project**.
4. Pilih repository Vivia.
5. Klik **Import**.
6. Gunakan konfigurasi:

```text
Framework Preset: Next.js
Build Command: npm run build
Install Command: npm install
Output Directory: default
Root Directory: ./
```

Jangan mengatur output directory ke `public` atau `.next` secara manual.

### Tambahkan environment variables

Di Vercel buka:

```text
Project Settings -> Environment Variables
```

Tambahkan:

```env
DB_HOST=host-mysql-online
DB_PORT=3306
DB_USER=user-mysql-online
DB_PASSWORD=password-mysql-online
DB_NAME=vivia

CLOUDINARY_CLOUD_NAME=nama-cloud-anda
CLOUDINARY_API_KEY=api-key-anda
CLOUDINARY_API_SECRET=api-secret-anda
```

Pilih environment yang diperlukan:

- Production.
- Preview.
- Development.

Nilai Vercel harus menggunakan database hosted, bukan `127.0.0.1` milik Laragon.

Klik **Deploy**. Setelah berhasil, Vercel memberikan URL seperti:

```text
https://nama-project.vercel.app
```

---

## 10. Pengujian setelah deployment

Uji dari URL Vercel:

1. Halaman utama dapat dibuka tanpa error.
2. Login user berhasil.
3. Login admin berhasil.
4. Session tetap aktif setelah refresh.
5. Foto profil dapat disimpan.
6. Username unik dan cooldown 30 hari tetap berjalan.
7. Komentar menampilkan username dan foto profil.
8. Admin dapat membuka `/admin`.
9. Admin dapat upload video.
10. Video baru muncul di halaman utama.
11. Video dapat diputar dari URL Cloudinary.
12. Kolom `films.video_path` berisi URL `https://res.cloudinary.com/...`.
13. Rating dan komentar tersimpan di database hosted.
14. Penghapusan film menghapus data database dan asset Cloudinary jika `public_id` sudah diterapkan.

Jalankan pengecekan lokal sebelum push:

```bash
npm exec tsc -- --noEmit
npm run build
```

Di Windows dengan path npm langsung:

```powershell
& 'C:\nvm4w\nodejs\npm.cmd' exec tsc -- --noEmit
& 'C:\nvm4w\nodejs\npm.cmd' run build
```

---

## 11. Troubleshooting

### Login menghasilkan error database

Periksa:

- `DB_HOST` Vercel bukan `127.0.0.1`.
- Database hosted sedang aktif.
- Username dan password benar.
- Schema sudah di-import.
- Kolom `users.username`, `users.username_changed_at`, dan `users.avatar_url` tersedia.

### Upload video gagal di Vercel

Periksa:

- Package `cloudinary` ada di `package.json`.
- Tiga environment variable Cloudinary sudah tersedia di Vercel.
- API secret benar.
- Route upload tidak lagi memakai `writeFile`.
- File tidak melewati batas upload Cloudinary atau Vercel.

### Film tersimpan tetapi video tidak bisa diputar

Periksa:

- `video_path` berisi URL Cloudinary lengkap.
- URL diawali `https://`.
- Upload menggunakan `resource_type: "video"`.
- Asset belum dihapus dari Cloudinary.

### Upload lokal berhasil tetapi Vercel gagal

Ini biasanya terjadi karena kode masih menyimpan video ke `public/videos`. Storage lokal Vercel bersifat sementara. Gunakan Cloudinary untuk menyimpan file dan MySQL hanya untuk menyimpan URL.

### Environment variable sudah diisi tetapi belum terbaca

Setelah mengubah environment variable, lakukan **Redeploy** dari Vercel. Environment variable baru tidak selalu digunakan oleh deployment lama.

---

## 12. Keamanan production

Sebelum aplikasi dibuka untuk publik:

- Ganti SHA-256 prototype dengan Argon2 atau bcrypt.
- Tambahkan rate limit login dan upload.
- Validasi ukuran dan MIME type video di server.
- Pastikan hanya admin yang boleh upload film.
- Jangan kirim Cloudinary API secret ke client.
- Gunakan HTTPS.
- Hapus session lama jika token pernah dibagikan.
- Rotate password database dan Cloudinary secret jika pernah terekspos.
- Backup database secara berkala.
- Pantau pemakaian storage dan bandwidth Cloudinary.

## Checklist akhir

- [ ] `database.sql` disimpan sebagai schema/backup.
- [ ] `database-migration.sql` disimpan sebagai riwayat migrasi.
- [ ] Database hosted sudah dibuat.
- [ ] Schema dan kolom terbaru sudah tersedia.
- [ ] Package `cloudinary` sudah terpasang.
- [ ] API upload sudah memakai Cloudinary.
- [ ] Video tidak lagi disimpan permanen di `public/videos`.
- [ ] Environment variables sudah diisi di Vercel.
- [ ] `npm run build` berhasil.
- [ ] Login dan admin berhasil di URL Vercel.
- [ ] Upload video berhasil.
- [ ] Video dapat diputar.
- [ ] Rating dan komentar tersimpan.
- [ ] Secret tidak masuk repository.
