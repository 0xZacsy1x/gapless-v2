# Agent Instructions

## Design System Rules — WAJIB DIBACA SEBELUM KODING UI

**Sebelum menulis atau mengubah KODE UI APA PUN** (komponen React, JSX/TSX,
Tailwind class, CSS, styled-components, inline style), kamu WAJIB:

1. Baca `docs/design.md` sampai habis
2. Gunakan HANYA token yang terdaftar di sana (warna, spacing, radius,
   shadow, typography scale)
3. Gunakan HANYA komponen pattern yang sudah didefinisikan
4. Patuhi anti-pattern list — jangan buat gradient, glow, backdrop-blur,
   emoji, warna ungu, shadow berwarna
5. Jika butuh pattern baru yang belum ada di design.md, STOP dan tanya
   dulu sebelum coding

### Yang DILARANG tanpa izin eksplisit

- Hardcode hex color di JSX/TSX (hanya di tailwind.config.ts / globals.css)
- Tambah warna baru yang tidak ada di color tokens
- Pakai library UI selain Shadcn (no Chakra, no MUI, no Mantine, no Ant)
- Pakai icon library selain Lucide
- Pakai font family selain Plus Jakarta Sans & JetBrains Mono
- Install library animation baru (GSAP OK jika sudah terpasang, Framer
  Motion OK jika sudah terpasang — jangan install Lottie, anime.js, dll)
- Mengubah token di design.md tanpa update Decision Log di akhir file

### Workflow wajib

**Setiap kali kamu diminta buat/ubah UI:**

**Step 1 — Baca design.md:**
Baca file `docs/design.md` dari awal sampai akhir. Konfirmasi ke user
bahwa kamu sudah membacanya dengan menyebut satu principle dan satu
token yang relevan dengan task.

**Step 2 — Cek pattern yang ada:**
Cek apakah component/pattern yang dibutuhkan sudah ada di design.md
atau di `src/components/`. Pakai yang ada. Jangan reinvent.

**Step 3 — Jika pattern baru dibutuhkan:**
Jangan langsung coding. Report ke user:
"Pattern X belum ada di design.md. Usulan saya: [deskripsi]. Confirm?"
Tunggu konfirmasi sebelum lanjut.

**Step 4 — Coding dengan compliance:**
- Semua warna via token (Tailwind class yang mapping ke token,
  atau CSS var)
- Semua spacing via scale 4px
- Semua radius dari radius scale
- Icons dari Lucide only
- Text style dari typography scale

**Step 5 — Self-check sebelum submit:**
Sebelum selesai, review kode yang kamu tulis dan konfirmasi:
- [ ] Tidak ada hex color hardcoded di JSX/TSX
- [ ] Tidak ada gradient/glow/shadow berwarna
- [ ] Semua icon dari Lucide
- [ ] Semua ukuran font dari scale
- [ ] Semua spacing dari scale 4px
- [ ] Accessibility: button/link/input real, aria-label pada icon button
- [ ] prefers-reduced-motion dihormati

### Kalau kamu BREAK aturan ini

Report dengan jujur:
"Saya break aturan [X] karena [alasan]. Dampaknya: [...]. Konfirmasi apakah
boleh diteruskan atau refactor."

Jangan diam-diam melanggar. Konsistensi design system adalah kontrak.

---

## Tech stack context (quick reference)

- Next.js 15 App Router
- TypeScript strict mode
- Tailwind CSS (CSS variables based tokens)
- Shadcn UI (semua komponen primitive dari sini)
- Drizzle ORM + Neon Postgres
- Auth.js dengan Google OAuth
- pnpm

Untuk perubahan non-UI (API, DB, business logic), design.md tidak wajib
dibaca — tapi tech stack ini tetap mengikat.