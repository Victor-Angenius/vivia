# Vivia Cinema

Vivia Cinema adalah web katalog dan pemutar film berbasis Next.js. Pengunjung dapat melihat film berdasarkan kategori, mencari film, melihat detail, dan menonton video. Pengguna dapat membuat akun, menyimpan watchlist di browser, memberi rating, dan menulis komentar. Admin dapat mengelola film dan thumbnail melalui `/admin`.

Dokumen ini menjelaskan cara menjalankan proyek, hubungan antar layanan, struktur kode, serta alur data sehingga proyek dapat diserahkan kepada developer lain.

## Teknologi

- Next.js 14 App Router, React 18, TypeScript
- Tailwind CSS, Framer Motion, Lucide React
- MySQL melalui `mysql2`
- Cloudinary untuk penyimpanan video dan thumbnail
- GitHub untuk source code
- Vercel untuk hosting/deployment
- Aiven.io untuk MySQL production
- HeidiSQL sebagai aplikasi desktop untuk mengelola dan mengimpor database MySQL Aiven

## Arsitektur singkat

```text
Browser
	|
	v
Next.js App Router di Vercel
	|-- /api/auth        -> login, signup, session, profil
	|-- /api/films       -> daftar dan CRUD film admin
	|-- /api/engagement  -> rating dan komentar
	|
	|-- MySQL Aiven      -> users, sessions, films, ratings, comments
	`-- Cloudinary       -> file video dan thumbnail
```

Pada development, database dapat memakai MySQL Laragon. Pada production, Vercel harus terhubung ke MySQL hosted seperti Aiven karena database `127.0.0.1` hanya dapat diakses dari komputer lokal.

## Persyaratan

- Node.js 18.17 atau lebih baru
- npm
- MySQL/MariaDB lokal untuk development, misalnya Laragon
- Akun Cloudinary untuk upload media
- Akun GitHub dan Vercel untuk deployment
- Akun Aiven.io jika database akan diakses dari Vercel
- HeidiSQL 12 atau aplikasi MySQL client lain jika ingin mengelola database secara visual

## Menjalankan secara lokal

1. Clone repository dan masuk ke folder proyek:

```bash
git clone https://github.com/USERNAME/NAMA-REPOSITORY.git
cd vivia
npm install
```

2. Buat database MySQL bernama `vivia`, lalu import [`database.sql`](database.sql). Dengan Laragon, MySQL dapat dijalankan dari panel Laragon dan SQL dapat di-import melalui phpMyAdmin atau MySQL client.

3. Buat file `.env.local` di root proyek. Isi dengan nilai milik sendiri:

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

4. Jalankan development server:

```bash
npm run dev
```

Buka `http://localhost:3000`. Buat akun user melalui tombol account. Untuk memakai halaman admin, role akun harus `admin` di tabel `users`.

## Menghubungkan HeidiSQL ke Aiven

HeidiSQL bukan database server dan bukan pengganti Aiven. HeidiSQL adalah client/GUI untuk terhubung ke database MySQL yang berada di Aiven. Koneksi ini berguna untuk import schema, memeriksa tabel, membuat akun admin, dan melihat data saat debugging.

1. Login ke Aiven.io dan buka service MySQL proyek.
2. Buka **Overview** atau **Connect**, lalu salin **Host**, **Port**, **User**, **Password**, dan **Default database**. Jangan memakai placeholder seperti `CLICK_TO_REVEAL_PASSWORD` sebagai password.
3. Di HeidiSQL pilih **New**, lalu network type **MySQL (TCP/IP)**.
4. Isi koneksi berikut dengan nilai Aiven:

```text
Hostname / IP: host Aiven, biasanya berakhiran aivencloud.com
User:          user Aiven
Password:      password Aiven
Port:          port Aiven, tidak selalu 3306
Database:      defaultdb atau database Aiven
```

5. Buka tab **SSL** HeidiSQL. Aiven biasanya membutuhkan SSL. Unduh certificate/CA dari halaman koneksi Aiven bila service memintanya, lalu pilih file CA pada konfigurasi SSL HeidiSQL.
6. Klik **Open** atau **Test connection**. Setelah terhubung, pilih database Aiven lalu jalankan isi [`database.sql`](database.sql) di query editor HeidiSQL.

