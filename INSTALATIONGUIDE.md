# Panduan Instalasi deArk (Installation Guide)

Panduan lengkap cara memasang, memperbarui, dan menghapus **deArk Theme** serta **deArk Workspace Extension** untuk pengguna umum (tanpa perlu coding atau Node.js) maupun developer.

---

## Browser yang Didukung

deArk dapat digunakan di semua browser desktop berbasis **Chromium (Manifest V3)**:
- **Google Chrome** (`chrome://extensions`)
- **Microsoft Edge** (`edge://extensions`)
- **Brave Browser** (`brave://extensions`)
- **Arc / Vivaldi / Opera** (halaman Extensions masing-masing browser)

> **Kenapa ada 2 folder yang dipasang?**  
> Google Chrome memisahkan **Tema Browser** dan **Ekstensi Fungsional** secara ketat di Manifest V3. Karena itu, deArk terdiri dari 2 paket:
> 1. **`packages/chrome-theme`** — Mengubah tampilan frame jendela, tab bar, dan toolbar Chrome (**deArk Theme**).
> 2. **`packages/workspace-extension/dist`** — Halaman New Tab Workspace, To-Do List + Jobdesc URL, Bookmark Groups, dan Side Panel (**deArk Workspace**).
>
> Anda boleh memasang keduanya (disarankan agar tampilannya serasi) atau hanya memasang salah satunya saja.

---

## Metode 1: Instalasi Mudah untuk Pengguna Umum (Tanpa Coding / Tanpa Node.js)

### Langkah 1 — Unduh File deArk
1. Buka halaman repository GitHub **deArk**.
2. Klik tombol hijau **`<> Code`** → pilih **`Download ZIP`** *(atau unduh file `.zip` terbaru dari halaman **Releases** jika tersedia)*.
3. Ekstrak file `.zip` tersebut ke folder permanen di komputer Anda, misalnya:
   - **Windows**: `C:\Users\<NamaAnda>\Documents\deArk`
   - **macOS / Linux**: `~/Documents/deArk`

> ⚠️ **Penting:** Jangan hapus atau pindahkan folder hasil ekstrak setelah ekstensi dipasang, karena browser membaca file ekstensi langsung dari folder tersebut.

---

### Langkah 2 — Aktifkan Mode Pengembang (Developer Mode)
1. Buka browser Anda (misalnya Google Chrome).
2. Ketik **`chrome://extensions`** pada kolom alamat (*address bar*), lalu tekan **Enter**.
   - Untuk Edge: ketik **`edge://extensions`**
   - Untuk Brave: ketik **`brave://extensions`**
3. Aktifkan sakelar **Developer mode** (*Mode pengembang*) di pojok kanan atas halaman.

---

### Langkah 3 — Pasang Tema Browser (`deArk Theme`)
1. Di pojok kiri atas halaman Extensions, klik tombol **`Load unpacked`** (*Muat yang belum dibuka paketnya*).
2. Arahkan ke folder hasil ekstrak Anda, lalu pilih folder:
   ```text
   packages/chrome-theme
   ```
3. Klik **`Select Folder`**.
4. Warna frame, tab bar, dan toolbar browser akan langsung berubah menjadi **deArk Theme**.

---

### Langkah 4 — Pasang Ekstensi Workspace (`deArk Workspace`)
1. Kembali ke halaman **`chrome://extensions`**, klik tombol **`Load unpacked`** sekali lagi.
2. Arahkan ke folder hasil ekstrak Anda, lalu pilih folder:
   ```text
   packages/workspace-extension/dist
   ```
3. Klik **`Select Folder`**.
4. Ekstensi **deArk Workspace — Task & Jobdesc Manager** kini aktif!

---

### Langkah 5 — Verifikasi & Sematkan (Pin) Ikon Side Panel
1. Buka **Tab Baru (`Ctrl + T` / `Cmd + T`)** untuk membuka halaman **deArk Workspace**.
   - Jika Chrome menampilkan popup konfirmasi *"Did you mean to change your New Tab page?"*, klik **`Keep it`** (*Pertahankan*).
2. Agar **Side Panel** mudah diakses saat membuka situs kerja lain:
   - Klik ikon puzzle (**Extensions**) di pojok kanan atas toolbar Chrome.
   - Klik ikon **Pin (📌)** di samping **deArk Workspace — Task & Jobdesc Manager**.
   - Klik ikon **deArk** di toolbar kapan saja untuk membuka/menutup **Side Panel**.

---

## Metode 2: Instalasi dari Source Code (Untuk Developer)

Prasyarat: **Git**, **Node.js v18+**, dan **npm**.

```bash
# 1. Clone repository
git clone https://github.com/<username>/deArk.git
cd deArk

# 2. (Opsional) Generate ulang aset tema, logo, dan ikon ekstensi
node scripts/generate-assets.mjs

# 3. Install dependency, jalankan unit test, dan build produksi
cd packages/workspace-extension
npm install
npm test
npm run build
```

Setelah proses `npm run build` selesai, ikuti **Langkah 2–5** pada Metode 1 untuk memuat folder `packages/chrome-theme` dan `packages/workspace-extension/dist` di `chrome://extensions`.

---

## Cara Update ke Versi Terbaru (Data Tugas Tetap Aman)

1. Unduh versi terbaru dari GitHub (atau jalankan `git pull` + `npm run build` jika memakai Metode 2).
2. Timpa isi folder `deArk` Anda yang lama dengan file versi terbaru.
3. Buka **`chrome://extensions`**, cari kartu **deArk Workspace — Task & Jobdesc Manager**, lalu klik tombol **Reload (ikon panah melingkar ↻)**.
   - ✅ **Data tugas & bookmark Anda tidak akan hilang** selama menggunakan tombol **Reload** (jangan klik *Remove*).
4. Untuk memperbarui tema, klik **`Load unpacked`** → pilih ulang folder `packages/chrome-theme`.

---

## Cara Menghapus (Uninstall)

- **Menghapus Workspace Extension**: Buka `chrome://extensions` → klik **`Remove`** pada kartu **deArk Workspace — Task & Jobdesc Manager**.
- **Mengembalikan Tema Chrome ke Default**: Buka `chrome://settings/appearance` → pada bagian **Theme**, klik **`Reset to default`**.

---

## Pemecahan Masalah (Troubleshooting)

| Masalah | Solusi |
| :--- | :--- |
| Muncul error *"Manifest file is missing or unreadable"* saat Load unpacked | Pastikan Anda memilih folder **`packages/workspace-extension/dist`** (ada file `manifest.json` di dalamnya), bukan folder root `deArk` atau `packages/workspace-extension`. |
| Halaman New Tab masih menampilkan Google default | Pastikan ekstensi **deArk Workspace** aktif (toggle berwarna biru di `chrome://extensions`), lalu buka tab baru dan klik **Keep it** jika muncul konfirmasi Chrome. |
| Side Panel tidak terbuka saat ikon diklik | Pastikan Anda menggunakan Chrome versi 116+, lalu klik tombol **Reload (↻)** pada ekstensi di `chrome://extensions`. |
| Perubahan tema tidak langsung terlihat | Buka `chrome://settings/appearance` → klik **Reset to default**, lalu **Load unpacked** kembali folder `packages/chrome-theme`. |
