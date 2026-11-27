# Product Requirement Document (PRD)
## Project: deArk — Chrome Theme & Task Manager Extension

| Field | Detail |
| :--- | :--- |
| **Document Status** | Ready for Agent Execution |
| **Author Role** | Principal Frontend Engineer |
| **Target Executor** | AI Coding Agent (Cursor / Claude Code / Windsurf / Cline) |
| **Target Platform** | Google Chrome / Chromium (Manifest V3) |
| **Design Reference** | deArk Aesthetic (Frosted Sky-Glass Sidebar + Dark Obsidian Dot-Grid Canvas) |

---

## 1. Executive Summary & Objective

Proyek ini bertujuan menciptakan pengalaman *browsing* dan ruang kerja (*workspace*) di Google Chrome yang mengadopsi estetika modern bergaya **spatial frosted-glass** dan **dark obsidian canvas**, dilengkapi fitur produktivitas inti berupa **To-Do List dengan lampiran tautan Job Description (Jobdesc URL)** serta pelacakan status **`On Progress`** dan **`Done`**.

Dokumen ini berfungsi sebagai *Single Source of Truth* dan kontrak teknis bagi AI Coding Agent untuk mengeksekusi implementasi secara presisi, aman (MV3 CSP-compliant), dan siap dipasang di Chrome.

---

## 2. Architecture Decision Record (ADR-001) — WAJIB DIPATUHI AGENT

### Konteks Teknis Chrome Manifest V3
Google Chrome secara ketat memisahkan **Chrome Theme** dan **Chrome Extension**. Di dalam `manifest.json` (MV3), properti `"theme"` **tidak dapat digabungkan** dengan properti fungsional seperti `"chrome_url_overrides"`, `"side_panel"`, `"permissions"`, atau file JavaScript/HTML. Jika digabungkan, Chrome akan menolak paket saat proses *Load Unpacked*.

### Keputusan Arsitektur: Dual-Package Monorepo
Agent **WAJIB** membangun proyek ini dalam struktur **2 paket terpisah** di dalam satu repository:

1. **`packages/chrome-theme` (Pure MV3 Chrome Theme)**
   - Bertanggung jawab mengatur warna *native window frame*, *tab strip*, *toolbar*, *omnibox*, dan *bookmark bar* Chrome agar serasi dengan palet *frosted cobalt-slate* dan *dark obsidian*.
   - Hanya berisi `manifest.json` dan aset gambar statis (tanpa JS/HTML).
2. **`packages/workspace-extension` (MV3 Productivity Extension)**
   - Bertanggung jawab merender tampilan UI interaktif deArk melalui dua *entry point*:
     - **New Tab Override (`chrome_url_overrides.newtab`)**: Ruang kerja kanvas utama (*obsidian dot-grid canvas*, *frosted sidebar*, *top status island*, *To-Do List board*, dan *bottom floating command dock*).
     - **Chrome Side Panel (`side_panel`)**: Panel samping persisten bergaya *frosted glass* agar pengguna tetap bisa melihat To-Do List dan membuka link *jobdesc* saat sedang membuka situs lain (misalnya GitHub, Notion, Jira).
   - Kedua *entry point* berbagi state secara *real-time* menggunakan `chrome.storage.local`.

---

## 3. Design System & Visual Specification

Agent wajib menerjemahkan referensi visual ke dalam *design tokens* berikut tanpa mengorbankan kontras aksesibilitas (WCAG AA).

### 3.1. Color Palette (CSS Variables)

```css
:root {
  /* Outer Shell & Frosted Glass Sidebar (Ref: Sky-to-Slate Vibrancy) */
  --glass-bg-gradient: linear-gradient(
    180deg,
    rgba(24, 68, 122, 0.78) 0%,
    rgba(56, 86, 122, 0.72) 48%,
    rgba(92, 108, 130, 0.70) 100%
  );
  --glass-backdrop: blur(24px) saturate(140%);
  --glass-border: rgba(255, 255, 255, 0.14);
  --glass-pill-active: rgba(255, 255, 255, 0.18);
  --glass-pill-hover: rgba(255, 255, 255, 0.10);

  /* Main Spatial Canvas (Ref: Deep Obsidian Dot-Grid) */
  --canvas-bg: #131417;
  --canvas-dot-color: rgba(255, 255, 255, 0.06);
  --canvas-dot-spacing: 24px;
  --canvas-radius: 16px;

  /* Elevated Surfaces & Cards */
  --surface-card: #1B1D22;
  --surface-card-hover: #22252C;
  --surface-island: rgba(34, 36, 42, 0.85);
  --surface-dock: rgba(132, 144, 160, 0.36);
  --border-subtle: rgba(255, 255, 255, 0.08);
  --border-focus: rgba(96, 165, 250, 0.55);

  /* Typography */
  --text-primary: #F4F5F7;
  --text-secondary: #9CA3AF;
  --text-muted: #6B7280;

  /* Status Semantics (Core Feature) */
  --status-progress-bg: rgba(59, 130, 246, 0.16);
  --status-progress-text: #60A5FA;
  --status-progress-border: rgba(59, 130, 246, 0.35);

  --status-done-bg: rgba(34, 197, 94, 0.14);
  --status-done-text: #4ADE80;
  --status-done-border: rgba(34, 197, 94, 0.32);

  /* Danger / Delete */
  --danger-text: #F87171;
  --danger-bg: rgba(239, 68, 68, 0.14);
}
```

