import type { CalendarDate } from "../domain/calendar-date";
import type { TaskId, WorklogId } from "../domain/ids";
import type { Worklog } from "../domain/worklog";

export type CreateWorklogInput = {
  taskId: TaskId;
  workedOn: CalendarDate;
  minutes: number;
  comment?: string;
};

export type UpdateWorklogInput = {
  workedOn?: CalendarDate;
  minutes?: number;
  comment?: string;
};

export interface WorklogRepository {
  create(input: CreateWorklogInput): Promise<Worklog>;
  findById(id: WorklogId): Promise<Worklog | null>;
  listByTask(taskId: TaskId): Promise<Worklog[]>;
  list(): Promise<Worklog[]>;
  update(id: WorklogId, input: UpdateWorklogInput): Promise<Worklog>;
  delete(id: WorklogId): Promise<void>;
}
