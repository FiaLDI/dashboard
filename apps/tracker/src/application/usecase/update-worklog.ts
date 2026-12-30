import { calendarDate } from "../../domain/calendar-date";
import { NotFoundError } from "../../domain/errors";
import type { WorklogId } from "../../domain/ids";
import { minutesFromHoursAndMinutes } from "../../domain/minutes";
import type { Worklog } from "../../domain/worklog";
import type { TrackerPorts } from "./tracker-ports";

export type UpdateWorklogCommand = {
  id: WorklogId;
  workedOn: string;
  hours: number;
  minutes: number;
  comment?: string;
};

export async function updateWorklog(
  ports: TrackerPorts,
  command: UpdateWorklogCommand,
): Promise<Worklog> {
  const existing = await ports.worklogs.findById(command.id);
  if (!existing) {
    throw new NotFoundError("Worklog", "Запись времени не найдена");
  }
  return ports.worklogs.update(existing.id, {
    workedOn: calendarDate(command.workedOn),
    minutes: minutesFromHoursAndMinutes(command.hours, command.minutes),
    comment: command.comment ?? existing.comment,
  });
}
