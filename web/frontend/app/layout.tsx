import type { Metadata } from "next";
import "./globals.css";
import "./chess.css";

export const metadata: Metadata = {
  title: "Nomad and Echo",
  description:
    "Play chess against Nomad, an engine written from scratch in Python, or Echo, a bot built from my own games.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="wiki">{children}</body>
    </html>
  );
}
