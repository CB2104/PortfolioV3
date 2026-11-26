import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import "../globals.css";
import { RouteEntrance } from "../../components/layout/preloader/RouteEntrance";
import { geistMono, geistSans } from "../fonts";
import { MotionPreferenceProvider } from "../../components/ui/MotionPreferenceProvider";

export const metadata: Metadata = {
  title: "César Bastidas | Desarrollador Full Stack",
};

export const viewport: Viewport = {
  themeColor: "#000000",
};

export default function SpanishLayout({
  children,
}: Readonly<{ children: ReactNode }>) {
  const skipPreloaderForQa = process.env.PORTFOLIO_QA_SKIP_PRELOADER === "1";

  return (
    <html lang="es" className={`${geistSans.variable} ${geistMono.variable}`}>
      <body>
        <MotionPreferenceProvider>
          <RouteEntrance homePath="/es" skipPreloader={skipPreloaderForQa}>
            {children}
          </RouteEntrance>
        </MotionPreferenceProvider>
      </body>
    </html>
  );
}
