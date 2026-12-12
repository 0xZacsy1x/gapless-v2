# Gapless Design System

> Single source of truth untuk seluruh keputusan visual di gapless.id.
> Jangan hardcode warna, ukuran, atau radius di luar token di dokumen ini.
> Jika pola yang kamu butuhkan tidak ada di sini, buka diskusi dulu — jangan
> improvisasi.

---

## 1. Design Principles

Empat prinsip yang mengikat tiap keputusan visual:

1. **Tenang, bukan sepi.** Ruang negatif luas, tipografi besar, keputusan
   warna hemat. Biru adalah aksen, bukan tema.
2. **Data dulu, dekorasi nol.** Setiap elemen harus membawa informasi atau
   affordance. Tidak ada gradient wash, glow, backdrop-blur, atau emoji
   dekoratif.
3. **Jujur soal hierarki.** Satu heading dominan per halaman. Label
   mengecil, nilai membesar. Jangan samakan skala label dan value.
4. **Mono untuk teknis, sans untuk manusia.** Mono dipakai untuk label
   teknis (URL, SKU, kode fase, %, status), sans untuk prose dan judul.

### Anti-patterns yang DILARANG

- Gradient background atau gradient text
- Glow / colored shadow / neon effect
- Backdrop-blur / glassmorphism
- Emoji di UI (kecuali dalam konten user-generated)
- Warna ungu/violet
- Shadow berwarna apapun
- Icon dengan rounded corner berat (gunakan stroke icon, bukan filled)
- Lottie animation di hero
- 3D ilustrasi
- Background pattern berulang

---

## 2. Color Tokens

Semua warna harus diambil dari token ini. Jangan tulis hex di JSX/TSX
kecuali di `tailwind.config.ts` atau `globals.css`.

### Brand

| Token | Value | Pakai untuk |
|---|---|---|
| `brand.primary` | `#2A64F6` | CTA utama, chip aktif, progress bar, link aktif |
| `brand.primary-deep` | `#1D4ED8` | Teks di atas tint biru, hover state tombol primary |
| `brand.primary-tint` | `#EDF2FE` | Background chip aktif ringan, kotak ikon biru |
| `brand.primary-tint-border` | `#DBE5FD` | Border untuk tint biru |
| `brand.cyan` | `#62D3FA` | Aksen pendamping (hemat; hanya di logo & 1-2 titik ilustrasi) |

### Surface

| Token | Value | Pakai untuk |
|---|---|---|
| `surface.page` | `#FFFFFF` | Latar halaman utama |
| `surface.page-alt` | `#F8FAFB` | Section band sekunder, footer |
| `surface.panel` | `#FFFFFF` | Card, panel, modal |
| `surface.muted` | `#F7F9FC` | Blok sekunder di dalam card, timeline bar |
| `surface.chrome` | `#F0F3F8` | Browser mockup chrome, header internal |
| `surface.dark` | `#0F172A` | Card Pro (dark variant), pricing feature |

### Border

| Token | Value | Pakai untuk |
|---|---|---|
| `border.default` | `#DCE3EC` | Border utama card, button, input |
| `border.hair` | `#E6EBF2` | Separator, garis rambut di dalam card |
| `border.strong` | `#CBD5E1` | Focus ring sekunder, divider yang perlu terlihat |

### Text

| Token | Value | Pakai untuk |
|---|---|---|
| `text.ink` | `#0F172A` | Heading, judul dominan |
| `text.ink-strong` | `#334155` | Subjudul, label tombol |
| `text.body` | `#475569` | Body text, paragraf |
| `text.muted` | `#64748B` | Label uppercase, teks mono sekunder, meta |
| `text.on-dark` | `#FFFFFF` | Teks di atas surface.dark atau brand.primary |
| `text.on-dark-muted` | `#94A3B8` | Teks sekunder di atas surface.dark |

### Status

| Token | Value | Pakai untuk |
|---|---|---|
| `status.success` | `#10B981` | Titik timeline selesai, checkmark, "Sistem Terkalibrasi" |
| `status.success-ink` | `#046C4E` | Teks di atas tint success |
| `status.success-tint` | `#DCF3E9` | Chip "Selesai", badge success |
| `status.success-tint-border` | `#C8E9DA` | Border tint success |
| `status.warning` | `#B45309` | Chip "Eksplorasi / belum tahu minat" |
| `status.warning-tint` | `#FDF1E0` | Background chip warning |
| `status.locked` | `#94A3B8` | Titik timeline terkunci, ikon gembok |
| `status.destructive` | `#DC2626` | Tombol keluar, error state |

