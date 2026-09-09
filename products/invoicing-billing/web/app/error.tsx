"use client";

import { ErrorState } from "@/components/states/error-state";

export default function ErrorBoundary({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return <ErrorState retry={reset} title="This page could not be loaded" />;
}