### 3.2. Typography & Motion
- **Font Family**: `'Inter', -apple-system, BlinkMacSystemFont, 'SF Pro Display', 'Segoe UI', sans-serif` (Gunakan *system font stack* atau *bundle* font lokal di `/assets/fonts` — **DILARANG** meload Google Fonts dari CDN eksternal agar bebas masalah offline & MV3 CSP).
- **Transitions**: Gunakan kurva halus `cubic-bezier(0.16, 1, 0.3, 1)` berdurasi `180ms–240ms` untuk *hover*, transisi status, dan *expand/collapse* sidebar.

### 3.3. Layout Blueprint (Mapping ke Referensi Visual)
1. **Left Frosted Sidebar (`240px` expanded / `64px` collapsed rail)**:
   - Latar belakang *frosted blue-slate* transparan di atas *subtle atmospheric blue backdrop*.
   - **Top Switcher**: Segmented control (`Workspace` | `Bookmarks` atau filter tampilan).
   - **Navigation / Filter List**: `All Tasks`, `On Progress`, `Done` dengan *badge* jumlah item dan indikator pil kaca aktif (*active frosted pill*).
   - **Bottom Pinned Quick Dock**: Deretan tombol ikon bundar transparan di bagian bawah sidebar untuk tautan cepat (misal: GitHub, Notion, Jira, Slack — dapat dikustomisasi).
2. **Main Rounded Dark Canvas**:
   - Kontainer utama dengan `border-radius: 16px`, *margin* tipis `8px` dari tepi jendela agar efek *frosted frame* di sekelilingnya terlihat persis seperti referensi.
   - Pola latar belakang *dot-grid*:
     ```css
     background-color: var(--canvas-bg);
     background-image: radial-gradient(var(--canvas-dot-color) 1px, transparent 1px);
     background-size: 24px 24px;
     ```
3. **Top Header Bar (di dalam Canvas)**:
   - **Kiri**: Judul Workspace (misal: `Daily Workspace`) & tanggal hari ini.
   - **Tengah (Floating Status Island)**: Pil gelap transparan (*Dynamic Island style*) menampilkan ringkasan *real-time*, contoh: `3 tasks on progress · 5 done`.
   - **Kanan**: Persentase progres pengerjaan tugas secara *real-time* (contoh: `62%`) dengan *tabular-nums*.
4. **Right Floating Counter Pill**:
   - Widget vertikal kecil di sisi kanan layar menampilkan jumlah tugas aktif (`X Tasks`), dapat diklik untuk memfokuskan filter ke `On Progress`.
5. **Bottom Floating Command Dock (`What do you want to do?`)**:
   - Pil kaca melayang di bagian tengah bawah kanvas.
   - Berfungsi sebagai **Quick-Add Task Input** sekaligus tombol untuk langsung melampirkan **Jobdesc URL** tanpa harus membuka halaman baru.

---

## 4. Functional Requirements

### 4.1. Package A: Pure Chrome Theme (`packages/chrome-theme`)
Agent harus menghasilkan `manifest.json` (MV3) dengan spesifikasi warna RGB berikut:

| Theme Key | RGB Value | Deskripsi Visual |
| :--- | :--- | :--- |
| `frame` | `[22, 54, 96]` | Biru kobalt gelap untuk *window frame* aktif |
| `frame_inactive` | `[34, 48, 68]` | Slate biru redup saat jendela tidak aktif |
| `toolbar` | `[19, 20, 23]` | Obsidian gelap menyatu dengan kanvas & tab aktif |
| `tab_text` | `[244, 245, 247]` | Teks tab aktif putih bersih |
| `tab_background_text` | `[176, 194, 218]` | Teks tab tidak aktif biru-abu lembut |
| `bookmark_text` | `[212, 218, 228]` | Teks bookmark bar kontras nyaman |
| `omnibox_background` | `[28, 31, 38]` | Latar *address bar* obsidian elevasi |
| `omnibox_text` | `[244, 245, 247]` | Teks URL omnibox |
| `ntp_background` | `[19, 20, 23]` | Fallback warna latar New Tab |
| `ntp_text` | `[244, 245, 247]` | Fallback warna teks New Tab |
| `button_background` | `[42, 68, 102]` | Aksen tombol kontrol browser |

