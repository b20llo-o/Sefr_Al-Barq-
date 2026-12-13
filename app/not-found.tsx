import Link from 'next/link';
import { LogoMark } from '@/components/Logo';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import { getSite } from '@/lib/api';

export default async function NotFound() {
  const site = await getSite();
  return (
    <>
    <Header />
    <main className="flex-1">
    <div className="mx-auto max-w-lg px-5 py-24 text-center">
      <LogoMark size={72} className="mx-auto text-ink opacity-80" />
      <h1 className="mt-6 text-3xl font-bold">لم نجد ما تبحث عنه</h1>
      <p className="mt-3 text-muted">ربما نُقلت القصيدة أو تغيّر رابطها.</p>
      <Link href="/diwan" className="mt-8 inline-flex rounded-full bg-ink px-6 py-3 font-medium text-bg">العودة إلى الديوان</Link>
    </div>
    </main>
    <Footer site={site} />
    </>
  );
}
