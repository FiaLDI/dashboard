import type { Clock } from "../../port/clock";
import { getShell } from "./get-shell";
import type { TasksScreen } from "./screen-models";
import type { TrackerPorts } from "./tracker-ports";

export async function getTasksScreen(
  ports: TrackerPorts,
  clock: Clock,
): Promise<TasksScreen> {
  const shell = await getShell(ports, clock);
  return {
    status: "empty",
    title: "Задачи",
    subtitle: shell.periodLabel,
    empty: "Задач нет",
    searchPlaceholder: "Поиск по задаче, навыку или PR",
    tasks: [],
    skills: [],
    periodStartsOn: shell.periodStartsOn,
    periodEndsOn: shell.periodEndsOn,
    defaultPlannedOn: shell.interfaceDate,
  };
}

export { getPullRequestsScreen } from "./get-pull-requests-screen";
