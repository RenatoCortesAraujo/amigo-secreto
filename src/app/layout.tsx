import type { Metadata, Viewport } from "next";
import { DM_Sans, DM_Serif_Text } from "next/font/google";
import "./globals.css";

const dmSans = DM_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-dm-sans",
  display: "swap",
});

const dmSerifText = DM_Serif_Text({
  subsets: ["latin"],
  weight: "400",
  style: ["normal", "italic"],
  variable: "--font-dm-serif",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Amigo Secreto da Família",
  description:
    "Inclua as crianças, escolha quem pode tirar quem e envie um resultado individual para cada participante.",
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
    <html
      lang="pt-BR"
      data-scroll-behavior="smooth"
      className={`${dmSans.variable} ${dmSerifText.variable}`}
    >
      <body className="min-h-screen overflow-x-hidden bg-[#FFF8EE] font-sans text-[#1E2420] antialiased selection:bg-[#173F35]/15 selection:text-[#173F35]">
        {children}
      </body>
    </html>
  );
}
