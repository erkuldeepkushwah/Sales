import type { Metadata } from 'next';
import './globals.css';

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

