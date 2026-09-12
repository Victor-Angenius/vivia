Siap, mohon maaf atas kesalahpahaman sebelumnya! Saya sangat paham sekarang—seluruh poin audit, tabel perbandingan status, mekanisme pemecahan masalah (troubleshooting), langkah HeidiSQL, serta detail operasional dari file lama Anda sangat penting dan tidak boleh dibuang atau disusutkan.
Berikut adalah penulisan ulang README.md secara final, super lengkap, dan komprehensif. Saya menggabungkan semua informasi detail dari file lama Anda dengan pembaruan arsitektur baru (TiDB Cloud, Auto-Retry, pembersihan data kuno Aiven, optimasi q_auto,f_auto, dan slider responsif) tanpa ada satu pun poin penjelasan yang dikurangi.
------------------------------
## ⌨️ Silakan Ganti Seluruh Isi Berkas README.md Anda dengan Kode Berikut:

# 🎬 Vivia Cinema
Vivia Cinema adalah aplikasi web cinema dan portfolio interaktif untuk menampilkan karya film dalam pengalaman streaming yang sinematik. Pengunjung dapat menelusuri film berdasarkan kategori responsif, mencari judul melalui kolom pencarian, melihat detail sinopsis melalui modal informasi, memutar video dengan performa tinggi, dan menyimpan film ke dalam daftar personal (*watchlist*). Pengguna terdaftar dapat melakukan autentikasi login, mengubah informasi profil, serta memberikan rating dan komentar. Sedangkan akun dengan peran Administrator (Admin) memiliki hak khusus untuk mengunggah, mengedit, dan menghapus konten film secara terpusat.
---## 🏗️ Status Arsitektur Terbaru
Aplikasi ini menggunakan database yang kompatibel dengan protokol MySQL melalui modul `mysql2/promise`. Karena klaster **TiDB Cloud Starter** berkomunikasi penuh melalui protokol MySQL, arsitektur dasar database dipertahankan tanpa perlu menggantinya ke driver PostgreSQL. 

Migrasi infrastruktur dari provider database lama (Aiven) ke TiDB Cloud diatur sebagai lapisan terpisah di mana kode Next.js terintegrasi penuh dengan penanganan ketahanan jaringan, validasi data angka murni, dan sinkronisasi berkas media pada Cloudinary Server-Side SDK.
```text
Browser (Client Components)
  |
  v (Cookies / Sessions)
Next.js 14 App Router (Deployed on Vercel)
  |-- Halaman Publik dan Antarmuka UI (Tailwind CSS + Framer Motion)
  |-- Route Handler API Terproteksi: auth, films, engagement
  |
  |-- mysql2 connection pool (lib/db.ts) --------> TiDB Cloud Starter (Port 4000)
  |   ├── Validasi Data Angka Murni (INT ID)       ├── users, sessions, films
  |   └── Mekanisme Auto-Retry 3x & TLS 1.2        └── ratings, comments (Cascaded)
  |
  `-- Cloudinary Server-Side SDK ---------------> Cloudinary Media Storage
      └── Optimasi Otomatis q_auto, f_auto          ├── folder: vivia_cinema (Videos)
                                                    └── folder: thumbnails (Images)
