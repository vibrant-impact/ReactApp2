
import './globals.css';
import type { Metadata } from 'next';
import { Fredoka, JetBrains_Mono, Nunito } from 'next/font/google';
import { ExplorerProvider } from '../context/ExplorerContext';

const fredokaFont = Fredoka({
  subsets: ['latin'],
  weight: ['500', '600', '700'],
  variable: '--font-fredoka',
});

const nunitoFont = Nunito({
  subsets: ['latin'],
  weight: ['500', '600', '700', '800'],
  variable: '--font-nunito',
});

const jetbrainsMonoFont = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-jetbrains-mono',
});

// Metadata for the entire application
export const metadata: Metadata = {
  title: 'TrackTales — Kids Wildlife Explorer, Buddy Club & Storybook',
  description:
    'Pick real wild animals by place, adopt and name your animal buddy, ping them for adventures, and read kid-friendly AI storybooks with fun nature facts.',
};

// RootLayout component wraps the entire application, providing global styles, fonts, and context providers.
export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${fredokaFont.variable} ${nunitoFont.variable} ${jetbrainsMonoFont.variable}`}
    >
      <body className="bg-[#F6FAFF] text-[#0F172A] antialiased selection:bg-[#FDE68A] selection:text-[#0F172A]">
        <ExplorerProvider>{children}</ExplorerProvider>
      </body>
    </html>
  );
}