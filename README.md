# NEXA Ops Center v4.0 — Supabase Edition

Internal operations dashboard for NEXA Tech Labs, built with React + Vite + Tailwind + **Supabase** (Postgres, Auth, Realtime).

Target URL: `ops.nexatechlabs.my.id`

## Baru di v4.0: 4 Fitur Besar Sekaligus 🚀

### 1. Notifikasi 🔔
Ikon lonceng di header dengan badge jumlah. Otomatis menampilkan: task overdue, task aktif milikmu, approval pending CEO, bug belum closed, invoice belum lunas, slip gaji baru, dan reminder belum absen. Tap notifikasi → langsung lompat ke modulnya. Hanya muncul sesuai akses role.

### 2. Slip Gaji PDF 🧾
Tombol "Download PDF" di tiap slip → buka tampilan slip rapi siap cetak/simpan. Di HP & desktop: pilih "Save as PDF" di dialog print. Cocok untuk arsip dan dikirim ke anggota. Tidak butuh tanda tangan basah.

### 3. Install ke HP (PWA) 📲
Aplikasi sekarang installable. Di HP: menu browser → "Add to Home Screen". Di desktop Chrome: ikon install di address bar, atau tombol "⤓ Install" yang muncul di header. Setelah terinstall jalan seperti app native, plus offline shell (tetap butuh internet untuk data Supabase). Panduan juga ada di SOP Center.

### 4. Search Global + Kalender 🔍📅
- **Search**: kotak pencarian di header (desktop & mobile) — cari project, task, lead/client, anggota tim, invoice, slip gaji, bug dalam satu tempat. Tap hasil → lompat ke modul.
- **Kalender**: modul baru menampilkan semua deadline project, due date task, dan jatuh tempo invoice dalam tampilan bulanan + daftar "Mendatang". Item overdue ditandai merah.

## v3.4: Lupa Password & Ganti Password 🔑

- **Lupa password** (di halaman login): klik "Lupa password?" → masukkan email → Supabase kirim link reset. Buka link itu di device yang sama → muncul form "Buat password baru".
- **Ganti password sendiri**: tersedia di Settings (semua role) — tidak perlu lagi minta CEO/CTO reset manual via dashboard.

### ⚠️ Wajib disetel agar link reset bekerja

Di Supabase Dashboard → **Authentication → URL Configuration**:

1. **Site URL** → isi domain production, mis. `https://ops.nexatechlabs.my.id` (atau URL Netlify kamu).
2. **Redirect URLs** → tambahkan semua URL yang dipakai untuk akses app, contoh:
   - `https://ops.nexatechlabs.my.id`
   - `https://<nama-project>.netlify.app`
   - `http://localhost:5173` (untuk development)

Tanpa ini, link reset password akan redirect ke alamat yang salah dan gagal.

**Catatan kuota email**: Supabase pakai email bawaan (built-in SMTP) dengan limit sekitar beberapa email/jam di free tier — cukup untuk tim kecil. Kalau sering kena limit, set custom SMTP di Authentication → Email Templates / SMTP Settings.

## Baru di v3.3

- **Responsif penuh**: nav pill horizontal yang bisa di-scroll di HP/tablet, tombol logout selalu terjangkau, indikator sync versi compact, header tidak meluber di layar kecil. Desktop tetap pakai sidebar.
- **Profil Saya + Quick Check-in**: panel di Dashboard — sapaan, role, fee %, jumlah task aktif, dan tombol "Check-in Hadir Sekarang" sekali tap (langsung tercatat di Attendance).
- **SOP baru di SOP Center**: Onboarding Karyawan Baru, Email Login (kebijakan Gmail), dan Offboarding.

### Pakai Gmail untuk login? Bisa, dan tidak perlu "ngakalin"

Email domain `@nexatechlabs.my.id` **tidak wajib aktif/hidup** — aplikasi tidak pernah mengirim email verifikasi karena user dibuat admin dengan "Auto Confirm". Email di sini cuma berfungsi sebagai *identitas pencocokan*. Jadi:

