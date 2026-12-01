import type { Metadata } from 'next';
import { Playfair_Display, DM_Sans } from 'next/font/google';
import './globals.css';

const playfair = Playfair_Display({
  variable: '--font-heading',
  subsets: ['latin'],
  display: 'swap',
});

const dmSans = DM_Sans({
  variable: '--font-body',
  subsets: ['latin'],
  display: 'swap',
});

export const metadata: Metadata = {
  title: "Divya's Kitchen — Fresh Salads for Your Fitness Routine",
  description: 'Freshly prepared salads available Monday to Saturday, 6 AM – 8 AM. Pre-order or subscribe weekly for 6 fresh meals.',
  keywords: ['salad', 'healthy food', 'meal prep', 'subscription', 'fitness'],
  icons: {
    icon: '/branding/favicon.ico',
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${playfair.variable} ${dmSans.variable}`}>
      <body className="min-h-screen bg-cream text-body antialiased font-[family-name:var(--font-body)]">
        {children}
      </body>
    </html>
  );
}
