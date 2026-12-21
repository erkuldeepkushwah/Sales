import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Tech Exchange — Indore Bhopal',
  description:
    'Tech Exchange (Indore Bhopal) — Past, Present and Future. Dealer master, visit verification, orders, payments, follow-ups & expense workspace.',
  icons: {
    icon: '/assets/aistudio/file_0000000040e481fa8a76020b395b1354_c9cd6642.png',
    apple: '/assets/aistudio/file_0000000040e481fa8a76020b395b1354_c9cd6642.png',
  },
  openGraph: {
    title: 'Tech Exchange — Indore Bhopal',
    description:
      'Tech Exchange (Indore Bhopal) — Past, Present and Future. Dealer master, visit verification, orders, payments, follow-ups & expense workspace.',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Tech Exchange — Indore Bhopal',
    description:
      'Tech Exchange (Indore Bhopal) — Past, Present and Future. Dealer master, visit verification, orders, payments, follow-ups & expense workspace.',
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body
        suppressHydrationWarning
        className="font-sans bg-[#EEF3FA] text-[#0A2E6E] antialiased selection:bg-[#0B6EF3]/15 selection:text-[#0A2E6E]"
      >
        {children}
      </body>
    </html>
  );
}

