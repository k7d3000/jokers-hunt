import { redirect } from 'next/navigation';
import { adminAuth } from '@/lib/server';
import AdminPlayerPreview from '@/components/AdminPlayerPreview';

export const dynamic = 'force-dynamic';

export default async function PreviewPage() {
 let allowed = false;
 try {
  await adminAuth();
  allowed = true;
 } catch {}
 if (!allowed) redirect('/admin');
 return <AdminPlayerPreview />;
}