---

## 3. Typography

### Families

```
sans: "Plus Jakarta Sans", system-ui, sans-serif
mono: "JetBrains Mono", "Geist Mono", monospace
display: (optional) heading hero besar — gunakan sans dengan weight 800
         dan letter-spacing -0.025em
```

### Scale

| Token | Size | Line-height | Weight | Letter-spacing | Pakai untuk |
|---|---|---|---|---|---|
| `display-xl` | 72px | 1.0 | 800 | -0.03em | Hero landing ("Temukan Jalur Karir Sejatimu") |
| `display-lg` | 56px | 1.05 | 800 | -0.028em | Section title besar |
| `display-md` | 40px | 1.08 | 800 | -0.025em | Harga besar ("Rp 29.000"), heading kedua |
| `heading-xl` | 32px | 1.15 | 800 | -0.022em | "Ekosistem Karir Terpadu", judul card archetype |
| `heading-lg` | 24px | 1.2 | 800 | -0.02em | Judul card utama |
| `heading-md` | 20px | 1.3 | 700 | -0.018em | Judul fase, judul card sekunder |
| `heading-sm` | 17px | 1.35 | 700 | -0.015em | Judul kecil, nama item |
| `body-lg` | 18px | 1.55 | 400 | 0 | Body hero, paragraf utama landing |
| `body-md` | 15px | 1.55 | 400 | 0 | Body standar |
| `body-sm` | 14px | 1.5 | 400 | 0 | Body sekunder, deskripsi card |
| `label` | 12px | 1.4 | 500 | 0.05em uppercase | Mono label ("JALUR FOKUS:", "SKILL:", "CARA KERJA & METODOLOGI") |
| `label-sm` | 11px | 1.4 | 700 | 0.09em uppercase | Section eyebrow ("FITUR UTAMA · ARSITEKTUR EKOSISTEM") |
| `mono-sm` | 12px | 1.4 | 500 | 0 | URL, FASE 01, Skor, durasi, persentase |

### Aturan tipografi

- **Satu display per halaman.** Jangan pakai display-xl di dua tempat yang sama.
- **Label pakai mono + uppercase + letter-spacing.** Jangan uppercase di sans.
- **Angka besar wajib tabular-nums.** "Rp 29.000", skor, persentase — pakai
  `font-variant-numeric: tabular-nums`.
- **Hierarki tiga tingkat per card.** Chip/eyebrow (mono 11-12px) → judul
  (17-24px) → body (13-15px). Jangan samakan skala label dan value.

---

## 4. Spacing

Scale berbasis 4px. Jangan tulis nilai di luar scale ini.

| Token | Value |
|---|---|
| `space-0` | 0 |
| `space-1` | 4px |
| `space-2` | 8px |
| `space-3` | 12px |
| `space-4` | 16px |
| `space-5` | 20px |
| `space-6` | 24px |
| `space-8` | 32px |
| `space-10` | 40px |
| `space-12` | 48px |
| `space-16` | 64px |
| `space-20` | 80px |
| `space-24` | 96px |
| `space-32` | 128px |

### Padding standar

- **Card padding**: 24-28px (desktop), 20px (mobile)
- **Section vertical padding**: 96-128px (desktop), 64px (mobile)
- **Section horizontal gutter**: 16px (mobile), auto center dengan max-width 1200px (desktop)
- **Button padding**: 14px vertical, 20-24px horizontal
- **Chip padding**: 6-8px vertical, 12-14px horizontal

---

## 5. Radius

| Token | Value | Pakai untuk |
|---|---|---|
| `radius-xs` | 6px | Badge mono, small chip |
| `radius-sm` | 8px | Input, URL pill |
| `radius-md` | 11px | Role chip, tab button |
| `radius-lg` | 14px | Card fase, button besar |
| `radius-xl` | 16px | Panel utama, mockup browser |
| `radius-2xl` | 20px | Card hero (opsional), dialog |
| `radius-full` | 9999px | Avatar, status dot, round pill |