*Opsional (Nilai Tambah)*: Sertakan skrip Node.js kecil atau aset gambar `.png` gradien halus `images/theme_frame.png` (tinggi 120px) agar *tab strip* Chrome memiliki efek gradasi biru langit ke slate seperti bagian atas referensi.

---

### 4.2. Package B: Workspace Extension (`packages/workspace-extension`)

#### Feature 1: To-Do List dengan Jobdesc Link (Core Feature)
Setiap item tugas (*Task*) harus mendukung properti dan interaksi berikut:

1. **Create Task (Tambah Tugas)**:
   - Input judul tugas (*required*, min 1 karakter, max 160 karakter).
   - Input **Jobdesc URL** (*optional* tapi *first-class citizen* di form input — misal: link Jira, Notion, Google Docs, Linear, Trello, atau Figma).
   - Default status saat dibuat: `on_progress`.
   - Dukungan tekan `Enter` pada *Bottom Floating Command Dock* untuk langsung menyimpan tugas.
   - Tersedia *toggle* tombol ikon rantai (`🔗`) di *Command Dock* untuk memunculkan/menyembunyikan input `Jobdesc URL` dengan cepat (atau otomatis mendeteksi jika ada input URL).

2. **Status Management (`On Progress` & `Done`)**:
   - Hanya menggunakan **2 status eksplisit** sesuai kebutuhan pengguna:
     - `on_progress` -> Label UI: **`On Progress`** (aksen biru lembut + *subtle dot indicator*).
     - `done` -> Label UI: **`Done`** (aksen hijau emerald + ikon centang `✓ Done` di sudut kartu, mengadopsi gaya visual referensi).
   - Pengguna dapat mengubah status dengan **1 klik** (klik tombol *status pill* atau *checkbox* di kartu tugas).
   - Saat berstatus `done`, judul tugas diberi gaya visual redup (*muted opacity*) tanpa menghilangkan keterbacaan link *jobdesc*.

3. **Jobdesc Link Navigation & Security**:
   - Jika tugas memiliki `jobdescUrl`, tampilkan tombol/chip interaktif (misal: `Open Jobdesc ↗` beserta nama domain singkat seperti `notion.so` atau `atlassian.net`).
   - Saat diklik, tautan terbuka di tab baru (`target="_blank" rel="noopener noreferrer"`).
   - **Validasi & Sanitasi URL (WAJIB)**:
     - Jika pengguna mengetik `notion.so/task-1` tanpa protokol, otomatis normalkan menjadi `https://notion.so/task-1`.
     - **Tolak secara ketat** protokol berbahaya seperti `javascript:`, `data:`, atau `vbscript:`. Hanya izinkan protokol `http:` dan `https:`. Tampilkan pesan validasi halus jika format URL tidak valid.

4. **Edit & Delete Task**:
   - Pengguna dapat mengedit `title`, `jobdescUrl`, dan `status` dari tugas yang sudah ada (via *inline edit* atau *clean glass modal*).
   - Pengguna dapat menghapus tugas dengan tombol *delete* (disarankan ada mekanisme *Undo toast* selama 4 detik agar tidak kehilangan tugas secara tidak sengaja).

5. **Filtering, Search & Progress Metrics**:
   - Filter berdasarkan status: `All`, `On Progress`, `Done`.
   - Pencarian *real-time* berdasarkan judul tugas atau domain link *jobdesc*.
   - **Perhitungan Persentase Progres**:
     - Rumus: $\text{progress} = \text{totalTasks} === 0 \;?\; 0 : \text{Math.round}\left(\frac{\text{doneTasks}}{\text{totalTasks}} \times 100\right)$
     - Ditampilkan di sudut kanan atas kanvas (contoh: `62%`) dan *Top Status Island*.

