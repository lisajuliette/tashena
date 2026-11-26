import type { Metadata, Viewport } from 'next';
import { Cormorant_Garamond, Jost } from 'next/font/google';
import { company } from '@/lib/company';
import { THEME_INIT_SCRIPT } from '@/lib/theme';
import '@/styles/tashena.css';

const cormorant = Cormorant_Garamond({
  weight: '600',
  subsets: ['latin'],
  variable: '--font-cormorant',
  display: 'swap',
});

const jost = Jost({
  weight: ['400', '500'],
  subsets: ['latin'],
  variable: '--font-jost',
  display: 'swap',
});

export const metadata: Metadata = {
  metadataBase: new URL('https://tashena.dev'),
  title: 'Tashena · Animation and creative engineering',
  description:
    'Tashena is an animation and creative engineering studio in the Netherlands.',
  robots: { index: true, follow: true },
  openGraph: {
    title: 'Tashena · Animation and creative engineering',
    description:
      'Tashena is an animation and creative engineering studio in the Netherlands.',
    url: 'https://tashena.dev',
    siteName: 'Tashena',
    locale: 'en_NL',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Tashena · Animation and creative engineering',
    description:
      'Tashena is an animation and creative engineering studio in the Netherlands.',
  },
};

export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#ece8fa' },
    { media: '(prefers-color-scheme: dark)', color: '#050608' },
  ],
};

const jsonLd = {
  '@context': 'https://schema.org',
  '@type': 'Organization',
  name: company.legalName,
  url: company.url,
  email: company.email,
};

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html
      lang="en"
      className={`${cormorant.variable} ${jost.variable}`}
      suppressHydrationWarning
    >
      <head>
        <link
          rel="preload"
          href="/fonts/Depolia-Regular.woff2"
          as="font"
          type="font/woff2"
          crossOrigin="anonymous"
        />
        <script
          dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
      </head>
      <body>{children}</body>
    </html>
  );
}
