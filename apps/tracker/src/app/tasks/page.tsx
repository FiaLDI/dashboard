import { Suspense } from "react";
import { io } from "next/cache";
import { loadListedTask, loadTasks } from "@/controller/task-controller";
import type { TasksScreen as TasksScreenModel } from "@/application/usecase/screen-models";
import { ScreenGate } from "@/ui/pages/ScreenGate";
import { TasksView } from "@/ui/pages/TasksView";
import { LoadingState } from "@/ui/states/ScreenStates";

async function TasksViewWithCard({
  data,
  taskKey,
}: {
  data: TasksScreenModel;
  taskKey?: string;
}) {
  const row = taskKey
    ? data.tasks.find((task) => task.key === taskKey)
    : undefined;
  const card = row ? await loadListedTask(row.id) : null;
  return (
    <TasksView
      key={taskKey ?? "list"}
      data={data}
      initialCard={card?.ok ? card.data : null}
    />
  );
}

async function TasksScreen({
  searchParams,
}: {
  searchParams: Promise<{ task?: string }>;
}) {
  await io();
  const params = await searchParams;
  const result = await loadTasks();
  return (
    <ScreenGate result={result}>
      {(data) => <TasksViewWithCard data={data} taskKey={params.task} />}
    </ScreenGate>
  );
}

export default function TasksPage({
  searchParams,
}: {
  searchParams: Promise<{ task?: string }>;
}) {
  return (
    <Suspense fallback={<LoadingState />}>
      <TasksScreen searchParams={searchParams} />
    </Suspense>
  );
}
