import { Suspense } from "react";
import { io } from "next/cache";
import { loadOverview } from "@/controller/board-controller";
import { OverviewView } from "@/ui/pages/OverviewView";
import { ScreenGate } from "@/ui/pages/ScreenGate";
import { LoadingState } from "@/ui/states/ScreenStates";

async function OverviewScreen({
  searchParams,
}: {
  searchParams: Promise<{ date?: string }>;
}) {
  await io();
  const params = await searchParams;
  const result = await loadOverview(params.date);
  return (
    <ScreenGate result={result}>
      {(data) => <OverviewView data={data} />}
    </ScreenGate>
  );
}

export default function OverviewPage({
  searchParams,
}: {
  searchParams: Promise<{ date?: string }>;
}) {
  return (
    <Suspense fallback={<LoadingState />}>
      <OverviewScreen searchParams={searchParams} />
    </Suspense>
  );
}
