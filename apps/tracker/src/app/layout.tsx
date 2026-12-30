import type { Metadata } from "next";
import { Suspense, type ReactNode } from "react";
import { io } from "next/cache";
import { loadShell } from "@/controller/shell-controller";
import { AppShell } from "@/ui/shell/AppShell";
import { ErrorState, LoadingState } from "@/ui/states/ScreenStates";
import "./globals.css";

export const metadata: Metadata = {
  title: "Ascent · Трекер развития",
  description: "Локальный трекер развития",
};

async function ShellWithData({ children }: { children: ReactNode }) {
  await io();
  const shell = await loadShell();

  return shell.ok ? (
    <AppShell shell={shell.data}>{children}</AppShell>
  ) : (
    <ErrorState message={shell.message} />
  );
}

export default function RootLayout({
  children,
}: Readonly<{
  children: ReactNode;
}>) {
  return (
    <html lang="ru">
      <body>
        <Suspense fallback={<LoadingState label="Загрузка оболочки…" />}>
          <ShellWithData>{children}</ShellWithData>
        </Suspense>
      </body>
    </html>
  );
}
