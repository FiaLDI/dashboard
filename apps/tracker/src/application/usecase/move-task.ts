import { NotFoundError } from "../../domain/errors";
import type { TaskId } from "../../domain/ids";
import type { Task } from "../../domain/task";
import { ensurePlanDay } from "./ensure-plan-day";
import type { TrackerPorts } from "./tracker-ports";

export type MoveTaskCommand = {
  id: TaskId;
  plannedOn: string;
};

/** Перенос меняет только день плана. Ключ, worklog и PR остаются у задачи. */
export async function moveTask(
  ports: TrackerPorts,
  command: MoveTaskCommand,
): Promise<Task> {
  const existing = await ports.tasks.findById(command.id);
  if (!existing) {
    throw new NotFoundError("Task", "Задача не найдена");
  }
  const { day } = await ensurePlanDay(ports, command.plannedOn);
  if (existing.planDayId === day.id) {
    return existing;
  }
  return ports.tasks.update(existing.id, { planDayId: day.id });
}
