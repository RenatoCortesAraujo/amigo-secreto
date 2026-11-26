import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Amigo Secreto da Família",
  description:
    "Organize o amigo secreto da família com regras de bloqueio, dependentes na mesma caixa de e-mail e revelação individual.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="pt-BR">
      <body className="min-h-screen bg-[#faf7f2] text-[#1f2421] antialiased selection:bg-[#1b4d3e]/15 selection:text-[#13382d]">
        {children}
      </body>
    </html>
  );
}
