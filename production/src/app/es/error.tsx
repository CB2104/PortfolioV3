"use client";

import { ErrorView } from "../../components/errors/ErrorView";

type ErrorBoundaryProps = {
  error: unknown;
  retry: () => void;
};

export default function SpanishError({ retry }: ErrorBoundaryProps) {
  return <ErrorView locale="es" onRetry={retry} />;
}
