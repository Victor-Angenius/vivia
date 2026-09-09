# Vivia Cinema

Vivia Cinema adalah web cinema/portfolio untuk menampilkan karya film dalam pengalaman streaming yang sinematik. Pengunjung dapat menelusuri film berdasarkan kategori, mencari judul, melihat detail, memutar video, dan menyimpan film ke watchlist. Pengguna terdaftar dapat login, mengubah profil, memberi rating/komentar melalui API engagement, sedangkan admin dapat mengunggah, mengedit, dan menghapus film.

## Status Arsitektur

Aplikasi ini sudah menggunakan database yang kompatibel dengan MySQL melalui `mysql2`. Karena TiDB Cloud Starter berbicara dengan protokol MySQL, kode database tidak perlu diganti ke driver PostgreSQL. Namun migrasi dari database lama ke TiDB tetap harus dilakukan sebagai pekerjaan database terpisah: aplikasi tidak memindahkan data secara otomatis.

```text
Browser
  |
  v
Next.js 14 App Router
  |-- Halaman publik dan UI React
  |-- Route Handler API: auth, films, engagement
  |
  |-- mysql2 connection pool --> MySQL atau TiDB Cloud
  |                              users, sessions, films,
  |                              ratings, comments
  |
  `-- Cloudinary SDK ---------> video dan thumbnail film
```

## Teknologi

- Next.js 14 dan React 18
- TypeScript
- Tailwind CSS dan Framer Motion
- `mysql2/promise` untuk koneksi database
- Cloudinary SDK untuk upload dan penghapusan video/thumbnail
- Lucide React untuk ikon
- HeidiSQL hanya sebagai GUI administrasi database, bukan dependency aplikasi
- Vercel dapat dipakai untuk deployment Next.js; database dan Cloudinary tetap menjadi layanan terpisah

## Struktur Penting

```text
app/page.tsx                 Entry point halaman beranda
app/admin/page.tsx           Dashboard upload/edit/hapus film untuk admin
app/watch/[id]/              Route watch
app/api/auth/route.ts        Signup, login, sesi, profil, logout
app/api/films/route.ts       Daftar, upload, edit, dan hapus film
app/api/engagement/route.ts  Rating, komentar, dan interaksi film
components/CinemaApp.tsx    Orkestrasi UI beranda
components/MovieSlider.tsx  Rail kategori dan pagination tiga film
components/MovieCard.tsx    Kartu film dan preview video
lib/db.ts                   Connection pool MySQL/TiDB
lib/cloudinary.ts           Konfigurasi Cloudinary server-side
lib/data.ts                 Daftar kategori film
lib/types.ts                TypeScript types
lib/hooks/                  Watchlist dan local storage
database.sql                 Dump/schema database saat ini
certs/                      CA certificate lokal, tidak boleh dibocorkan
```

## Cara Menjalankan Lokal

### 1. Prasyarat

- Node.js 18.17 atau lebih baru
- npm
- Database MySQL/MariaDB lokal, atau TiDB Cloud
- Akun Cloudinary jika ingin mengunggah film dari halaman admin
- HeidiSQL opsional untuk memeriksa database secara visual

### 2. Install dependency

```bash
npm install
```

### 3. Buat environment variables

Buat file `.env.local` di root proyek. Jangan commit file ini.

```env
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=
DB_NAME=vivia

CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_api_key
CLOUDINARY_API_SECRET=your_api_secret
```

Untuk TiDB Cloud Starter, gunakan nilai dari panel Connect:

```env
DB_HOST=gateway01.ap-southeast-1.prod.aws.tidbcloud.com
DB_PORT=4000
DB_USER=your_tidb_user
DB_PASSWORD=your_private_password
DB_NAME=vivia_cinema
```

`lib/db.ts` sudah mengaktifkan TLS minimum 1.2 dan `rejectUnauthorized: true`. CA TiDB yang tersedia di `certs/isrgrootx1.pem` harus dijaga privat dan diverifikasi sesuai instruksi TiDB. Jika koneksi Node.js gagal karena CA tidak dikenali, konfigurasi `lib/db.ts` perlu diperluas agar membaca CA tersebut atau CA disediakan melalui environment variable deployment. Jangan mematikan `rejectUnauthorized` hanya untuk menghilangkan error TLS.

### 4. Siapkan schema

Untuk database baru, buat database lalu import schema:

```sql
CREATE DATABASE vivia_cinema;
USE vivia_cinema;
```

Setelah itu audit dan jalankan bagian schema dari `database.sql`. Jangan asal mengimpor dump produksi sebelum memeriksa data di dalamnya. File tersebut saat ini adalah dump MySQL lokal lama dan berisi data contoh, termasuk hash password dan data profil; jangan membagikannya ke publik tanpa sanitasi.

### 5. Jalankan aplikasi

```bash
npm run dev
```

Buka `http://localhost:3000`.

