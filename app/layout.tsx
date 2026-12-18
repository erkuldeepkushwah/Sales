import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Dealer Master & Call Log',
  description:
    'Field sales dealer master form and call outcome tracker with Google Sheets sync.',
  openGraph: {
    title: 'Dealer Master & Call Log',
    description:
      'Field sales dealer master form and call outcome tracker with Google Sheets sync.',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Dealer Master & Call Log',
    description:
      'Field sales dealer master form and call outcome tracker with Google Sheets sync.',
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
        className="font-sans bg-[#F5F6F8] text-[#202124] antialiased selection:bg-[#2B73C7]/15 selection:text-[#1E5AA8]"
      >
        {children}
      </body>
    </html>
  );
}
