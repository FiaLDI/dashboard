import { ordinaryInterfaceDate, todayInTimeZone } from "../domain/clock";
import { DEFAULT_PLAN } from "../domain/plan";
import { formatPeriodLabel } from "../application/usecase/load-board";
import {
  getListedTask,
  listTaskRows,
  type ListedTask,
} from "../application/usecase/list-tasks";
import { findPlan } from "../application/usecase/screen-read";
import type { TasksScreen } from "../application/usecase/screen-models";
import { trackerClock, trackerPorts } from "../composition/tracker";
import { runController } from "./result";

export async function getTasksScreen(): Promise<TasksScreen> {
  const ports = trackerPorts();
  const plan = await findPlan(ports);
  const startsOn = plan?.startsOn ?? DEFAULT_PLAN.startsOn;
  const endsOn = plan?.endsOn ?? DEFAULT_PLAN.endsOn;
  const timeZone = plan?.timeZone ?? DEFAULT_PLAN.timeZone;
  const today = todayInTimeZone(timeZone, trackerClock().now());
  const list = await listTaskRows(ports);
  return {
    status: list.tasks.length === 0 ? "empty" : "ready",
    title: "Задачи",
    subtitle: formatPeriodLabel(startsOn, endsOn),
    empty: "Задач нет",
    searchPlaceholder: "Поиск по задаче, навыку или PR",
    tasks: list.tasks,
    skills: list.skills,
    periodStartsOn: list.periodStartsOn,
    periodEndsOn: list.periodEndsOn,
    defaultPlannedOn: ordinaryInterfaceDate(today, startsOn, endsOn),
  };
}

export function loadTasks() {
  return runController(getTasksScreen, "Не удалось загрузить задачи");
}

export function loadListedTask(id: string) {
  return runController(async (): Promise<ListedTask> => {
    const task = await getListedTask(trackerPorts(), id);
    if (!task) {
      throw new Error("Задача не найдена");
    }
    return task;
  }, "Не удалось загрузить задачу");
}
