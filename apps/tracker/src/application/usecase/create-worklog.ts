import { calendarDate } from "../../domain/calendar-date";
import { NotFoundError } from "../../domain/errors";
import type { TaskId } from "../../domain/ids";
import { minutesFromHoursAndMinutes } from "../../domain/minutes";
import type { Worklog } from "../../domain/worklog";
import type { TrackerPorts } from "./tracker-ports";

export type CreateWorklogCommand = {
  taskId: TaskId;
  workedOn: string;
  hours: number;
  minutes: number;
  comment?: string;
};

export async function createWorklog(
  ports: TrackerPorts,
  command: CreateWorklogCommand,
): Promise<Worklog> {
  const task = await ports.tasks.findById(command.taskId);
  if (!task) {
    throw new NotFoundError("Task", "Задача не найдена");
  }
  const workedOn = calendarDate(command.workedOn);
  const minutes = minutesFromHoursAndMinutes(command.hours, command.minutes);
  return ports.worklogs.create({
    taskId: task.id,
    workedOn,
    minutes,
    comment: command.comment ?? "",
  });
}