#### Feature 2: Dual-View & Real-Time State Synchronization
- **New Tab View (`newtab.html`)**: Tampilan *full spatial workspace* (Sidebar + Obsidian Canvas + Card Grid/List + Bottom Command Dock).
- **Side Panel View (`sidepanel.html`)**: Tampilan kompak satu kolom berdesain *frosted glass* agar pengguna bisa tetap melihat daftar tugas dan berpindah-pindah link *jobdesc* saat membuka halaman web lain.
- **Storage & Sync**:
  - Gunakan `chrome.storage.local` (dengan *fallback* ke `localStorage` saat mode `npm run dev` di browser biasa agar memudahkan *local development*).
  - Pasang listener `chrome.storage.onChanged` sehingga perubahan status di *Side Panel* langsung terupdate di *New Tab* tanpa *reload*.

#### Feature 3: Customizable Sidebar Quick Links
- Bagian bawah *Frosted Sidebar* menyediakan 3–5 tombol pintasan cepat (*pinned links*) seperti GitHub, Notion, Linear, Slack, atau link kustom pengguna yang tersimpan di `chrome.storage.local`.

---

## 5. Data Schema & TypeScript Interfaces

Agent wajib menggunakan kontrak tipe data berikut (strict TypeScript):

```ts
export type TaskStatus = 'on_progress' | 'done';

export interface TaskItem {
  id: string;                 // crypto.randomUUID()
  title: string;              // Judul tugas (trimmed)
  jobdescUrl?: string;        // Validated https:// or http:// URL
  status: TaskStatus;         // 'on_progress' | 'done'
  createdAt: number;          // Unix timestamp (ms)
  updatedAt: number;          // Unix timestamp (ms)
}

export interface QuickLink {
  id: string;
  label: string;
  url: string;
  iconKey?: 'github' | 'notion' | 'slack' | 'linear' | 'globe';
}

export interface WorkspacePreferences {
  workspaceTitle: string;     // Default: "My Workspace"
  sidebarCollapsed: boolean;  // Default: false
  activeFilter: 'all' | TaskStatus;
}

export interface StorageSchema {
  tasks: TaskItem[];
  quickLinks: QuickLink[];
  preferences: WorkspacePreferences;
}
```

---

## 6. Technical Stack & Repository Structure

### 6.1. Recommended Tech Stack
- **Build Tool**: Vite 5+ (dikonfigurasi *multi-page entry* untuk `newtab.html`, `sidepanel.html`, dan `background.ts`).
- **UI Framework**: React 18+ dengan TypeScript (`strict: true`).
- **Styling**: Tailwind CSS v3/v4 + custom CSS tokens (`tokens.css`) untuk *frosted glass* dan *dot-grid*.
- **Icons**: `lucide-react` (ringan, SVG lokal ter-bundle, sesuai estetika *thin-stroke* referensi).
- **Testing**: Vitest (untuk *unit test* URL sanitizer, progress calculator, dan storage adapter).

### 6.2. Folder Structure
```text
deark-chrome-suite/
├── README.md                           # Panduan instalasi & Load Unpacked di Chrome
├── packages/
│   ├── chrome-theme/                   # Paket 1: Pure Chrome Theme (MV3)
│   │   ├── manifest.json
│   │   └── images/
│   │       └── theme_frame.png         # Opsional: subtle sky-to-slate gradient header
│   │
│   └── workspace-extension/            # Paket 2: Interactive Workspace & To-Do Extension (MV3)
│       ├── package.json
│       ├── tsconfig.json
│       ├── vite.config.ts
│       ├── public/
│       │   ├── manifest.json           # MV3 manifest (newtab + side_panel + storage)
│       │   └── icons/                  # 16, 32, 48, 128px PNG icons
│       ├── newtab.html
│       ├── sidepanel.html
│       └── src/
│           ├── background.ts           # Register sidePanel.setPanelBehavior
│           ├── styles/
│           │   ├── tokens.css          # Design system variables
│           │   └── global.css          # Dot-grid & glassmorphism utilities
│           ├── types/
│           │   └── workspace.ts        # Interfaces di Section 5
│           ├── lib/
│           │   ├── storage.ts          # chrome.storage.local + localStorage dev fallback
│           │   ├── urlUtils.ts         # Strict URL validator, normalizer & domain extractor
│           │   └── metrics.ts          # Progress percentage & summary helper
│           ├── hooks/
│           │   └── useWorkspaceStore.ts# Reactive state hook synced across views
│           ├── components/
│           │   ├── FrostedSidebar.tsx
│           │   ├── TopStatusIsland.tsx
│           │   ├── TaskCard.tsx
│           │   ├── TaskModal.tsx       # Edit task & jobdesc URL
│           │   ├── CommandDock.tsx     # Bottom floating quick-add bar
│           │   └── FloatingCounter.tsx # Right-side "X Tasks" pill
│           ├── pages/
│           │   ├── NewTabApp.tsx
│           │   └── SidePanelApp.tsx
│           ├── main-newtab.tsx
│           └── main-sidepanel.tsx
```

