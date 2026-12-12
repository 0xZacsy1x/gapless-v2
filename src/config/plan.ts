/**
 * Konfigurasi Paket & Produk Gapless
 * Model Final:
 * 1. Gapless Pro — Rp29.000/bulan (Langganan)
 * 2. Dua laporan sekali bayar per hasil asesmen, terpisah dari Pro
 */

export interface PlanFeature {
  text: string;
  isUpcoming?: boolean;
}

export const PLAN_CONFIG = {
  free: {
    name: 'Free',
    displayName: 'Gapless Free',
    badge: 'FREE',
    price: 0,
    priceFormatted: '0',
    priceWithCurrency: 'Rp 0',
    period: '/Bulan',
    description: 'Esensi eksplorasi minat karier dan pembelajaran dasar.',
    includedFeatures: [
      { text: 'Asesmen minat & rekomendasi role (1x per 30 hari)' },
      { text: 'Roadmap dasar (Fase 1 & 2)' },
      { text: 'Misi soft skill dasar & refleksi mandiri (4 misi)' },
      { text: 'Rekomendasi kegiatan terdekat (3 per bulan)' },
      { text: 'Skill Passport entri dasar' },
      { text: 'Unggah bukti kegiatan (2x)' },
    ] as PlanFeature[],
    lockedFeatures: [
      { text: 'Re-assessment berkala tanpa batas' },
      { text: 'Rencana belajar mingguan lanjutan' },
      { text: 'Roadmap personal 4 fase lengkap & rencana 4 minggu' },
      { text: 'Katalog kegiatan lengkap + filter + alasan kecocokan gap' },
      { text: 'Misi soft skill bulanan terarah dengan umpan balik' },
      { text: 'Skill Passport badge terverifikasi & tautan profil publik' },
    ] as PlanFeature[],
  },
  pro: {
    name: 'Pro',
    displayName: 'Gapless Pro',
    badge: 'PRO',
    price: 29000,
    priceFormatted: '29.000',
    priceWithCurrency: 'Rp 29.000',
    period: '/Bulan',
    description: 'Akselerasi karier lengkap: asesmen unlimited, rekomendasi kegiatan personal, dan misi berkala.',
    includedFeatures: [
      { text: 'Re-assessment berkala tanpa batas (unlimited)' },
      { text: 'Rencana belajar mingguan lanjutan' },
      { text: 'Roadmap 4 fase dengan materi terarah' },
      { text: 'Roadmap semua gap + rencana belajar 4 minggu' },
      { text: 'Katalog kegiatan lengkap + filter gap/deadline/level' },
      { text: 'Penjelasan personal "kenapa kegiatan cocok untuk gap kamu"' },
      { text: 'Misi soft skill paket bulanan dengan umpan balik' },
      { text: 'Skill Passport badge terverifikasi & tautan profil publik' },
      { text: 'Unggah bukti kegiatan lebih banyak & validasi' },
    ] as PlanFeature[],
  },
};

export const PRODUCTS = {
  pro_monthly: {
    key: 'pro_monthly',
    name: 'Gapless Pro',
    price: 29000,
    priceFormatted: '29.000',
    priceWithCurrency: 'Rp 29.000/bulan',
    description: 'Langganan bulanan fitur lanjutan: re-assessment berkala, prioritas perbaikan, rekomendasi kegiatan lengkap, dan misi soft skill.',
  },
  interest_analysis: {
    key: 'interest_analysis',
    name: 'Analisis Lengkap Hasil Asesmen Minat',
    description: 'Rincian trait dan penjelasan lengkap untuk satu hasil asesmen minat.',
  },
  skill_gap_report: {
    key: 'skill_gap_report',
    name: 'Laporan Skill Gap Mendalam',
    description: 'Rincian penguasaan skill dan laporan lengkap untuk satu hasil asesmen.',
  },
};