Build produksi:

```bash
npm run build
npm start
```

## Menghubungkan TiDB melalui HeidiSQL

HeidiSQL tidak dipakai oleh Next.js saat runtime. HeidiSQL hanya membantu membuat database, mengimpor schema, memeriksa tabel, dan menjalankan query.

1. Di TiDB Cloud, buat/reset password dan simpan hanya di password manager.
2. Download CA certificate dari TiDB Cloud. Jangan kirim password atau screenshot yang menampilkan password.
3. Di HeidiSQL pilih `MySQL (TCP/IP)`.
4. Isi host, username, password, dan port `4000` dari panel TiDB.
5. Aktifkan SSL/TLS dan pilih CA certificate TiDB.
6. Uji dengan query berikut:

```sql
SELECT 1;
SELECT VERSION();
SHOW DATABASES;
CREATE DATABASE vivia_cinema;
USE vivia_cinema;
SELECT DATABASE();
```

Jangan memakai database sistem seperti `sys` untuk tabel aplikasi.

## Alur Data Film

1. Admin login melalui `/api/auth`.
2. Form admin mengirim metadata, file video, dan thumbnail ke `/api/films`.
3. Server mengunggah video ke folder Cloudinary `vivia_cinema`.
4. Server mengunggah thumbnail ke `vivia_cinema/thumbnails`.
5. URL HTTPS Cloudinary disimpan di kolom `video_path` dan `thumbnail_url`.
6. Metadata film disimpan di tabel `films`.
7. Beranda mengambil film melalui `/api/films?public=1`.
8. Saat film dihapus, baris database dihapus lalu asset Cloudinary dicoba dihapus juga.

Aplikasi menyimpan URL media, bukan binary video, di database. Upload saat ini memakai buffer server dan belum menerapkan upload chunk/splitting otomatis. Video besar perlu diuji terhadap batas runtime, body size, dan batas paket Cloudinary/Vercel yang sedang digunakan.

## Fitur Beranda

Setiap kategori menampilkan maksimal tiga film dalam satu baris desktop. Jika jumlah film lebih dari tiga, tombol pagination menampilkan tiga film berikutnya. Pagination juga kembali ke halaman pertama ketika kategori atau hasil pencarian berubah. Pada layar kecil grid tetap responsif, tetapi jumlah film per halaman tetap tiga.

## Audit Step dan Trick

### Sudah sesuai dan sudah terlihat di kode

| Item | Status | Keterangan |
| --- | --- | --- |
| TiDB memakai driver MySQL | Sesuai | `mysql2/promise` tetap relevan untuk TiDB yang kompatibel dengan MySQL. |
| Connection pool | Diterapkan | `lib/db.ts` memakai `createPool`, `connectionLimit: 5`, dan `waitForConnections: true`. |
| TLS database | Sebagian diterapkan | TLS minimum dan verifikasi sertifikat aktif, tetapi path CA belum dibaca eksplisit oleh kode. Uji koneksi sebelum deployment. |
| Cloudinary | Diterapkan | Video dan thumbnail di-upload ke folder terpisah. |
| Metadata-only database | Sesuai | Database menyimpan URL Cloudinary, bukan file video. Avatar saat ini dapat berupa data URL, jadi jangan memakai foto besar tanpa batas. |
| Cleanup asset | Diterapkan | DELETE dan penggantian media mencoba menghapus asset lama dari Cloudinary. |
| Batas komentar | Sebagian sesuai | Schema membatasi komentar 280 karakter; validasi route engagement tetap harus diaudit saat menambah fitur. |
| Tiga video per halaman | Diterapkan | `MovieSlider` sekarang memakai `pageSize = 3`. |

### Belum diterapkan atau klaimnya terlalu kuat