---

## 7. Non-Functional Requirements & Security Guardrails

1. **Manifest V3 CSP Compliance (STRICT)**:
   - **DILARANG** menggunakan `eval()`, `new Function()`, atau *inline `<script>`* di dalam file HTML.
   - **DILARANG** memuat *script*, *stylesheet*, atau *font* dari URL eksternal (CDN). Semua aset wajib di-bundle lokal saat `npm run build`.
2. **Minimal Permissions Principle**:
   - `packages/workspace-extension/public/manifest.json` hanya boleh meminta izin minimal:
     ```json
     "permissions": ["storage", "sidePanel"]
     ```
   - Tidak perlu `tabs`, `history`, atau `host_permissions` (`<all_urls>`) agar ekstensi tetap ringan dan aman secara privasi.
3. **Keyboard Accessibility & Power-User UX**:
   - `Cmd/Ctrl + K`: Fokus otomatis ke input **Bottom Command Dock** (`What do you want to do?`).
   - `Escape`: Menutup modal edit atau membersihkan fokus input.
   - Semua tombol interaktif wajib memiliki `aria-label` dan *focus ring* yang jelas.
4. **Performance Budget**:
   - *First Contentful Paint (FCP)* pada *New Tab* `< 150ms`.
   - Tidak ada *layout shift* (CLS = 0) saat data dimuat dari `chrome.storage.local`.

---

## 8. Agent Execution Plan & Acceptance Criteria

Agent wajib mengeksekusi proyek secara bertahap dan memverifikasi setiap fase sebelum melanjutkan:

### Phase 1 — Scaffolding & Pure Chrome Theme
- [ ] Buat struktur folder monorepo sesuai Section 6.2.
- [ ] Buat `packages/chrome-theme/manifest.json` dengan skema RGB pada Section 4.1.
- [ ] Pastikan JSON valid dan siap di-*Load Unpacked* secara mandiri.

### Phase 2 — Extension Core, Storage & Security Utils
- [ ] Setup proyek Vite + React + TypeScript + Tailwind di `packages/workspace-extension`.
- [ ] Implementasikan `storage.ts` dengan abstraksi `chrome.storage.local` + *fallback* `localStorage` + listener sinkronisasi `onChanged`.
- [ ] Implementasikan `urlUtils.ts` dengan validasi protokol ketat (`http:` / `https:`) dan ekstraktor hostname bersih.
- [ ] Tulis *unit test* untuk `urlUtils.ts` dan `metrics.ts` (semua test wajib *pass*).

### Phase 3 — deArk UI & To-Do Feature
- [ ] Terapkan `tokens.css` (frosted sky-to-slate sidebar, rounded obsidian dot-grid canvas, floating top island, right counter pill, bottom command dock).
- [ ] Implementasikan CRUD penuh untuk To-Do List dengan field `title`, `jobdescUrl`, dan toggle status `On Progress` <-> `Done`.
- [ ] Pastikan klik *Jobdesc Link* membuka URL di tab baru secara aman.
- [ ] Pastikan persentase progres (misal `62%`) dan *Top Status Island* ter-update instan setiap status berubah.

### Phase 4 — Side Panel Integration & Build Verification
- [ ] Implementasikan `SidePanelApp.tsx` yang terhubung ke *store* yang sama dengan `NewTabApp.tsx`.
- [ ] Konfigurasikan `background.ts` agar klik ikon ekstensi di *toolbar* Chrome langsung membuka Side Panel (`chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: true })`).
- [ ] Jalankan `npm run build` tanpa *error* TypeScript maupun *warning* bundle.
- [ ] Lengkapi `README.md` dengan instruksi langkah demi langkah cara *Load Unpacked* untuk **kedua paket** (`packages/chrome-theme` dan `packages/workspace-extension/dist`) di `chrome://extensions`.

---

## 9. Definition of Done (DoD)
Proyek dianggap selesai apabila:
1. `packages/chrome-theme` berhasil terpasang di Chrome dan mewarnai *frame/toolbar* tanpa error.
2. `packages/workspace-extension/dist` berhasil terpasang di Chrome, menggantikan halaman *New Tab* dengan tampilan estetika deArk, dan membuka *Side Panel* saat ikon ekstensi diklik.
3. Pengguna dapat menambahkan tugas baru beserta link *jobdesc*, mengklik link tersebut untuk langsung menuju halaman *jobdesc*, serta mengubah status antara **`On Progress`** dan **`Done`** dengan sinkronisasi *real-time* antara *New Tab* dan *Side Panel*.