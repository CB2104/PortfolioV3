import type { Metadata } from "next";
import "./globals.css";
import { geistMono, geistSans } from "./fonts";
import { NotFoundView } from "../components/errors/NotFoundView";

export const metadata: Metadata = {
  title: "404 | The Cesar Times",
  robots: { index: false, follow: false },
};

export default function GlobalNotFound() {
  return (
    <html lang="en" className={`${geistSans.variable} ${geistMono.variable}`}>
      <body>
        <NotFoundView locale="en" globalFallback />
      </body>
    </html>
  );
}