| Item | Status | Koreksi |
| --- | --- | --- |
| Auto-retry query tiga kali | Belum ada | Tidak ada wrapper retry di `lib/db.ts`. Jangan menambahkan retry membabi buta pada semua query karena operasi tulis dapat berisiko terduplikasi. Mulai dari retry terbatas untuk error koneksi yang aman. |
| Cron anti-sleep | Belum ada | Tidak ada `/api/cron/ping`. Selain itu, cron tidak menjamin TiDB Starter tidak sleep atau tetap memenuhi kebijakan paket. Pastikan aturan layanan lebih dulu. |
| ISR `revalidate: 3600` | Belum ada | Beranda mengambil `/api/films?public=1` dengan `cache: "no-store"`, dan route film bersifat dynamic. ISR memerlukan desain cache/invalidation yang berbeda. |
| Index judul/kategori | Sebagian | Index yang ada di dump perlu diaudit; judul sudah unique, tetapi query beranda belum memakai filter kategori di database. Tambah index hanya setelah melihat query dan ukuran data nyata. |
| Split video otomatis di aplikasi | Belum ada | Admin meng-upload satu file utuh. HandBrake atau pipeline media eksternal masih diperlukan jika file terlalu besar. |
| Cloudinary `q_auto,f_auto` | Belum ada | URL thumbnail saat ini belum diberi transformasi eksplisit. Tambahkan setelah alur dasar stabil dan uji hasil visual. |
| Migrasi Aiven ke TiDB | Belum ada | Project tidak berisi script migrasi provider. Backup Aiven, cocokkan schema, import ke database baru, lalu verifikasi jumlah dan isi data. |
| HeidiSQL sebagai koneksi aplikasi | Tidak sesuai | HeidiSQL hanya alat GUI. Next.js terkoneksi langsung memakai variable `DB_*`. |
| Klaim gratis/kapasitas provider | Harus diverifikasi | Harga, limit, sleep, request unit, dan batas upload dapat berubah. Ikuti dokumentasi resmi provider saat deployment. |

## Prosedur Migrasi Database yang Disarankan

1. Backup database lama ke file SQL dan simpan di lokasi privat.
2. Audit tabel, kolom, index, foreign key, jumlah baris, dan encoding.
3. Buat database `vivia_cinema` di TiDB.
4. Import schema tanpa langsung membawa session aktif.
5. Import users, films, ratings, dan comments setelah schema cocok.
6. Biarkan session lama tidak ikut dipindahkan agar pengguna login ulang, kecuali memang sudah ada rencana migrasi token.
7. Jalankan pemeriksaan jumlah baris dan contoh query di kedua database.
8. Ubah `.env.local` atau environment Vercel ke nilai TiDB.
9. Uji login, daftar, daftar film, upload, edit, hapus, rating, komentar, dan watchlist.
10. Jangan menghapus Aiven sebelum aplikasi baru terbukti stabil dan backup tervalidasi.

## Deployment Vercel

1. Push source code tanpa `.env.local`, password, API secret, atau CA private.
2. Import repository ke Vercel.
3. Tambahkan environment variables `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME`, `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, dan `CLOUDINARY_API_SECRET` pada Environment yang sesuai.
4. Pastikan TiDB mengizinkan koneksi dari deployment Vercel sesuai aturan jaringan/endpoint yang berlaku.
5. Deploy dan periksa route `/`, `/admin`, `/api/auth`, dan `/api/films?public=1`.
6. Jangan menjalankan migration otomatis setiap request. Jalankan migration dari HeidiSQL atau proses deployment database yang terkontrol.

## Keamanan dan Operasional

- Jangan commit `.env.local`, password TiDB, secret Cloudinary, atau file `.pem`.
- Password yang pernah terlihat di screenshot harus di-reset dan tidak dipakai lagi.
- Gunakan password hash yang kuat dan pertimbangkan migrasi dari SHA-256 sederhana ke password hashing khusus seperti Argon2id/bcrypt sebelum production serius.
- Batasi ukuran file upload di level aplikasi dan provider.
- Admin route sudah memeriksa sesi dan role, tetapi tetap uji konfigurasi cookie HTTPS di production.
- Pantau asset Cloudinary yang orphan jika proses delete atau upload gagal di tengah jalan.
- Backup database secara berkala sebelum operasi migrasi atau penghapusan massal.

## Troubleshooting Singkat

**Database tidak tersambung**

Periksa `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME`, TLS/CA, allowlist jaringan TiDB, dan apakah endpoint TiDB masih aktif. Jalankan `SELECT 1` melalui HeidiSQL untuk memisahkan masalah kredensial dari masalah aplikasi.

**Upload Cloudinary gagal**

Periksa tiga variable Cloudinary, ukuran file, resource type video, dan log server. API secret hanya boleh berada di server, bukan di komponen client.

**Film tidak muncul di beranda**

Periksa response `/api/films?public=1`, schema tabel `films`, URL `video_path`, URL thumbnail, dan kategori yang persis sama dengan `Feature`, `Short`, `Documentary`, atau `Experimental`.

**Film lebih dari tiga masih tampak dua baris**

Pastikan build memakai perubahan terbaru pada `components/MovieSlider.tsx`. Komponen sekarang memotong array dengan `pageSize = 3`; item tambahan berada di halaman berikutnya melalui tombol panah.
