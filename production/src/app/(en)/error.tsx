"use client";

import { ErrorView } from "../../components/errors/ErrorView";

type ErrorBoundaryProps = {
  error: unknown;
  retry: () => void;
};

export default function EnglishError({ retry }: ErrorBoundaryProps) {
  return <ErrorView locale="en" onRetry={retry} />;
}
