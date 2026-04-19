import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "CESR Buddy",
  description: "Organise and audit your GMC Portfolio Pathway evidence.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