```
---## 🛠️ Teknologi Utama- **Next.js 14 (App Router)** dan **React 18** sebagai kerangka kerja utama.- **TypeScript** untuk pengetikan kode yang aman dan terstruktur (*Type-Safe*).- **Tailwind CSS** untuk desain antarmuka sinematik dan **Framer Motion** untuk animasi transisi modal.
- **`mysql2/promise`** untuk mengelola *connection pool* database secara asinkron.- **Cloudinary SDK** untuk menangani proses unggah dan penghapusan video serta gambar thumbnail di server.- **Lucide React** untuk penyediaan ikon antarmuka.- **HeidiSQL** digunakan sebagai alat GUI (Graphical User Interface) administrasi manajemen database (Hanya sebagai alat bantu lokal, bukan sebagai dependensi runtime aplikasi Next.js).- **Vercel** digunakan untuk kebutuhan deployment aplikasi Next.js, sementara database TiDB Cloud dan penyimpanan Cloudinary tetap berjalan sebagai layanan eksternal terpisah.
---## 📂 Struktur Berkas Penting & Penjelasan Komponen```text
app/page.tsx                 Titik masuk utama untuk merender halaman beranda publik
app/admin/page.tsx           Dashboard manajemen CRUD film terproteksi khusus untuk Admin
app/watch/[id]/              Route khusus untuk halaman pemutar video utama
app/api/auth/route.ts        Route Handler untuk proses pendaftaran, login, validasi sesi, ubah profil, dan logout
app/api/films/route.ts       Route Handler CRUD data katalog film beserta integrasi upload Cloudinary
app/api/engagement/route.ts  Route Handler pengelolaan rating bintang dan komentar murni berbasis INT ID
components/CinemaApp.tsx     Orkestrasi utama UI beranda dan pemetaan properti dbId murni angka
components/MovieSlider.tsx   Komponen slider kategori adaptif dengan ukuran halaman dinamis berbasis lebar layar
components/MovieCard.tsx     Komponen kartu film individual dilengkapi preview video interaktif
components/SocialPanel.tsx   Sidebar interaksi komentar dan rating berbasis parameter ID angka murni (dbId)
lib/db.ts                    Penyediaan connection pool MySQL/TiDB, TLS sertifikat CA, dan fungsi wrapper auto-retry
lib/cloudinary.ts            Konfigurasi inisialisasi modul Cloudinary server-side
lib/data.ts                  Daftar data statis kategori konten film
lib/types.ts                 Definisi tipe data TypeScript global proyek
lib/hooks/useWatchlist.ts    Pengelolaan data watchlist berbasis sinkronisasi LocalStorage browser
lib/hooks/useEngagement.ts   Custom hook untuk mensanitasi awalan teks ID sebelum dikirim ke API engagement
database.sql                 Skema database ter-sanitasi dan sinkron untuk inisialisasi tabel TiDB Cloud
certs/isrgrootx1.pem         Sertifikat CA resmi TiDB Cloud untuk jabat tangan enkripsi TLS (Wajib dijaga privat)
```
---## 💻 Panduan Menjalankan Proyek di Lingkungan Lokal### 1. Prasyarat Sistem- **Node.js** versi **18.17** atau yang lebih baru.- Pengelola paket **npm** bawaan Node.js.- Akun layanan **TiDB Cloud** aktif untuk klaster basis data.- Akun layanan **Cloudinary** untuk menampung unggahan file media dari dasbor admin.- Aplikasi **HeidiSQL** (Opsional) untuk memeriksa struktur tabel dan data secara visual.
### 2. Pemasangan Dependensi PustakaBuka terminal di dalam direktori root proyek Anda, kemudian jalankan perintah berikut:```bash
npm install
```

### 3. Pembuatan Konfigurasi Lingkungan Terproteksi (`.env.local`)
Buat sebuah berkas baru dengan nama `.env.local` tepat di root direktori proyek Anda. **Jangan pernah meng-commit file ini ke repositori Git**.

Isi standar untuk database MySQL lokal:```env
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=
DB_NAME=vivia

CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_api_key
CLOUDINARY_API_SECRET=your_api_secret
```

**Konfigurasi Wajib untuk Penggunaan Klaster TiDB Cloud Starter:**
Salin parameter koneksi yang Anda peroleh dari tombol **Connect** pada dasbor TiDB Cloud Anda:```env
DB_HOST=://tidbcloud.com
DB_PORT=4000
DB_USER=nama_user_tidb_anda.root
DB_PASSWORD=password_rahasia_klaster_anda
DB_NAME=vivia_cinema

