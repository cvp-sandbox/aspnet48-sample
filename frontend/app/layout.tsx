import type { Metadata } from 'next';
import { Inter } from 'next/font/google';

import './globals.css';
import { Providers } from '@/components/providers';
import { configureAmplify, validateConfig } from '@/lib/amplify';

// Configure Amplify on app initialization
configureAmplify();
validateConfig();

const inter = Inter({ subsets: ['latin'] });

export const metadata: Metadata = {
  title: 'Event Registration System',
  description: 'Register and manage events',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={inter.className}>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