1. Buat user di Supabase Auth pakai **Gmail pribadi** anggota (mis. `ucup.yusuf@gmail.com`) + password, centang Auto Confirm.
2. Login sebagai CEO → modul **Team** → ubah "Login Email" anggota tersebut jadi Gmail yang sama.
3. Selesai. Dia login pakai Gmail-nya, role tetap sesuai Team Directory.

Bonus pakai Gmail aktif: fitur reset password Supabase jadi bisa dipakai kalau suatu saat dibutuhkan.

### Alur karyawan baru (juga ada di SOP Center)

1. CEO buka modul **Team** → form "Tambah Anggota Baru": nama, email login (Gmail boleh), role, fee %.
2. Admin buat akun di **Supabase Auth** dengan email yang sama + password sementara (Auto Confirm).
3. Kirim password via DM pribadi, minta segera diganti.
4. Hari pertama: login → check-in dari dashboard → baca SOP Center.
5. Keluar dari tim? Klik **Nonaktifkan** di Team Directory — aksesnya langsung turun jadi Guest.

## v3.2: CEO Tools

- **Tambah Anggota Baru** (CEO): form di modul Team — nama, email login, role, fee %. Catatan: akun password tetap dibuat di Supabase Auth (Authentication → Add user) dengan email yang sama; aplikasi yang menentukan role-nya.
- **Nonaktifkan anggota** (CEO): satu klik di Team Directory. Anggota Inactive yang login otomatis turun jadi Guest (akses dicabut tanpa hapus akun).
- **Pengumuman CEO**: panel broadcast di Dashboard, semua anggota melihatnya, hanya CEO yang bisa posting/hapus.

## v3.1: Payroll / Slip Gaji 🧾

- **Hitungan otomatis**: nilai project → pool fee tim 50% → dibagi otomatis sesuai persentase tiap anggota.
- **Persenan diatur CEO**: hanya CEO yang bisa mengubah persentase fee (panel khusus di modul Slip Gaji, tersimpan ke database). Total > 100% otomatis diberi peringatan; sisa persen masuk kas NEXA.
- **Slip diterbitkan Finance**: Rangga (atau CEO) generate slip untuk semua anggota sekali klik, lengkap nomor slip otomatis (SLIP-YYYYMM-XXX).
- **Pemasukan & potongan berkategori**: tiap slip bisa ditambah item pemasukan (Fee Project, Bonus, Lembur) dan potongan (Kasbon, Denda, dll). Net dihitung otomatis.
- **Terintegrasi kas**: tombol "Tandai Dibayar" otomatis mencatat pengeluaran kategori "Gaji/Fee Tim" di Finance.
- **Privasi slip**: anggota biasa hanya melihat slip miliknya sendiri; CEO & Finance melihat semua.
- **Copy slip** sebagai teks rapi untuk dikirim via WhatsApp.
- **Finance upgrade**: kolom kategori di transaksi (dropdown pemasukan/pengeluaran) + rekap total per kategori.
- Kebijakan aktif di seed: **fee Yusuf 2%** (baru 1x posting konten) — bisa dinaikkan CEO kapan saja dari panel persentase.

## Yang Berubah di v3.0

- **Login beneran**: Supabase Auth email + password. Tidak ada lagi password dummy `nexa123`. Akun dibuat admin lewat Supabase Dashboard.
- **Database beneran**: semua data (project, task, attendance, CRM, finance, dll) tersimpan di Postgres dengan Row Level Security — hanya user yang login yang bisa baca/tulis.
- **Realtime multi-user sync**: perubahan dari satu device langsung muncul di device lain. Ada indikator sync di header (Cloud Synced / Syncing / Sync Error).
- **Role otomatis dari email**: saat login, role diambil dari Team Directory berdasarkan email. Email yang tidak terdaftar masuk sebagai Guest (akses terbatas). CEO/CTO bisa edit mapping email di modul Team.
- **Backup tetap ada**: export JSON dari Settings, import JSON untuk restore ke database, dan reset seed (hati-hati: menimpa data semua user).
- Fitur v2.5 tetap: Work Board (Backlog/Todo/In Progress/In Review/Done), Attendance Center (CEO/CTO/PM bisa absenin anggota lain), CEO Dashboard (saldo, total client, absensi, task pipeline).

