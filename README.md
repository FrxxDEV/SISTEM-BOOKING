# ⚽ FutsalHub - Sistem Booking Lapangan Futsal

Aplikasi web full-stack untuk manajemen dan pemesanan lapangan futsal. Dibangun menggunakan **Next.js (App Router)** dan **Tailwind CSS** dengan antarmuka bernuansa putih-hijau yang *clean* dan modern. Proyek ini menggunakan **File JSON lokal** sebagai simulasi database, sangat cocok untuk keperluan tugas sekolah/kuliah tanpa perlu setup database eksternal yang rumit.

---

## ✨ Fitur Utama

Aplikasi ini memisahkan logika dan tampilan secara tegas antara **Customer** dan **Admin**.

### 🧑‍💻 Area Customer (Public & User)
- **Katalog Lapangan:** Melihat daftar lapangan yang tersedia beserta harga dan foto.
- **Sistem Booking Cerdas:** Memilih tanggal dan melihat slot jam yang tersedia.
- **Pencegahan Double-Booking:** Slot jam yang sudah berstatus *Pending* atau *Approved* otomatis terkunci dan tidak bisa diklik.
- **Customer Dashboard:** Melihat riwayat pesanan (Pending, Approved, Rejected) dan tiket digital.
- **Autentikasi:** Sistem Login & Register sederhana khusus pengunjung.

### 🛡️ Area Admin (Protected)
- **Halaman Login Terpisah:** URL khusus (`/admin/login`) untuk masuk sebagai pengelola.
- **Admin Dashboard:** Menampilkan ringkasan data seperti total pendapatan dan jumlah booking hari ini.
- **Manajemen Pesanan:** Tabel untuk melihat semua pesanan masuk dengan tombol aksi **Approve** atau **Reject**.
- **Manajemen Lapangan (CRUD):** Menambah, mengedit harga/informasi, atau menghapus data lapangan.

---

## 🛠️ Teknologi yang Digunakan

- **Framework:** Next.js (App Router)
- **Bahasa:** JavaScript / React
- **Styling:** Tailwind CSS
- **Ikon:** Lucide React
- **Database:** Local JSON File System (`fs` module di Node.js)
- **Komponen UI:** Terinspirasi dari Shadcn UI (Modern, Minimalis, Realistis)

---

## 📂 Struktur Folder Utama

```text
├── app/
│   ├── (customer)/        # Route Group untuk halaman publik & user
│   │   ├── page.jsx       # Homepage
│   │   ├── fields/        # Detail Lapangan & Pengecekan Slot
│   │   └── dashboard/     # Halaman riwayat tiket user
│   ├── (admin)/           # Route Group khusus admin
│   │   ├── admin/login/
│   │   └── admin/dashboard/
│   └── api/               # Backend API Routes (Baca/Tulis JSON)
├── components/            # Reusable UI Components (Navbar, Footer, Card, Button)
├── data/                  # Folder Database Mocking (Penyimpanan Data)
│   ├── users.json
│   ├── fields.json
│   └── bookings.json
├── lib/                   # Utility & Helpers
│   └── db.js              # Script helper untuk read/write file JSON
└── public/                # Asset gambar & ikon
```

---

## 🚀 Cara Menjalankan Proyek (Local Development)

Ikuti langkah-langkah berikut untuk menjalankan aplikasi ini di komputer lokal:

1. **Clone repositori** atau ekstrak file proyek ke dalam folder komputer Anda.
2. Buka terminal/command prompt dan arahkan ke direktori proyek.
3. **Instal dependensi** dengan menjalankan:
   ```bash
   npm install
   ```
4. **Jalankan server pengembangan** dengan perintah:
   ```bash
   npm run dev
   ```
5. Buka browser dan akses **`http://localhost:3000`**.

---

## 🔐 Kredensial Default (Untuk Testing)

Karena proyek ini menggunakan data dummy (JSON), Anda bisa menggunakan akun berikut untuk masuk ke dalam sistem:

**Akun Admin:**
- **Email:** `admin@futsal.com`
- **Password:** `admin123`
- **Akses URL:** `http://localhost:3000/admin/login`

**Akun Customer:**
- **Email:** `user@gmail.com`
- **Password:** `user123`
- **Akses URL:** `http://localhost:3000/auth/login`
*(Atau Anda bisa membuat akun baru melalui halaman Register)*

---

## 📝 Catatan Pengembangan
- Semua data yang diubah atau ditambahkan (seperti booking baru atau lapangan baru) akan langsung tersimpan secara permanen di dalam folder `/data/*.json`.
- Pastikan folder proyek memiliki *write permission* agar modul `fs` Node.js dapat mengubah isi file JSON.

---
*Dibuat untuk keperluan Proyek Sekolah/Tugas Akhir.*
