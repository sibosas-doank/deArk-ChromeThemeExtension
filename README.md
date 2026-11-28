<p align="center">
  <img src="packages/workspace-extension/public/icons/icon-128.png" alt="deArk Logo" width="84" height="84" />
</p>

<h1 align="center">deArk</h1>

<p align="center">
  <strong>Chrome Theme & Workspace Task Manager Extension (Manifest V3)</strong><br />
  Frosted sky-glass sidebar, dark obsidian dot-grid canvas, To-Do List + Jobdesc URL, Bookmark Groups, dan Chrome Side Panel tersinkronisasi secara <em>real-time</em>.
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Chrome-Manifest%20V3-163A6B?style=flat-square&logo=googlechrome&logoColor=white" alt="Chrome Manifest V3" />
  <img src="https://img.shields.io/badge/Storage-100%25%20Local-1B1D22?style=flat-square" alt="100% Local Storage" />
  <img src="https://img.shields.io/badge/License-MIT-22C55E?style=flat-square" alt="MIT License" />
</p>

---

## Preview

### New Tab Workspace
![deArk New Tab Workspace](images/preview-newtab.png)

### Synced Chrome Side Panel
<p align="center">
  <img src="images/preview-sidepanel.png" alt="deArk Side Panel" width="380" />
</p>

---

## Fitur Lengkap

### 1. deArk Theme (`packages/chrome-theme`)
- Mewarnai *window frame*, *tab strip*, *toolbar*, *omnibox*, dan *bookmark bar* Chrome dengan gradasi kobalt-slate dan obsidian gelap yang serasi dengan halaman New Tab.
- Paket tema murni Manifest V3 tanpa skrip tambahan sehingga sangat ringan.

### 2. Spatial New Tab Workspace (`packages/workspace-extension`)
- **Left Frosted Glass Sidebar**: Dapat diperluas (`252px`) atau diciutkan menjadi *compact rail* (`64px`), dilengkapi *view switcher* **Workspace** & **Bookmarks**.
- **Obsidian Dot-Grid Canvas**: Ruang kerja gelap dengan bingkai kaca buram (*frosted glass*) dan pola titik yang nyaman untuk fokus harian.
- **Top Dynamic Status Island & Live Progress Ring**: Menampilkan ringkasan tugas aktif, jumlah selesai, serta persentase progres (*tabular-nums*) secara *real-time*.
- **Editable Workspace Title**: Klik judul workspace di kiri atas untuk mengganti namanya langsung (*inline edit*).
- **Right Floating Counter Pill**: Widget melayang di sisi kanan untuk melihat jumlah tugas `In Progress` dan langsung memfilter daftar hanya dengan 1 klik.

### 3. To-Do List, Catatan, Deadline & Jobdesc URL Manager
- **Bottom Floating Command Dock**: Tambahkan tugas baru secara instan dengan `Enter`, lengkap dengan tombol cepat untuk menambahkan **Deadline** (termasuk preset `Today`, `Tomorrow`, `+3d`), **Catatan**, dan **Jobdesc URL** (Notion, Jira, GitHub, Linear, Figma, Google Docs, dll.).
- **Status 1-Klik (`Not Started` → `In Progress` → `Done`)**: Ubah status lewat tombol status melingkar atau *status pill* pada setiap kartu tugas, atau pilih langsung di modal Edit.
- **Catatan & Indikator Deadline**: Tampilkan catatan singkat langsung di kartu tugas (dengan *expand/collapse* untuk catatan panjang) serta badge deadline otomatis (`Overdue`, `Due Today`, `Tomorrow`, atau tanggal).
- **Drag & Drop Urutan Tugas**: Geser kartu tugas (atau gunakan tombol handle `⋮⋮` dengan panah `↑`/`↓`) untuk mengatur urutan prioritas sesuai keinginan; urutan otomatis tersimpan dan tersinkronisasi antara New Tab dan Side Panel.
- **Jobdesc Link Chip + Favicon Otomatis**: Menampilkan ikon situs dan domain ringkas (`notion.so`, `github.com`, `linear.app`) yang langsung membuka tautan di tab baru secara aman.
- **Edit Modal & Undo Delete Toast**: Edit judul, catatan, deadline, link *jobdesc*, atau status via modal (`Esc` untuk menutup), serta notifikasi **Undo** selama 4 detik jika tidak sengaja menghapus tugas.
- **Filter & Pencarian Real-Time**: Filter berdasarkan `All`, `Not Started`, `In Progress`, atau `Done`, dan cari tugas berdasarkan judul, catatan, deadline, maupun domain URL.

