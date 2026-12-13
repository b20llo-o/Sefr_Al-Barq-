import { getSite } from '@/lib/api';
import Header from '@/components/Header';
import Footer from '@/components/Footer';

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const site = await getSite();
  return (
    <>
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:right-3 focus:top-3 focus:z-50 focus:rounded-lg focus:bg-surface focus:px-4 focus:py-2">
        تخطَّ إلى المحتوى
      </a>
      <Header />
      <main id="main" className="flex-1">{children}</main>
      <Footer site={site} />
    </>
  );
}