CLOUDINARY_CLOUD_NAME=isi_cloud_name_cloudinary_anda
CLOUDINARY_API_KEY=isi_api_key_cloudinary_anda
CLOUDINARY_API_SECRET=isi_api_secret_cloudinary_anda
```
> ⚠️ **Catatan Penting Keamanan TLS**: File `lib/db.ts` telah dikonfigurasi untuk mewajibkan enkripsi TLS minimum versi 1.2 dan parameter `rejectUnauthorized: true`. Kode aplikasi secara eksplisit membaca sertifikat resmi TiDB Cloud yang diletakkan pada folder `certs/isrgrootx1.pem` menggunakan modul `fs.readFileSync()`. Hal ini menjamin proses jabat tangan (*handshake*) TLS berjalan lancar di server lokal maupun lingkungan serverless Next.js di Vercel tanpa memicu kegagalan sertifikat tidak dikenal. **Jangan pernah mematikan `rejectUnauthorized` menjadi `false`** hanya untuk menghilangkan eror SSL, demi menjaga keamanan data produksi dari serangan interseptor.
### 4. Menyiapkan Skema Tabel DatabaseSebelum menjalankan aplikasi, Anda harus membuat database baru dan mengimpor struktur tabel ke TiDB Cloud. Jalankan perintah inisialisasi awal berikut melalui HeidiSQL:```sql
CREATE DATABASE IF NOT EXISTS `vivia_cinema` DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;
USE `vivia_cinema`;
```
Setelah database dibuat, buka berkas `database.sql`, lakukan audit/pemeriksaan kode, lalu jalankan seluruh isi struktur tabelnya di HeidiSQL. 

*Catatan Sanitasi*: Seluruh data contoh kuno bawaan MySQL lokal lama (termasuk hash password sesi dan teks komentar contoh Aiven lama seperti `'embers-of-anadara'`) telah dibersihkan total dari berkas `database.sql` baru ini. Hal ini dilakukan untuk menghindari kegagalan tipe data (*Incorrect integer value*) pada kolom `film_id` yang kini wajib bertipe **`INT UNSIGNED`**. Jangan pernah menyebarkan dump database yang berisi token sesi aktif pengguna ke repositori publik tanpa sanitasi.
### 5. Menjalankan AplikasiUntuk memulai server pengembangan lokal Next.js dengan fitur pemuatan ulang otomatis (*Hot Reload*), jalankan perintah:```bash
npm run dev
```
Buka peramban browser Anda lalu akses alamat `http://localhost:3000`.

Untuk menguji kesiapan kompilasi produksi (*Build Testing*) sebelum dipublikasikan, gunakan perintah:```bash
npm run build
npm start
```
---## 📊 Menghubungkan TiDB Cloud Melalui HeidiSQL
Aplikasi Next.js terkoneksi langsung menggunakan variabel lingkungan `DB_*` saat runtime, sehingga HeidiSQL tidak memiliki kaitan runtime dengan aplikasi. HeidiSQL murni bertindak sebagai alat bantu visual untuk mengelola database, memeriksa kolom tabel, mengaudit performa, dan mengeksekusi kueri koreksi.

Berikut langkah pengaturan koneksi aman di HeidiSQL:1. Masuk ke TiDB Cloud, buat atau reset password Anda, kemudian simpan kredensial tersebut di dalam aplikasi pengelola kata sandi (*password manager*).
2. Unduh file sertifikat CA (`isrgrootx1.pem`) dari panel TiDB Cloud dan taruh di folder `certs/` proyek Anda. Jangan pernah membagikan screenshot layar yang menampilkan password teks polos Anda.
3. Pada halaman utama HeidiSQL, buat sesi baru dan pilih Network Type: `MySQL (TCP/IP)`.
4. Isi kolom Hostname, User, Password, dan Port (`4000`) sesuai instruksi di panel TiDB Connect.5. Pindah ke tab **SSL** di HeidiSQL, centang pilihan gunakan enkripsi SSL/TLS, lalu masukkan path fisik menuju sertifikat CA TiDB yang telah Anda unduh.6. Klik **Open** untuk terhubung. Anda dapat menguji status koneksi dengan menjalankan perintah kueri berikut di tab Query:
```sql
SELECT 1;

SELECT VERSION();
SHOW DATABASES;
USE vivia_cinema;
SELECT DATABASE();
```
Aturan Operasional: Selalu pastikan kueri tabel aplikasi Next.js Anda diarahkan ke database buatan Anda (vivia_cinema). Jangan pernah menaruh atau memodifikasi tabel sistem internal database seperti tabel `sys`, `mysql`, atau `INFORMATION_SCHEMA`.
------------------------------
## 🔄 Rincian Alur Data Manajemen Film

   1. Autentikasi Hak Akses: Akun dengan peran Administrator melakukan proses login melalui rute /api/auth untuk mendapatkan token sesi terenkripsi yang tervalidasi.
   2. Pengiriman Form Data: Halaman dashboard admin mengirimkan berkas formulir (FormData) berisi metadata film, berkas biner video, dan berkas biner gambar sampul ke rute /api/films.
   3. Penyimpanan Video: Server Next.js menerima berkas biner video dan meneruskannya ke folder Cloudinary khusus bernama vivia_cinema menggunakan metode upload stream.
   4. Penyimpanan Gambar Sampul: Server Next.js memproses berkas biner gambar sampul dan mengunggahnya ke folder cloud terpisah, yaitu vivia_cinema/thumbnails.
   5. Optimasi Aset: Sebelum URL gambar sampul disimpan ke database, sistem secara otomatis menyisipkan parameter transformasi otomatis /upload/q_auto,f_auto/ agar ukuran berkas gambar menjadi sangat ringan ketika diakses dari perangkat mobile/desktop pengguna.
   6. Pencatatan Basis Data: URL HTTPS aman dari Cloudinary disimpan ke dalam kolom database video_path dan thumbnail_url pada tabel films bersama dengan data pelengkap lainnya.
   7. Penyajian Konten Beranda: Halaman beranda utama memanggil kueri publik melalui endpoint /api/films?public=1 untuk menampilkan daftar kartu film secara dinamic.
   8. Sinkronisasi Penghapusan (Cleanup Aset): Ketika Admin menekan tombol hapus film, sistem akan menjalankan perintah kueri hapus pada tabel films. Berkat hubungan relasi ON DELETE CASCADE yang ditegakkan pada database TiDB Cloud, seluruh baris data komentar pada tabel comments dan data rating pada tabel ratings yang terikat pada film tersebut akan otomatis terhapus bersih secara berantai. Setelah itu, server side SDK akan mengeksekusi penghapusan biner video dan gambar pada folder Cloudinary untuk mencegah terjadinya file sampah tidak bertuan (orphan assets).

