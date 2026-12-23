import type { Metadata, Viewport } from 'next';
import { Plus_Jakarta_Sans } from 'next/font/google';
import '../styles/globals.css';
import { ConfirmProvider } from '@/components/ui/confirm';

// One family for the whole product: headings and text differ by weight and size, not by typeface.
const sans = Plus_Jakarta_Sans({ subsets: ['latin'], variable: '--font-sans', display: 'swap' });

export const metadata: Metadata = {
  // The address links are resolved against when someone shares the site. Set NEXT_PUBLIC_SITE_URL in production.
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000'),
  title: {
    default: 'PersonnelQ: Understand yourself. Understand others. Grow together.',
    template: '%s · PersonnelQ',
  },
  description:
    'PersonnelQ is a personality discovery platform that helps individuals explore their natural tendencies and gives people a shared language for understanding differences in how they think, communicate, relate and work.',
  openGraph: {
    type: 'website',
    siteName: 'PersonnelQ',
    title: 'PersonnelQ: Understand yourself. Understand others. Grow together.',
    description: 'A personality discovery platform that gives people a shared language for how they think, communicate, relate and work.',
    images: [{ url: '/og.png', width: 1200, height: 630, alt: 'PersonnelQ: understand your personality, share it your way' }],
  },
  twitter: { card: 'summary_large_image', images: ['/og.png'] },
};

export const viewport: Viewport = {
  themeColor: '#f3f0e8',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={sans.variable} suppressHydrationWarning>
      <body suppressHydrationWarning>
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-white focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:shadow-lift"
        >
          Skip to content
        </a>
        <ConfirmProvider>
          <div className="flex min-h-[100dvh] flex-col">{children}</div>
        </ConfirmProvider>
      </body>
    </html>
  );
}
