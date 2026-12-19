import type { Metadata } from 'next';
import './globals.css';
import { AppShell } from '@/components/AppShell';

export const metadata: Metadata = {
  title: 'JustFixMyFile — Free PDF, File Converter & Indian Exam Tools',
  description: '100% client-side, zero upload, zero watermark PDF editor, 63-format media converter & Indian Govt Exam document resizer.',
  manifest: '/manifest.json',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="font-sans antialiased">
        <AppShell>{children}</AppShell>
      </body>
    </html>
  );
}