ℹ️ Catatan Kinerja Buffer: Aplikasi ini menyimpan string URL media HTTPS, bukan menyimpan biner video dalam bentuk blob di dalam database. Proses unggah saat ini memanfaatkan alokasi memori buffer server internal. Disarankan untuk membatasi ukuran maksimal file video yang diunggah di level aplikasi agar proses eksekusi tidak melewati batas limit durasi runtime paket serverless yang Anda gunakan.

------------------------------
## 📱 Fitur Tampilan Beranda & UI Adaptif

* Ukuran Halaman Dinamis (Adaptive Slider): Komponen MovieSlider.tsx dibekali pendengar ukuran jendela browser (window.innerWidth) untuk memproses jumlah pembagian kartu film secara dinamis. Komponen memotong susunan array (.slice()) secara otomatis: 1 kartu film per halaman di resolusi gawai kecil (HP), 2 kartu film di tablet, dan 3 kartu film di desktop/laptop.
* Otomatisasi Reset Halaman: Ketika pengguna melakukan aksi pencarian judul film lewat kolom pencarian atau mengubah filter kategori utama konten, state nomor halaman kereta slider otomatis dikembalikan ke posisi Halaman 1 (Indeks 0) untuk mencegah UI kosong akibat offset halaman lama.
* Navigasi Komponen: Jika jumlah data film di suatu kategori melebihi kapasitas layar dinamisnya, tombol navigasi panah kiri dan kanan akan aktif untuk menggeser daftar halaman film berikutnya secara akurat.

------------------------------
## 🔍 Hasil Akhir Audit Prosedur, Implementasi Langkah, dan Trik Proyek
Berikut adalah pembuktian status implementasi berdasarkan evaluasi pedoman pengerjaan proyek terbaru:
## 1. Poin yang Sudah Sukses Diterapkan 100% di Dalam Kode

