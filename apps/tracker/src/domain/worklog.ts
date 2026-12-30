import type { CalendarDate } from "./calendar-date";
import type { TaskId, WorklogId } from "./ids";

export type Worklog = {
  id: WorklogId;
  taskId: TaskId;
  workedOn: CalendarDate;
  minutes: number;
  comment: string;
  createdAt: Date;
  updatedAt: Date;
};
