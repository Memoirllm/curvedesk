import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';

const inter = Inter({
  variable: '--font-inter',
  subsets: ['latin'],
  weight: ['400', '500', '600'],
});

export const metadata: Metadata = {
  title: 'CurveDesk — US Treasury Yield Curve',
  description:
    'End-of-day US Treasury par yield curve rates. Clean chart, no setup, no login.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${inter.variable} h-full antialiased`}>
      <body
        style={{
          margin: 0,
          padding: 0,
          backgroundColor: '#0F1117',
          minHeight: '100vh',
        }}
      >
        {children}
      </body>
    </html>
  );
}