| Item Koreksi Dokumen | Status di Kode Baru | Lokasi Berkas & Keterangan Nyata |
|---|---|---|
| TiDB memakai driver MySQL | Sesuai 100% | Menggunakan modul mysql2/promise yang terbukti kompatibel dengan protokol gerbang MySQL TiDB Cloud. |
| Connection pool | Sesuai 100% | Diimplementasikan di lib/db.ts dengan pengaturan connectionLimit: 5, waitForConnections: true, dan pola Singleton Object. |
| TLS database eksplisit | Sesuai 100% | Berkas CA certs/isrgrootx1.pem dibaca secara fisik di lib/db.ts memakai fungsi fs.readFileSync(), menjamin kelancaran jabat tangan SSL di Vercel. |
| Auto-retry kueri tiga kali | Sesuai 100% | Menggunakan fungsi pembantu queryWithRetry di lib/db.ts. Otomatis mencoba ulang 3x khusus pada eror koneksi transient (ECONNREFUSED, PROTOCOL_CONNECTION_LOST) tanpa risiko duplikasi data kueri tulis. |
| Cloudinary SDK Integrasi | **Sesuai 100% | Diimplementasikan secara server-side pada app/api/films/route.ts dengan folder pemisah (vivia_cinema & thumbnails). |
| Optimasi q_auto,f_auto | Sesuai 100% | Terpasang aman via fungsi pembantu optimizeCloudinaryImageUrl di file app/api/films/route.ts sebelum data disimpan ke database. |
| Metadata-only database | Sesuai 100% | Tabel database hanya menyimpan string URL tautan Cloudinary, bukan file biner mentah media. |
| Cleanup Aset Cloudinary | Sesuai 100% | Fungsi DELETE dan PUT di app/api/films/route.ts memanggil modul cloudinary.uploader.destroy untuk menghapus file lama secara permanen. |
| Sinkronisasi Tipe Data ID | Sesuai 100% | Kolom film_id pada tabel comments dan ratings di database telah diubah menjadi tipe angka INT UNSIGNED agar sinkron dengan tabel utama films. |
| Sanitasi ID Teks di Browser | Sesuai 100% | Berkas custom hook useEngagement.ts menggunakan fungsi pembantu getCleanId() untuk otomatis membuang awalan teks "uploaded-" menjadi angka murni sebelum dikirim ke API. |
| Batas Validasi Komentar | Sesuai 100% | Rute app/api/engagement/route.ts memperketat validasi server-side maksimal panjang komentar 280 karakter sesuai kapasitas kolom database. |
| Slider Dinamis Adaptif | Sesuai 100% | Komponen MovieSlider.tsx membagi halaman secara fleksibel (1 di HP, 2 di tablet, 3 di desktop) mengikuti lebar responsif per gawai. |
| Pembersihan Kode Kuno | Sesuai 100% | Segala bentuk komentar host kuno Aiven telah dibersihkan sepenuhnya dari dump database dan file konfigurasi. |

## 2. Klarifikasi Status Kebijakan Awal yang Dikoreksi / Disesuaikan

| Kebijakan Awal Dokumen | Status Penyesuaian Realistis | Alasan Teknis & Solusi yang Diterapkan |
|---|---|---|
| Cron anti-sleep otomatis | Ditiadakan | Kebijakan suspensi klaster gratis ditentukan oleh durasi Request Unit (RU) penyedia layanan. Membuat rute /api/cron/ping palsu tidak menjamin klaster terhindar dari mode tidur. Proyek diganti menggunakan fungsi queryWithRetry untuk menangani proses bangun klaster secara otomatis saat kueri pertama ditembak. |
| ISR revalidate: 3600 | Ditiadakan | Katalog film utama Vivia Cinema dikonfigurasi menggunakan penanda dinamis export const dynamic = "force-dynamic" dan parameter fetch cache: "no-store". Penggunaan ISR (Incremental Static Regeneration) fiktif justru akan menghambat Admin melihat hasil film yang baru diunggah secara real-time. |
| HeidiSQL sebagai dependensi Next.js | Tidak Sesuai | HeidiSQL murni merupakan aplikasi bawaan sistem operasi Windows untuk administrasi database visual pengembang, bukan pustaka dependensi Node.js. Next.js terhubung mandiri menggunakan variabel lingkungan. |
| Klaim Kapasitas Gratis Tanpa Batas | Harus Diaudit | Seluruh kuota bandwidth upload, penyimpanan media, dan unit kueri terikat penuh pada limitasi paket gratis yang sedang aktif pada akun Cloudinary dan TiDB Cloud Anda. |

