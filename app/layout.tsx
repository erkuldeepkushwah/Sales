import type { Metadata } from 'next';
import { Plus_Jakarta_Sans, JetBrains_Mono } from 'next/font/google';
import './globals.css';

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-sans',
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['400', '500'],
  variable: '--font-mono',
});

export const metadata: Metadata = {
  title: 'Dealer Master & Call Log',
  description:
    'Field sales dealer master form and call outcome tracker with searchable shop and salesman pickers.',
  openGraph: {
    title: 'Dealer Master & Call Log',
    description:
      'Field sales dealer master form and call outcome tracker with searchable shop and salesman pickers.',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Dealer Master & Call Log',
    description:
      'Field sales dealer master form and call outcome tracker with searchable shop and salesman pickers.',
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={`${plusJakarta.variable} ${jetbrainsMono.variable}`}>
      <body
        suppressHydrationWarning
        className="font-sans bg-[#F5F6F8] text-[#202124] antialiased selection:bg-[#2B73C7]/15 selection:text-[#1E5AA8]"
      >
        {children}
      </body>
    </html>
  );
}
