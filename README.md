## Progress Mingguan (Pertemuan 9-16)

### Pertemuan 9 (11 - 17 November 2026)
- Perancangan dan dokumentasi SRS dilakukan di repository Mobile (0111_BukuRamadan).

### Pertemuan 10 (18 November 2026 - 24 November 2026)

| Nama Pekerjaan | Hash Commit | Deskripsi |
| :--- | :--- | :--- |
| Inisialisasi Project | `1faef81` | Setup project Node.js, inisialisasi `package.json`, dan install dependency dasar. |
| Konfigurasi Database | `e3c2695` | Membuat koneksi database MySQL (`config/db.js`) dan file `.env.example`. |
| Skema SQL | `1135cb6` | Membuat tabel `users` dan `refresh_tokens` di `sql/schema.sql`. |
| Route Autentikasi | `5a0ab30` | Implementasi endpoint register, login, refresh, dan logout dengan JWT & bcrypt. |
| Middleware & Server | `46f1000` | Membuat middleware verifikasi token dan file utama `index.js`. |
| Script NPM | `b20f448` | Menambahkan script `start` dan `dev` di `package.json` untuk menjalankan server. |

### Pertemuan 11 (25 November 2026 - 1 Desember 2026)

| Nama Pekerjaan | Hash Commit | Deskripsi |
| :--- | :--- | :--- |
| Ganti Dependency DB | `f4c7718` | Mengganti library `mysql2` menjadi `pg` (PostgreSQL). |
| Konfigurasi PostgreSQL | `91284aa` | Menyesuaikan koneksi database (`config/db.js`) ke PostgreSQL. |
| Skema SQL PostgreSQL | `94d0e6e` | Mengubah format skema SQL ke standar PostgreSQL. |
| Refactor Query API | `61fc679` | Menyesuaikan query di `routes/auth.js` ke format parameter PostgreSQL (`$1`, `$2`). |

### Pertemuan 12 (2 - 8 Desember 2026)
- Perancangan ulang struktur database ke ORM Sequelize dan penyesuaian desain endpoint API pada repository Mobile.

### Pertemuan 13 (9 - 15 Desember 2026)
| Nama Pekerjaan | Hash Commit | Deskripsi |
| :--- | :--- | :--- |
| Konfigurasi Environment & Sequelize | `8c13136` – `1752acc` | Memperbarui `.env.example`, menambahkan `.sequelizerc`, serta menginstal dependensi `sequelize`, `pg-hstore`, dan `express-validator`. |
| Pembersihan File Lama | `1a69ab4` – `d9ea904` | Menghapus file lama yang sudah tidak terpakai (`routes/auth.js`, `middleware/auth.js`, dan `sql/schema.sql`). |
| Konfigurasi Database Sequelize | `eab8045` – `c64fbd7` | Menambahkan `config/config.js` dan mengubah koneksi database dari `pg` pool ke Sequelize di `config/db.js`. |
| Pembuatan Model Sequelize | `5f03696` – `5b6797e` | Membuat seluruh model Sequelize (`Puasa`, `Salat`, `Ceramah`, `Tilawah`, `Amalan`, `LaporanRamadan`, `User`) beserta `models/index.js`. |
| Middleware Autentikasi & Upload | `af33bea` – `7b83583` | Menambahkan `authMiddleware` (JWT), `uploadMiddleware`, dan `validateRequestMiddleware`. |
| Validasi Input Modul | `aa44c60` – `6a2820a` | Menambahkan skema validasi input untuk modul `auth`, `puasa`/`salat`, `ceramah`, `tilawah`, `amalan`, dan `laporan_ramadan`. |
| Implementasi Controller API | `b355f38` – `44f748b` | Membuat controller lengkap untuk seluruh fitur autentikasi, pencatatan ibadah harian, dan rekap galeri laporan Ramadan. |
| Routing Terpusat & Server | `51ddcd8` – `0b423dc` | Menggabungkan seluruh endpoint ke `routes/apiRoutes.js` dan memperbarui konfigurasi server utama di `index.js`. |

### Pertemuan 14 (16 - 23 Desember 2026)

| Nama Pekerjaan | Hash Commit | Deskripsi |
| :--- | :--- | :--- |
| Fitur CRUD Laporan, Chatbot & Storage | `572f341` | Menambahkan endpoint CRUD laporan Ramadan (`laporanCrudController.js`), fitur chatbot (`chatController.js` & `public/chat.html`), filter pencarian puasa (`puasaSalatController.js`), dukungan unggah foto ke Supabase Storage (`uploadMiddleware.js`), dokumentasi API Swagger (`docs/swagger.js`), serta penyesuaian server (`index.js`). |

### Pertemuan 15 (24 - 30 Desember 2026)

| Nama Pekerjaan | Hash Commit | Deskripsi |
| :--- | :--- | :--- |
| Perbaikan Login, Role, Swagger & Environment | `9ee5a66` | Mengubah payload login dari `loginKey` menjadi `identifier` pada chatbot (`public/chat.html`) dan Swagger (`docs/swagger.js`), menambahkan field `role` dengan default `siswa` pada `models/user.js` serta memasang `roleMiddleware` pada `routes/apiRoutes.js`, menghapus endpoint `/admin/users` dan `/tilawah/surah` yang tidak ada di Swagger, serta menambahkan `NODE_ENV` dan `POSTGRES_URL` pada `.env.example`. |
| Validasi Identifier & Role Siswa | `442574a` | Menambahkan dukungan `role: 'siswa'` pada payload JWT dan respons autentikasi, validasi `identifier` pada login, serta penyesuaian `.env.example`. |
| Perapihan Skema OpenAPI & Status 403 | `d58b0d8` | Merapikan skema OpenAPI, menambahkan dokumentasi status `403`, dan menyesuaikan konfigurasi tampilan Swagger UI. |
| Atribut Role Rekap & Keamanan Hapus File | `dd6408e` | Menambahkan atribut `role` pada respons rekap laporan (`laporanRamadanController.js`) dan membungkus `hapusFileLama` agar aman di lingkungan serverless *read-only*. |
| Log URL Server Lokal | `cfaa988` | Mencetak URL server, Swagger (`/api-docs`), dan chatbot (`/chat.html`) ke terminal saat server dijalankan di lokal (`index.js`). |
| Pembatasan Topik Chatbot | `b0d3328` | Memperketat prompt sistem di `controllers/chatController.js` agar asisten hanya menjawab topik seputar aplikasi BukuRamadan dan ibadah Ramadan. |
| Definisi Schemas OpenAPI | `3916717` | Menambahkan definisi `components.schemas` (`RegisterRequest`, `LoginRequest`, `User`, `PuasaSalat`, `Amalan`, `Ceramah`, `Tilawah`, `LaporanRamadan`) dan memperbaiki kode status OpenAPI. |
| Tampilan Desktop Chatbot | `21b73ca` | Memperbarui `public/chat.html` dengan tata letak desktop bergaya modern, modal login, riwayat sesi obrolan, chip pertanyaan cepat, dan aset ikon masjid (`public/assets/`). |
| Pemisahan `openapi.json` & Smoke Test | `42eacd7` | Memisahkan spesifikasi OpenAPI ke `docs/openapi.json`, menyederhanakan `docs/swagger.js`, menambahkan smoke test `tests/swagger.test.js`, dan mengarahkan script `npm test`. |