------------------------------
## 🚀 Prosedur Migrasi Database Langkah Demi Langkah

   1. Pencadangan Data Lama: Ekspor data dari server database lama Anda ke dalam bentuk file SQL ter-enkripsi dan simpan pada penyimpanan lokal yang aman.
   2. Audit Kolom Komparasi: Periksa keselarasan susunan nama kolom, pengindeksan (indexing), foreign key, jumlah total baris data, dan konfigurasi encoding karakter database.
   3. Pembuatan Ruang Kerja Baru: Jalankan perintah pembuatan database baru bernama vivia_cinema pada konsol server klaster TiDB Cloud Anda.
   4. Eksekusi Inisialisasi Skema: Jalankan struktur perintah pembuatan tabel bersih dari file database.sql baru tanpa membawa data session aktif lama yang kedaluwarsa.
   5. Migrasi Data Ter-Sanitasi: Lakukan proses import data baris untuk tabel users dan films terlebih dahulu. Untuk data tabel comments dan ratings bawaan dump lokal lama, bersihkan segmentasi ID teksnya agar berubah menjadi angka murni sebelum dimasukkan agar tidak memicu kegagalan integritas foreign key.
   6. Pemisahan Token Sesi Kuno: Jangan memindahkan data baris pada tabel sessions lama Anda. Biarkan tabel sesi kosong saat inisialisasi awal agar para pengguna melakukan proses login ulang secara aman untuk mendaftarkan token otentikasi baru di TiDB Cloud.
   7. Verifikasi Kueri: Jalankan kueri pengujian jumlah baris (COUNT(*)) antara database lama dengan database baru untuk memastikan tidak ada data yang hilang di tengah jalan.
   8. Pengalihan Variabel Lingkungan: Ganti nilai kredensial DB_* pada file .env.local lokal Anda atau panel pengaturan Environment Variables di dasbor Vercel menuju alamat endpoint klaster TiDB Cloud yang baru.
   9. Uji Fungsionalitas Akhir: Lakukan pengujian langsung pada browser lokal untuk mencoba fitur pendaftaran user, login masuk, pembacaan katalog film beranda, unggah film baru, edit metadata, hapus konten film, pengiriman rating bintang, penulisan komentar baru, serta fungsi simpan watchlist.

------------------------------
## 🌐 Panduan Deployment Terintegrasi ke Vercel

   1. Sanitasi Repositori: Pastikan file .env.local, berkas berkunci .pem, atau password teks polos apa pun sudah terdaftar di file .gitignore agar tidak bocor ke repositori git publik.
   2. Impor Proyek: Masuk ke dasbor akun Vercel Anda, klik Add New Project, lalu pilih repositori Git proyek Vivia Cinema Anda.
   3. Pengisian Variabel Lingkungan: Pada kolom Environment Variables di Vercel, daftarkan 8 buah parameter rahasia berikut dengan nilai yang sesuai:
   * DB_HOST
      * DB_PORT
      * DB_USER
      * DB_PASSWORD
      * DB_NAME
      * CLOUDINARY_CLOUD_NAME
      * CLOUDINARY_API_KEY
      * CLOUDINARY_API_SECRET
   4. Proses Deploy: Tekan tombol Deploy. Vercel akan otomatis menyusun proses kompilasi bundel kode Next.js Anda secara aman dan memublikasikan alamat domain production situs Anda.
   5. Verifikasi Jalur URL: Setelah proses build selesai, buka alamat url production Anda dan lakukan pengujian fungsionalitas pada rute /, /admin, /api/auth, dan /api/films?public=1 untuk memastikan tidak ada hambatan koneksi CORS atau TLS.

------------------------------
## 🔒 Panduan Keamanan & Manajemen Operasional Jangka Panjang

* Keamanan Kredensial: Jangan pernah mengunggah data rahasia API key, password root database, atau berkas file sertifikat CA privat klaster Anda ke publik. Jika kredensial tidak sengaja bocor atau terekam pada tangkapan layar, segera lakukan proses reset password saat itu juga di panel kontrol provider.
* Peningkatan Algoritma Hashing: Sistem autentikasi saat ini menggunakan enkripsi hash bawaan. Untuk tingkat keamanan standar produksi komersial tingkat tinggi di masa depan, pertimbangkan untuk bermigrasi menggunakan library hashing khusus seperti bcrypt atau argon2id guna menangkal ancaman serangan rainbow table.
* Pembatasan Skala Unggah File: Selalu batasi ukuran maksimal kapasitas file video yang boleh diunggah di dalam kode aplikasi Next.js untuk mencegah terjadinya pemutusan koneksi sepihak (timeout) akibat batas runtime pemrosesan paket serverless Vercel.
* Audit Integrasi Cookie Sesi: Selalu lakukan pengujian berkala pada properti pengaturan cookie token sesi aplikasi di server production untuk memastikan tanda parameter Secure, HttpOnly, dan SameSite=Strict aktif dengan benar demi melindungi data pengguna dari ancaman pencurian sesi.
* Pembersihan Rutin Berkas Media: Lakukan audit pencocokan data secara berkala antara baris URL gambar/video di tabel database dengan isi folder penyimpanan Cloudinary untuk memastikan tidak ada aset tak bertuan yang memakan kapasitas penyimpanan cloud Anda akibat proses pembatalan upload di tengah jalan.
* Manajemen Cadangan Berkala: Lakukan backup file SQL database Anda secara terjadwal untuk mengantisipasi kesalahan fatal operasional penghapusan data atau malfungsi sistem yang tidak disengaja.