### 4. Bookmark Groups & Quick Dock
- **Grup Bookmark Kustom**: Buat, ubah nama (*double-click* atau tombol edit), lipat/buka (*collapse/expand*), dan hapus grup bookmark (misalnya *Kerjaan*, *Belajar*, *Tools*).
- **Ikon Otomatis & Manual**: Mendukung favicon website otomatis maupun pilihan ikon manual (`GitHub`, `Notion`, `Linear`, `Slack`).
- **Bottom Pinned Quick Dock**: Akses cepat hingga 5 pintasan utama langsung di bagian bawah sidebar (tetap tersedia bahkan saat sidebar diciutkan).

### 5. Synced Chrome Side Panel
- Klik ikon **deArk** di *toolbar* Chrome untuk membuka daftar tugas di samping situs kerja mana pun.
- Setiap penambahan, pengeditan, penghapusan, atau perubahan status langsung tersinkronisasi secara *real-time* antara **New Tab** dan **Side Panel** melalui `chrome.storage.local`.

### 6. Pintasan Keyboard (*Keyboard Shortcuts*)
| Shortcut | Fungsi |
| :--- | :--- |
| `Ctrl + K` / `Cmd + K` | Fokus otomatis ke input **Command Dock** |
| `Enter` | Simpan tugas / perubahan judul / grup |
| `Escape` | Tutup modal edit atau keluar dari fokus input |

---

## Instalasi

Panduan instalasi lengkap langkah demi langkah (untuk **masyarakat umum tanpa coding/Node.js**, cara update tanpa kehilangan data, uninstall, dan troubleshooting) tersedia di:

👉 **[`INSTALATIONGUIDE.md`](INSTALATIONGUIDE.md)**

### Ringkasan Cepat (Pengguna Umum)
1. Unduh repository ini (**Code → Download ZIP**) lalu ekstrak ke folder permanen.
2. Buka **`chrome://extensions`** di Chrome/Edge/Brave, lalu aktifkan **Developer mode** (pojok kanan atas).
3. Klik **Load unpacked** → pilih `packages/chrome-theme` untuk memasang **deArk Theme**.
4. Klik **Load unpacked** → pilih `packages/workspace-extension/dist` untuk memasang **deArk Workspace**.
5. Buka Tab Baru (`Ctrl + T`) dan sematkan (**Pin**) ikon **deArk** di toolbar untuk membuka **Side Panel**.

### Build dari Source Code (Developer)
```bash
git clone https://github.com/<username>/deArk.git
cd deArk/packages/workspace-extension
npm install
npm test
npm run build
```

---

## Keamanan & Privasi

- **100% Lokal (Local-First)**: Seluruh data tugas, link *jobdesc*, dan bookmark disimpan secara lokal di `chrome.storage.local`. Tidak ada backend, akun, iklan, atau analitik pelacakan.
- **Izin Minimal (Least Privilege)**: Hanya meminta izin `["storage", "sidePanel", "favicon"]`. **Tidak ada** `host_permissions` (`<all_urls>`), `tabs`, `history`, `cookies`, maupun `scripting`.
- **Proteksi XSS & Sanitasi URL Berlapis**:
  - Mematuhi CSP Manifest V3 (tanpa `eval`, tanpa inline script, tanpa CDN script/font).
  - Hanya menerima protokol `http://` dan `https://`, serta menolak protokol berbahaya (`javascript:`, `data:`, `vbscript:`, `file:`) baik saat input, saat memuat dari storage, maupun saat render tautan.
  - Semua tautan eksternal memakai `rel="noopener noreferrer"`.
- **Favicon Ramah Privasi**: Memprioritaskan API lokal bawaan Chrome (`/_favicon/`) terlebih dahulu sebelum fallback ke layanan favicon eksternal; domain lokal (`localhost`, IP, `.local`) tidak pernah dikirim ke layanan eksternal.

---

## Struktur Proyek

```text
deArk/
├── README.md
├── INSTALATIONGUIDE.md                 # Panduan instalasi lengkap untuk pengguna umum & developer
├── LICENSE                             # MIT License
├── images/                             # Master logo PNG & screenshot preview
├── scripts/
│   └── generate-assets.mjs             # Generator PNG tema, logo, & ikon ekstensi (zero dependency)
└── packages/
    ├── chrome-theme/                   # Paket 1: Pure MV3 Chrome Theme (deArk Theme)
    │   ├── manifest.json
    │   └── images/
    └── workspace-extension/            # Paket 2: MV3 Workspace & Task Manager Extension
        ├── public/
        │   ├── manifest.json
        │   ├── icons/                  # 16, 32, 48, 128px PNG icons
        │   └── logos/                  # Web-ready 256px brand logos
        ├── dist/                       # Hasil build siap Load Unpacked di Chrome
        └── src/                        # React + TypeScript + Tailwind CSS + Vitest
```

---

## Lisensi

Proyek ini dilisensikan di bawah **[MIT License](LICENSE)** — bebas digunakan, dimodifikasi, dan dibagikan.
