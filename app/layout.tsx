import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "AI Friendly Site Audit",
  description: "Audit how readable and citable your website is for AI systems."
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