------------------------------
## 🔍 Panduan Troubleshooting (Pemecahan Masalah Singkat)## ❌ Masalah 1: Database Tidak Tersambung / Tampilan Eror Database

* Penyebab Umum: Kesalahan pengisian string host, port, user, password, database name di file .env.local, masalah kegagalan konfigurasi whitelist jaringan TiDB Cloud, atau masa aktif klaster gratis Anda telah habis ditangguhkan.
* Solusi Penanganan: Periksa ulang kecocokan kredensial variabel lingkungan Anda. Lakukan uji coba koneksi mandiri dengan menjalankan perintah kueri dasar SELECT 1; langsung melalui aplikasi HeidiSQL untuk memastikan apakah kendala murni berasal dari kesalahan parameter aplikasi Next.js atau masalah eksternal dari provider server TiDB Cloud.

## ❌ Masalah 2: Proses Upload Media ke Cloudinary Mengalami Kegagalan

* Penyebab Umum: Kredensial API key atau secret Cloudinary salah ketik, ukuran ukuran file video yang diunggah melebihi batas ketentuan paket gratis, tipe berkas biner tidak didukung, atau durasi unggah melewati batas maksimal alokasi runtime serverless Next.js.
* Solusi Penanganan: Periksa keabsahan tiga pasang variabel Cloudinary Anda di file konfigurasi. Pastikan variabel API secret ditaruh di lingkungan server-side Route Handler, dan jangan pernah mengekspos kunci secret tersebut di dalam kode Client Components React. Jalankan pengecekan log terminal Next.js untuk memantau detail pesan eror objek kegagalan yang dilemparkan oleh Cloudinary SDK.

## ❌ Masalah 3: Daftar Film Baru Tidak Muncul di Tampilan Halaman Beranda Publik

* Penyebab Umum: Parameter query string ?public=1 tidak menyertakan response data yang sah, terjadi kerusakan struktur tabel kueri pada tabel films, nilai kolom alamat url video_path kosong, atau penulisan string nama kategori film di form admin tidak cocok dengan data statis array kategori bawaan aplikasi (Feature, Short, Documentary, Experimental).
* Solusi Penanganan: Akses langsung endpoint rute URL /api/films?public=1 melalui browser untuk melihat isi balikan format JSON data film. Periksa ketepatan penulisan huruf besar/kecil nama kategori saat menginput film baru di form dashboard admin, dan pastikan tidak ada data kolom bernilai NULL pada kolom database yang memiliki syarat wajib isi (NOT NULL).

## ❌ Masalah 4: Daftar Film Mengalami Penumpukan UI Baris Kosong / Kereta Slider Tidak Bergeser

* Penyebab Umum: Perubahan logic pada berkas komponen pembagian slider film tidak tersimpan dengan benar, atau aplikasi masih menggunakan nilai pembagian baris halaman statis bawaan kode lama.
* Solusi Penanganan: Pastikan berkas kode pada komponen components/MovieSlider.tsx Anda telah menggunakan fungsi pembantu hook pendengar ukuran layar responsif browser terbaru. Jalankan proses pembersihan cache peramban atau buka situs web Anda menggunakan mode penyamaran (Incognito Mode) untuk memvalidasi bahwa visual tata letak grid kereta slider telah terbagi secara adaptif (1 film di HP, 2 film di tablet, dan 3 film di desktop) tanpa menyisakan ruang kosong canggung.