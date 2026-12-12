import type { Metadata, Viewport } from 'next';
import { Analytics } from '@vercel/analytics/next';
import { RouteReset } from '@/components/RouteReset';
import { HeaderBehaviour } from '@/components/HeaderBehaviour';
import { Header } from '@/components/Header';
import { Shell } from '@/components/Shell';
import { GpuWarm } from '@/components/GpuWarm';
import { Loader } from '@/components/press/Loader';
import { Footer } from '@/components/sections/Footer';
import { StringTuneRoot } from '@/components/StringTuneRoot';
import { site } from '@/lib/content';
import { fontVars } from './fonts';
import './globals.css';
import './sections.css';

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: { default: site.title, template: `%s · ${site.name}` },
  description: site.description,
  alternates: { canonical: './' },
  openGraph: { type: 'website', siteName: site.name, title: site.title, description: site.description, images: ['/og.png'] },
  twitter: { card: 'summary_large_image' },
};

export const viewport: Viewport = { themeColor: '#121113', colorScheme: 'dark light' };

// Runs before first paint. `.js` gates hidden-until-revealed styles; `.motion` gates all motion;
// `.no-loader` skips the press when it already ran this session or motion is reduced.
const flags = `(function(){var d=document.documentElement;d.classList.add('js');var rm=matchMedia('(prefers-reduced-motion: reduce)').matches;if(!rm)d.classList.add('motion');try{if(rm||location.pathname!=='/'||sessionStorage.getItem('wm-press'))d.classList.add('no-loader')}catch(e){}setTimeout(function(){if(d.classList.contains('press-js'))return;d.classList.add('press-capped');setTimeout(function(){var l=document.getElementById('loader');if(l)l.hidden=true},250)},Math.max(0,12000-performance.now()))})()`;

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html lang="en" className={fontVars} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: flags }} />
      </head>
      <body>
        <a className="skip-link" href="#main">
          Skip to content
        </a>
        <Shell />
        <GpuWarm />
        <Loader />
        <Header />
        <main id="main" tabIndex={-1}>
          {children}
        </main>
        <RouteReset />
        <HeaderBehaviour />
        <Footer />
        <StringTuneRoot />
        <Analytics />
      </body>
    </html>
  );
}
