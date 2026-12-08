import { redirect } from 'next/navigation';
import { adminAuth } from '@/lib/server';
import AdminPromoDisplay from '@/components/AdminPromoDisplay';

export const dynamic = 'force-dynamic';

export default async function AdminDisplayPage() {
 let allowed = false;
 try {
  await adminAuth();
  allowed = true;
 } catch {}
 if (!allowed) redirect('/admin');
 return <AdminPromoDisplay />;
}
