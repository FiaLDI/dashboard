import { Suspense } from "react";
import { io } from "next/cache";
import { loadCalendar } from "@/controller/board-controller";
import { CalendarView } from "@/ui/pages/CalendarView";
import { ScreenGate } from "@/ui/pages/ScreenGate";
import { LoadingState } from "@/ui/states/ScreenStates";

async function CalendarScreen({
  searchParams,
}: {
  searchParams: Promise<{ date?: string }>;
}) {
  await io();
  const params = await searchParams;
  const result = await loadCalendar(params.date);
  return (
    <ScreenGate result={result}>
      {(data) => <CalendarView data={data} />}
    </ScreenGate>
  );
}

export default function CalendarPage({
  searchParams,
}: {
  searchParams: Promise<{ date?: string }>;
}) {
  return (
    <Suspense fallback={<LoadingState />}>
      <CalendarScreen searchParams={searchParams} />
    </Suspense>
  );
}
