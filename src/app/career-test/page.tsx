import type { Metadata } from 'next';
import { db } from '@/db';
import { jobRoles } from '@/db/schema';
import { CareerSelectionWrapper } from '@/components/CareerSelectionWrapper';

export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

export default async function CareerTestPage() {
  const roles = await db.select().from(jobRoles);
  if (roles.length === 0) {
    return <div className="p-10 text-slate-700">Pilihan karier belum tersedia.</div>;
  }
  return <CareerSelectionWrapper roles={roles} />;
}
