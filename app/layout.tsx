import type { Metadata, Viewport } from 'next';
import { IBM_Plex_Sans_Arabic, Noto_Naskh_Arabic } from 'next/font/google';
import './globals.css';
import { getSite, SITE_URL } from '@/lib/api';
import Toaster from '@/components/Toaster';

const plex = IBM_Plex_Sans_Arabic({ subsets: ['arabic'], weight: ['300', '400', '500', '600', '700'], variable: '--font-plex', display: 'swap' });
const naskh = Noto_Naskh_Arabic({ subsets: ['arabic'], weight: ['400', '500', '600', '700'], variable: '--font-naskh', display: 'swap' });

export async function generateMetadata(): Promise<Metadata> {
  const s = await getSite();
  const title = `${s.site_title} — ${s.site_tagline}`;
  const description = `${s.site_tagline}، ${s.poet_name}. قصائد عمودية وتفعيلة، تُقرأ وتُشارك.`;
  return {
    metadataBase: new URL(SITE_URL),
    title: { default: title, template: `%s — ${s.site_title}` },
    description,
    applicationName: s.site_title,
    authors: [{ name: s.poet_name }],
    openGraph: { type: 'website', locale: 'ar_AR', siteName: s.site_title, title, description },
    twitter: { card: 'summary_large_image', title, description },
  };
}

export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#f6f3ed' },
    { media: '(prefers-color-scheme: dark)', color: '#14191f' },
  ],
};

// يضبط الوضع الليلي وحجم الخط قبل أول رسم للصفحة
const boot = `try{var t=localStorage.getItem('barq_theme')||(matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light');document.documentElement.dataset.theme=t;var f=localStorage.getItem('barq_size');if(f)document.documentElement.style.setProperty('--poem-scale',f)}catch(e){}`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ar" dir="rtl" className={`${plex.variable} ${naskh.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: boot }} />
      </head>
      <body className="flex min-h-screen flex-col">
        {children}
        <Toaster />
      </body>
    </html>
  );
}
