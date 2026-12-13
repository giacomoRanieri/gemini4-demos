import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Gemini 4 Showcase — Carbon, Neon, Hydrogen & Live",
  description:
    "Interactive TypeScript & Next.js showcase comparing Gemini 4 Carbon, Neon, Hydrogen, Gemini 4 Live, and previous-generation Gemini models via the Interactions API.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="dark">
      <body className="min-h-screen antialiased selection:bg-cyan-500/30 selection:text-cyan-100">
        {children}
      </body>
    </html>
  );
}
