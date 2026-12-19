import type { Metadata } from 'next';
import { Plus_Jakarta_Sans, JetBrains_Mono } from 'next/font/google';
import './globals.css';

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700', '800'],
  variable: '--font-plus-jakarta-sans',
  display: 'swap',
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-jetbrains-mono',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'Field Sales — Dealer Master & Call Log',
  description:
    'Field sales dealer master form, visit verification, order & payment capture, outcome tracking, and expense tour report workspace.',
  openGraph: {
    title: 'Field Sales — Dealer Master & Call Log',
    description:
      'Field sales dealer master form, visit verification, order & payment capture, outcome tracking, and expense tour report workspace.',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Field Sales — Dealer Master & Call Log',
    description:
      'Field sales dealer master form, visit verification, order & payment capture, outcome tracking, and expense tour report workspace.',
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      className={`${plusJakartaSans.variable} ${jetbrainsMono.variable}`}
    >
      <body
        suppressHydrationWarning
        className="font-sans bg-[#EEF3FA] text-[#0A2E6E] antialiased selection:bg-[#0B6EF3]/15 selection:text-[#0A2E6E]"
      >
        {children}
      </body>
    </html>
  );
}