Jika gagal, periksa host, port, password yang sudah di-reveal, status service Aiven, SSL, dan firewall. Jangan memakai `localhost` atau `127.0.0.1` untuk koneksi HeidiSQL ke Aiven.

## Isi database

File [`database.sql`](database.sql) membuat lima tabel utama:

- `users`: email, username, password hash, role (`user` atau `admin`), avatar, dan waktu perubahan username.
- `sessions`: token cookie login yang berlaku selama 7 hari dan terhubung ke user.
- `films`: judul, deskripsi, kategori, pembuat, tanggal rilis, durasi, URL video Cloudinary, dan URL thumbnail.
- `ratings`: rating 1-5. Satu user hanya dapat memiliki satu rating untuk satu film.
- `comments`: komentar maksimal 280 karakter yang terhubung ke film dan user.

Schema memiliki unique key untuk email, username, dan judul film. Foreign key menjaga hubungan user-film-session-rating-comment.

### Membuat akun admin

Signup dari website selalu membuat role `user`. Untuk memberikan akses admin, jalankan query berikut di HeidiSQL pada database yang benar:

```sql
UPDATE users
SET role = 'admin'
WHERE email = 'email-admin@example.com';
```

Jalankan hanya untuk akun tepercaya. Logout lalu login kembali agar session membaca role terbaru.

## Perintah utama

```bash
npm run dev       # development server
npm run build     # validasi dan build production
npm start         # menjalankan hasil build production
npm exec tsc -- --noEmit  # typecheck
npm run lint              # lint Next.js
```

## Fitur dan alur penggunaan

### Pengunjung

- Welcome gate sinematik tampil pada kunjungan awal session browser.
- Film diambil dari `GET /api/films?public=1` dan dikelompokkan berdasarkan Feature, Short, Documentary, dan Experimental.
- Navbar menyediakan pencarian, filter kategori, watchlist, login, dan akses profil.
- Detail film menampilkan metadata, rating, komentar, dan tombol pemutar.
- Video player menyediakan play, seek, volume, fullscreen, dan panel komentar.

### User login

- Signup dan login menggunakan endpoint `app/api/auth/route.ts`.
- Session disimpan sebagai cookie `vivia_session` HTTP-only selama 7 hari.
- User dapat mengubah username maksimal sekali setiap 30 hari dan mengatur avatar.
- Rating dan komentar dikirim ke `app/api/engagement/route.ts`.
- Watchlist disimpan di browser local storage, sehingga bukan data permanen di database.

### Admin

- Halaman `/admin` hanya dapat digunakan oleh akun dengan role `admin`.
- Admin dapat upload video, memilih frame video atau gambar sebagai thumbnail, mengedit metadata, mengganti media, dan menghapus film.
- Video dan thumbnail dikirim ke Cloudinary; database menyimpan URL serta metadata film.
- Penghapusan film juga mencoba menghapus asset terkait dari Cloudinary.

## Struktur folder penting

```text
app/
	page.tsx                 halaman utama
	layout.tsx               metadata, font, dan global layout
	globals.css              style global dan responsive base
	admin/page.tsx           dashboard upload/edit/delete film
	api/auth/route.ts        autentikasi dan profil
	api/films/route.ts       daftar film dan operasi admin
	api/engagement/route.ts  rating dan komentar
components/                UI sinema, navbar, modal, player, panel
lib/
	db.ts                    koneksi pool MySQL
	cloudinary.ts            konfigurasi server Cloudinary
	data.ts                  kategori film dan asset welcome
	types.ts                 tipe data Film
	hooks/                   state watchlist, local storage, engagement
public/                    asset statis seperti favicon dan welcome image
database.sql               schema serta data awal database
```

`lib/cloudinary.ts`, `app/api/*`, dan `database.sql` harus tetap berada di proyek. Credential server tidak boleh dipindahkan ke komponen client (`"use client"`).

## Cloudinary

Cloudinary digunakan oleh route `app/api/films/route.ts` untuk menyimpan video (`resource_type: video`) dan thumbnail (`resource_type: image`). Buat API key dari Cloudinary Dashboard, lalu masukkan tiga environment variable Cloudinary ke `.env.local`.

Jangan pernah menaruh `CLOUDINARY_API_SECRET` di kode client, mengirimkannya ke browser, atau commit `.env.local`. Jika secret pernah bocor, segera lakukan rotate dari Cloudinary Dashboard.

