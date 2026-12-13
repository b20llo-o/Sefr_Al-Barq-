// تحديث الصفحات فورًا بعد أي تعديل من لوحة الإدارة
import { revalidatePath, revalidateTag } from 'next/cache';
import { API } from '@/lib/api';

export async function POST(req: Request) {
  const auth = req.headers.get('authorization') || '';
  const check = await fetch(`${API}/api/admin/overview`, { headers: { authorization: auth }, cache: 'no-store' });
  if (!check.ok) return Response.json({ error: 'غير مصرّح' }, { status: 401 });
  revalidateTag('diwan', { expire: 0 });
  revalidatePath('/', 'layout');
  return Response.json({ ok: true });
}
