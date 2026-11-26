"use client";

import "./globals.css";
import { geistMono, geistSans } from "./fonts";
import { ErrorView } from "../components/errors/ErrorView";

type GlobalErrorProps = {
  error: unknown;
  retry: () => void;
};

export default function GlobalError({ retry }: GlobalErrorProps) {
  return (
    <html lang="en" className={`${geistSans.variable} ${geistMono.variable}`}>
      <head>
        <title>500 | The Cesar Times</title>
      </head>
      <body>
        <ErrorView locale="en" onRetry={retry} globalFallback />
      </body>
    </html>
  );
}
