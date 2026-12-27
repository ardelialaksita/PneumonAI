import type { Metadata } from "next";
import { Syne, Sora } from "next/font/google";
import "./globals.css";

const syne = Syne({
  subsets: ["latin"],
  weight: ["600", "700", "800"],
  variable: "--font-syne",
  display: "swap",
});

const sora = Sora({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-sora",
  display: "swap",
});

export const metadata: Metadata = {
  title: "PneumonAI - AI-Assisted Pneumonia Screening",
  description: "Hybrid CNN-Mamba for Chest X-ray Analysis",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id" className={`${syne.variable} ${sora.variable}`}>
      <body className="min-h-screen bg-[#0A0C0E] text-[#EDE7DC] antialiased selection:bg-[#E8913C] selection:text-[#0A0C0E]">
        {children}
      </body>
    </html>
  );
}
