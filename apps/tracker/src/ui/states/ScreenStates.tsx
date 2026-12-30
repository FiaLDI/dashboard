"use client";

import { useRouter } from "next/navigation";

export function EmptyState({ children }: { children: string }) {
  return <div className="empty">{children}</div>;
}

export function LoadingState({ label = "Загрузка…" }: { label?: string }) {
  return (
    <div className="card state-card" role="status" aria-live="polite">
      <p className="muted">{label}</p>
    </div>
  );
}

export function ErrorState({
  message,
  onRetry,
}: {
  message: string;
  onRetry?: () => void;
}) {
  const router = useRouter();

  return (
    <div className="card state-card" role="alert">
      <h2>Не удалось загрузить экран</h2>
      <p className="note">{message}</p>
      <button
        type="button"
        className="primary"
        onClick={() => {
          if (onRetry) {
            onRetry();
            return;
          }
          router.refresh();
        }}
      >
        Повторить запрос
      </button>
    </div>
  );
}