Jangan pakai radius berat di icon atau logo container. Logo Gapless pakai
container `radius-md` atau tanpa container.

---

## 6. Shadow

Shadow digunakan hemat. Dua resep saja:

```css
/* Shadow kartu ringan — default */
box-shadow:
  0 1px 2px rgba(15, 23, 42, 0.04),
  0 8px 24px rgba(15, 23, 42, 0.05);

/* Shadow kartu elevated — untuk modal, popover, mockup browser */
box-shadow:
  0 1px 2px rgba(15, 23, 42, 0.04),
  0 12px 32px rgba(15, 23, 42, 0.06);
```

**Dilarang:**
- Shadow berwarna (biru, ungu, dll)
- Inner shadow
- Multi-layered shadow lebih dari 2 layer

---

## 7. Core Components

### Button

**Primary** — CTA utama ("Belum Tahu Minatku", "Mulai Latihan Situasional")
```
background: brand.primary
color: text.on-dark
padding: 14px 24px
radius: radius-lg
font: heading-sm (700)
hover: background → brand.primary-deep
disabled: opacity 0.5
```

**Secondary** — pilihan sejajar primary ("Sudah Tahu Minatku")
```
background: surface.page
color: text.ink
border: 1px solid border.default
padding: 14px 24px
radius: radius-lg
font: heading-sm (700)
hover: background → surface.muted
```

**Ghost** — tombol tersier, link-like action
```
background: transparent
color: brand.primary
padding: 12px 16px
font: body-md (600)
hover: background → brand.primary-tint
```

**Destructive** — "Keluar", hapus
```
background: surface.page
color: status.destructive
border: 1px solid status.destructive (opacity 0.3)
padding: 10px 18px
radius: radius-lg
font: body-md (600)
```

### Chip

**Role chip aktif** (contoh: "Data Analyst 62%")
```
background: brand.primary
color: text.on-dark
padding: 11px 17px
radius: radius-md
font: heading-sm (700) + mono-sm untuk angka
```

**Role chip non-aktif**
```
background: surface.page
color: text.ink
border: 1px solid border.default
padding: 11px 17px
radius: radius-md
font: heading-sm (700) + mono-sm untuk angka
```

**Status badge** (contoh: "Selesai", "Aktif", "Tersedia", "Terkunci")
```
background: status.success-tint | brand.primary | surface.muted | transparent
color: status.success-ink | text.on-dark | text.body | text.muted
padding: 4px 11px
radius: radius-xs
font: body-sm (700)
```

### Card

**Default card**
```
background: surface.panel
border: 1px solid border.default
radius: radius-xl
padding: 24-28px
shadow: card-light
```

**Active card** (fase aktif, item dipilih)
```
background: surface.panel
border: 2px solid brand.primary
radius: radius-xl
padding: 24-28px
```

**Success card** (fase selesai)
```
background: #F7FCFA
border: 1px solid status.success-tint-border
radius: radius-xl
padding: 24-28px
```

**Dark card** (Pro tier pricing)
```
background: surface.dark
color: text.on-dark
border: 0
radius: radius-xl
padding: 32-40px
```

### Input (text, password)

```
background: surface.panel
border: 1px solid border.default
radius: radius-sm
padding: 12px 16px
font: body-md
focus: border → brand.primary, outline offset 2px brand.primary-tint
```

### Progress bar

```
Track: height 8px, radius-full, background: #E2E8F0
Fill: height 8px, radius-full, background: brand.primary
Label: mono-sm uppercase, text.muted, letter-spacing 0.05em
```

### Timeline (phase indicator)

Satu baris 4 titik. Garis penghubung:
- Selesai → selesai: 2px solid status.success
- Selesai → aktif: 2px solid status.success
- Aktif → tersedia: 2px solid border.default
- Tersedia → terkunci: 2px solid border.default

Titik:
- Selesai: 30px, brand solid status.success, checkmark putih
- Aktif: 30px, brand.primary dengan ring 4px brand.primary-tint
- Tersedia: 30px, surface.page, border 2px border.strong, dot kecil di tengah
- Terkunci: 30px, surface.page, border 2px border.strong, ikon lock

