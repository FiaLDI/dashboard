import type { TaskId, WorklogId } from "../../domain/ids";
import type {
  CreateWorklogInput,
  UpdateWorklogInput,
  WorklogRepository,
} from "../../port/worklog-repository";
import type { TrackerDb } from "../../prisma/db";
import { withMappedDbErrors } from "./errors";
import { mapWorklog } from "./mappers";

export class PrismaWorklogRepository implements WorklogRepository {
  constructor(private readonly db: TrackerDb) {}

  async create(input: CreateWorklogInput) {
    return withMappedDbErrors("Worklog", async () => {
      const row = await this.db.orm.public.Worklog.create({
        taskId: input.taskId,
        workedOn: input.workedOn,
        minutes: input.minutes,
        comment: input.comment ?? "",
      });
      return mapWorklog(row);
    });
  }

  async findById(id: WorklogId) {
    const row = await this.db.orm.public.Worklog.where({ id }).first();
    return row ? mapWorklog(row) : null;
  }

  async listByTask(taskId: TaskId) {
    const rows = await this.db.orm.public.Worklog.where({ taskId })
      .orderBy((worklog) => worklog.workedOn.asc())
      .all();
    return rows.map(mapWorklog);
  }

  async list() {
    const rows = await this.db.orm.public.Worklog.orderBy((worklog) =>
      worklog.workedOn.asc(),
    ).all();
    return rows.map(mapWorklog);
  }

  async update(id: WorklogId, input: UpdateWorklogInput) {
    return withMappedDbErrors("Worklog", async () => {
      const existing = await this.db.orm.public.Worklog.where({ id }).first();
      if (!existing) {
        throw new Error("Запись времени не найдена");
      }
      const updated = await this.db.orm.public.Worklog.where({ id }).updateFirst({
        workedOn: input.workedOn ?? existing.workedOn,
        minutes: input.minutes ?? existing.minutes,
        comment: input.comment ?? existing.comment,
      });
      if (!updated) {
        throw new Error("Не удалось обновить запись времени");
      }
      return mapWorklog(updated);
    });
  }

  async delete(id: WorklogId) {
    await withMappedDbErrors("Worklog", async () => {
      await this.db.orm.public.Worklog.where({ id }).deleteFirst();
    });
  }
}