## Aiven.io MySQL

Vercel tidak dapat mengakses MySQL Laragon di komputer lokal. Untuk production, buat service MySQL di Aiven.io dan ambil nilai host, port, user, password, dan nama database dari halaman **Overview / Connection information**.

Isi environment variable Vercel seperti berikut:

```env
DB_HOST=host-dari-aiven.aivencloud.com
DB_PORT=port-dari-aiven
DB_USER=user-dari-aiven
DB_PASSWORD=password-dari-aiven
DB_NAME=defaultdb
```

Import [`database.sql`](database.sql) ke database Aiven. Aplikasi otomatis menggunakan SSL untuk production dan host Aiven. Pastikan service Aiven aktif dan kredensialnya valid sebelum deployment.

Kode database di [`lib/db.ts`](lib/db.ts) mengaktifkan SSL ketika `NODE_ENV` production atau host mengandung `aivencloud.com`. Karena itu, environment production harus memakai host Aiven yang benar dan bukan alamat lokal.

## GitHub dan Vercel

1. Pastikan `.env.local` tidak masuk Git (`.gitignore` sudah mengaturnya).
2. Push repository ke GitHub:

```bash
git add .
git commit -m "Update Vivia Cinema"
git push origin main
```

3. Di Vercel pilih **Add New > Project**, import repository GitHub, dan gunakan preset Next.js dengan command default berikut:

```text
Install Command: npm install
Build Command: npm run build
Output Directory: default
```

4. Di **Project Settings > Environment Variables**, tambahkan semua `DB_*` dan `CLOUDINARY_*` untuk environment Production. Tambahkan juga Preview/Development jika diperlukan.
5. Deploy atau lakukan redeploy setelah mengubah environment variable.

Deployment Vercel tidak boleh memakai `DB_HOST=127.0.0.1`; gunakan host Aiven atau MySQL hosted lainnya. Video juga tidak disimpan permanen di filesystem Vercel, sehingga upload harus melalui Cloudinary.

## Checklist setelah deployment

- Halaman utama dapat dibuka di desktop, tablet, dan ponsel.
- Login, signup, session, dan logout berjalan.
- User dapat menyimpan watchlist dan engagement.
- Admin dapat membuka `/admin` dan mengupload film.
- Video dan thumbnail tampil dari URL Cloudinary.
- Data film tersimpan di MySQL Aiven.
- Vercel logs tidak menunjukkan error koneksi database atau Cloudinary.

Untuk memeriksa koneksi database melalui HeidiSQL, pastikan lima tabel terlihat lalu jalankan:

```sql
SELECT COUNT(*) AS users FROM users;
SELECT COUNT(*) AS films FROM films;
SELECT COUNT(*) AS comments FROM comments;
SELECT COUNT(*) AS ratings FROM ratings;
SELECT COUNT(*) AS sessions FROM sessions;
```

## Troubleshooting singkat

**Database tidak tersambung**: cek service MySQL/Aiven, `DB_HOST`, port, user, password, nama database, dan pastikan schema sudah di-import.

**Upload gagal**: cek tiga variable Cloudinary, ukuran file, Cloudinary usage limit, dan Vercel Function Logs.

**Film tersimpan tetapi tidak tampil**: cek response `/api/films?public=1`, `video_path`, `thumbnail_url`, serta URL `https://res.cloudinary.com/...`.

**Perubahan env belum berefek**: lakukan redeploy karena deployment lama tidak otomatis membaca nilai baru.

**HeidiSQL menampilkan database kosong**: pastikan query dijalankan pada database Aiven yang benar, bukan schema system seperti `mysql` atau `information_schema`, lalu refresh tree database di HeidiSQL.

**Login berhasil tetapi halaman admin kembali ke beranda**: cek nilai `users.role`, logout/login kembali, dan pastikan session lama sudah tidak dipakai.

## Catatan keamanan

- Jangan membagikan password database, API secret Cloudinary, cookie session, atau file `.env.local`.
- Bila [`database.sql`](database.sql) berisi data produksi, gunakan salinan schema tanpa data sebelum membagikannya ke orang lain.
- Ganti password dan rotate secret jika pernah terlanjur masuk commit atau screenshot publik.
- Screenshot HeidiSQL yang dibagikan harus menyamarkan host sensitif, username, password, token, dan data user.