### Browser mockup chrome

Pattern yang dipakai di landing page demo:
```
Container: radius-xl, border 1px border.default, overflow hidden, shadow elevated
Chrome bar: height 52px, background surface.chrome, border-bottom border.hair
  Traffic light: 11px circle merah/kuning/hijau (jangan diubah warnanya)
  URL pill: background surface.panel, border border.hair, radius-sm,
           padding 6px 18px, mono-sm
  Status pill kanan: background success-tint, border success-tint-border,
                    radius-full, padding 5px 12px, mono-sm
```

---

## 8. Layout Patterns

### Max-width

- Content max-width: 1200px (sometimes 1280px untuk hero expansion)
- Prose max-width: 720px
- Form max-width: 480px
- Centered dengan `mx-auto`, gutter minimal 16px di mobile

### Grid

- Default: `grid-cols-1` di mobile
- Breakpoint: `md:grid-cols-2` (768px), `lg:grid-cols-3` (1024px), `xl:grid-cols-4` (1280px)
- Grid gap: 20-24px

### Section header pattern

```
Eyebrow (label-sm uppercase mono, muted) · optional separator · sub-eyebrow
Heading (heading-xl atau display-lg)
Body description (body-lg, max-width 640px)
```

Contoh: `FITUR UTAMA · ARSITEKTUR EKOSISTEM` lalu `Ekosistem Karir Terpadu`.

### Empty state

```
Icon atau ilustrasi stroke besar, muted (status.locked)
Heading-md
Body-sm text.muted
CTA button (ghost atau primary)
```

---

## 9. Icons

**Pakai [Lucide icons](https://lucide.dev) saja.**

- Stroke 2px (default), stroke-linecap round, stroke-linejoin round
- Size: 14px (inline label), 16px (chip), 20px (button), 24px (card header), 48px (hero feature)
- Warna mengikuti teks pembungkusnya (`currentColor`)

**Dilarang:**
- Filled icon (kecuali status dot)
- Emoji sebagai icon
- Icon dari multiple library (konsistensi family penting)

---

## 10. Motion

Animasi harus terasa halus, tidak berat.

```
Default transition: 180ms ease
Entrance: 320ms ease-out
Exit: 200ms ease-in
Hover: 150ms ease
```

**Dilarang:**
- Animasi lebih dari 400ms untuk UI feedback
- Bouncing / elastic easing (kecuali di preloader hero)
- Infinite loop animation di konten utama (hanya progress indicator)
- Parallax scroll

Hormati `prefers-reduced-motion` — skip semua non-essential animation jika aktif.

---

## 11. Accessibility

### Kontras minimum

- Text normal: 4.5:1 (WCAG AA)
- Text besar (24px+): 3:1
- Interactive non-text: 3:1

### Interactive affordance

- Button, link, input WAJIB real `<button>`, `<a href>`, `<input>` — jangan
  `role="button"` di `<div>`
- Icon-only button WAJIB `aria-label`
- SVG dekoratif: `aria-hidden="true"`
- SVG informatif: `role="img"` + `aria-label`
- Focus ring: `outline: 2px solid brand.primary; outline-offset: 2px`

### Touch target

- Minimum 44px × 44px untuk semua tap target di mobile

### Color-blind friendly

- Jangan bedakan status hanya dengan warna. Selalu dampingi dengan ikon atau
  label.
- Prefer pasangan biru/orange dibanding merah/hijau untuk membedakan dua state.

---

## 12. Content Voice

- **Bahasa Indonesia** konsisten (termasuk UI label)
- **Tone**: profesional tapi tidak kaku, hemat kata
- **Jangan**: "Yuk!", "Ayo klik", "Keren banget", emoji di body text
- **Term**: pakai istilah teknis Inggris ketika sudah umum (SQL, Machine
  Learning, Dashboard) — jangan paksa translasi
- **Konsistensi label**: "Mulai Asesmen" bukan "Mulai Tes", "Hasil Saya"
  bukan "Riwayat Saya"

---

## 13. Decision Log

Perubahan besar di design system dicatat di sini (tanggal + ringkasan).

- `2026-12-12` — design.md awal diturunkan dari screenshot Gapless v1.