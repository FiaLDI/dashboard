"use client";

import { ErrorState } from "@/ui/states/ScreenStates";

export default function ErrorPage({
  error,
  retry,
}: {
  error: Error & { digest?: string };
  retry: () => void;
}) {
  return (
    <ErrorState
      message={error.message || "Не удалось загрузить экран"}
      onRetry={retry}
    />
  );
}