## Setup Supabase (sekali saja, ±10 menit)

1. **Buat project** di [supabase.com](https://supabase.com) (free tier cukup).
2. **Jalankan schema**: buka SQL Editor di dashboard Supabase, copy-paste seluruh isi `supabase/schema.sql`, klik Run. Ini membuat tabel `nexa_collections`, RLS policy, dan mengaktifkan realtime.
3. **Buat user login**: Authentication → Users → Add user → Create new user. Isi email + password, centang **Auto Confirm User**. Buat untuk setiap anggota tim. Email default yang dikenali aplikasi:

   | Email | Role |
   |---|---|
   | fauzan@nexatechlabs.my.id | CEO |
   | rian@nexatechlabs.my.id | CTO |
   | mirza@nexatechlabs.my.id | Biz Dev + QA |
   | iqbal@nexatechlabs.my.id | Project Manager |
   | syawal@nexatechlabs.my.id | UI/UX Designer |
   | yusuf@nexatechlabs.my.id | Marketing |
   | rangga@nexatechlabs.my.id | Staff Finance |

   Mau pakai email lain (mis. Gmail pribadi)? Boleh — buat user dengan email itu, lalu setelah login sebagai CEO, buka modul **Team** dan ubah "Login Email" anggota yang bersangkutan.
4. **Matikan signup publik** (wajib, ini app internal): Authentication → Sign In / Up → matikan **Allow new users to sign up**.
5. **Ambil API keys**: Settings → API → salin `Project URL` dan `anon public` key.

## Local Development

```bash
cp .env.example .env
# edit .env, isi VITE_SUPABASE_URL dan VITE_SUPABASE_ANON_KEY

npm install
npm run dev
```

Open `http://localhost:5173`. Saat pertama kali login dan database masih kosong, aplikasi otomatis mengisi seed data.

## Production Build

```bash
npm run build
npm run preview
```

## Deploy ke Vercel

1. Push folder ini ke GitHub (`.env` tidak ikut ke-push, sudah di-gitignore).
2. Import repository di Vercel. Framework preset: **Vite**, build `npm run build`, output `dist`.
3. **Project Settings → Environment Variables**, tambahkan:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
4. Deploy. Tambah domain `ops.nexatechlabs.my.id`, set DNS:

```txt
Type: CNAME
Name/Host: ops
Value/Target: cname.vercel-dns.com
```

5. (Disarankan) Di Supabase: Authentication → URL Configuration → set Site URL ke `https://ops.nexatechlabs.my.id`.

## Catatan Keamanan

- `anon` key memang public-by-design (dilindungi RLS), tapi `service_role` key **tidak boleh** ada di frontend / repo / .env Vercel.
- RLS membatasi akses tabel hanya untuk user yang sudah login. Signup publik harus dimatikan agar tidak ada orang luar yang bisa bikin akun.
- Tetap jangan simpan password/API key/Midtrans key di modul Access & Security — modul itu hanya untuk mencatat lokasi vault.
- Role di aplikasi ini adalah role *tampilan* (UI gating). Semua user yang login punya akses tulis yang sama di level database. Untuk tim internal kecil yang saling percaya ini cukup; kalau suatu saat butuh permission ketat per role di level database, itu upgrade berikutnya.

## Operating Habit

Backup JSON mingguan dari Settings → simpan di Google Drive `/NEXA/Ops Center Backup/`. Database cloud aman, tapi backup itu seperti asuransi: membosankan sampai hari di mana ia menyelamatkanmu.

## Troubleshooting

- **Layar "Supabase belum dikonfigurasi"** → env variable belum diisi (lokal: `.env`; Vercel: Environment Variables lalu redeploy).
- **"Gagal terhubung ke database"** setelah login → `supabase/schema.sql` belum dijalankan, atau RLS policy belum dibuat.
- **Login gagal terus** → pastikan user dibuat dengan "Auto Confirm User", atau confirm manual di dashboard.
- **Realtime tidak jalan (indikator "Realtime Off")** → pastikan bagian `alter publication supabase_realtime...` di schema.sql sudah dijalankan. Data tetap tersimpan; hanya sinkronisasi live antar tab yang nonaktif sampai refresh.
