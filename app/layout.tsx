import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: {
    default: 'NEXOSDATA',
    template: '%s | NEXOSDATA',
  },
  description: 'Plataforma de inteligencia de datos de personas | NEXOSDATA',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="es">
      <body>{children}</body>
    </html>
  );
}
