import type { PlanDayId, TaskId } from "../../domain/ids";
import type { TaskKey } from "../../domain/task";
import {
  assertTaskStatus,
  assertTaskType,
  DEFAULT_TASK_TYPE,
  parseTaskKeySequence,
} from "../../domain/task";
import type {
  CreateTaskInput,
  TaskRepository,
  TaskSummary,
  UpdateTaskInput,
} from "../../port/task-repository";
import type { TaskKeyIssuer } from "../../port/task-key-issuer";
import type { TrackerDb, TrackerOrm } from "../../prisma/db";
import { withMappedDbErrors } from "./errors";
import { mapTask } from "./mappers";
import {
  ensureTaskKeyCounter,
  issueTaskKey,
  reserveExplicitTaskKey,
} from "./task-key";

async function extraSkillIdsOf(db: TrackerOrm, taskId: string): Promise<string[]> {
  const rows = await db.orm.public.TaskSkill.where({ taskId }).all();
  return rows.map((row) => row.skillId);
}

async function extraSkillIdsByTask(
  db: TrackerOrm,
  taskIds?: readonly string[],
): Promise<Map<string, string[]>> {
  if (taskIds && taskIds.length === 0) {
    return new Map();
  }
  const rows = taskIds
    ? await db.orm.public.TaskSkill.where((row) => row.taskId.in([...taskIds])).all()
    : await db.orm.public.TaskSkill.all();
  const byTask = new Map<string, string[]>();
  for (const row of rows) {
    const current = byTask.get(row.taskId) ?? [];
    current.push(row.skillId);
    byTask.set(row.taskId, current);
  }
  return byTask;
}

async function mapTasksWithSkills(
  db: TrackerOrm,
  rows: Array<Parameters<typeof mapTask>[0]>,
): Promise<ReturnType<typeof mapTask>[]> {
  const extraByTask = await extraSkillIdsByTask(
    db,
    rows.map((row) => row.id),
  );
  return rows.map((row) => mapTask(row, extraByTask.get(row.id) ?? []));
}

function mapTaskSummary(
  row: {
    id: string;
    planDayId: string;
    key: string;
    title: string;
    status: string;
    type: string;
    estimateMinutes: number;
    primarySkillId: string | null;
    result: string;
  },
  extraSkillIds: string[],
): TaskSummary {
  return {
    id: row.id,
    planDayId: row.planDayId,
    key: row.key,
    title: row.title,
    status: assertTaskStatus(row.status),
    type: assertTaskType(row.type),
    estimateMinutes: row.estimateMinutes,
    primarySkillId: row.primarySkillId,
    extraSkillIds,
    result: row.result,
  };
}

export class PrismaTaskRepository implements TaskRepository {
  constructor(private readonly db: TrackerDb) {}

  async create(input: CreateTaskInput) {
    await ensureTaskKeyCounter(this.db);
    return withMappedDbErrors("Task", async () => {
      return this.db.transaction(async (tx) => {
        const key = input.key
          ? await reserveExplicitTaskKey(tx, parseTaskKeySequence(input.key))
          : await issueTaskKey(tx);
        const row = await tx.orm.public.Task.create({
          planDayId: input.planDayId,
          key,
          title: input.title,
          description: input.description ?? "",
          acceptanceCriteria: input.acceptanceCriteria ?? "",
          status: input.status ?? "planned",
          type: input.type ?? DEFAULT_TASK_TYPE,
          estimateMinutes: input.estimateMinutes,
          primarySkillId: input.primarySkillId ?? null,
          notes: input.notes ?? "",
          result: input.result ?? "",
        });
        const extraSkillIds = input.extraSkillIds ?? [];
        for (const skillId of extraSkillIds) {
          await tx.orm.public.TaskSkill.create({
            taskId: row.id,
            skillId,
          });
        }
        return mapTask(row, extraSkillIds);
      });
    });
  }

  async findById(id: TaskId) {
    const row = await this.db.orm.public.Task.where({ id }).first();
    if (!row) {
      return null;
    }
    return mapTask(row, await extraSkillIdsOf(this.db, row.id));
  }

  async findByKey(key: TaskKey) {
    const row = await this.db.orm.public.Task.where({ key }).first();
    if (!row) {
      return null;
    }
    return mapTask(row, await extraSkillIdsOf(this.db, row.id));
  }

  async list() {
    const rows = await this.db.orm.public.Task.orderBy((task) =>
      task.key.asc(),
    ).all();
    return mapTasksWithSkills(this.db, rows);
  }

  async listSummaries() {
    const rows = await this.db.orm.public.Task.select(
      "id",
      "planDayId",
      "key",
      "title",
      "status",
      "type",
      "estimateMinutes",
      "primarySkillId",
      "result",
    )
      .orderBy((task) => task.key.asc())
      .all();
    return rows.map((row) => mapTaskSummary(row, []));
  }

  async listExtraSkillIds() {
    const rows = await this.db.orm.public.TaskSkill.all();
    return rows.map((row) => ({ taskId: row.taskId, skillId: row.skillId }));
  }

  async existsTitleOnPlanDay(planDayId: PlanDayId, title: string) {
    const row = await this.db.orm.public.Task.where({ planDayId, title }).first();
    return row !== null;
  }

  async listByPlanDay(planDayId: PlanDayId) {
    const rows = await this.db.orm.public.Task.where({ planDayId })
      .orderBy((task) => task.key.asc())
      .all();
    return mapTasksWithSkills(this.db, rows);
  }

  async update(id: TaskId, input: UpdateTaskInput) {
    return withMappedDbErrors("Task", async () => {
      return this.db.transaction(async (tx) => {
        const existing = await tx.orm.public.Task.where({ id }).first();
        if (!existing) {
          throw new Error("Задача не найдена");
        }
        const updated = await tx.orm.public.Task.where({ id }).updateFirst({
          planDayId: input.planDayId ?? existing.planDayId,
          title: input.title ?? existing.title,
          description: input.description ?? existing.description,
          acceptanceCriteria:
            input.acceptanceCriteria ?? existing.acceptanceCriteria,
          status: input.status ?? existing.status,
          type: input.type ?? existing.type,
          estimateMinutes: input.estimateMinutes ?? existing.estimateMinutes,
          primarySkillId:
            input.primarySkillId === undefined
              ? existing.primarySkillId
              : input.primarySkillId,
          notes: input.notes ?? existing.notes,
          result: input.result ?? existing.result,
        });
        if (!updated) {
          throw new Error("Не удалось обновить задачу");
        }
        if (input.extraSkillIds) {
          await tx.orm.public.TaskSkill.where({ taskId: id }).deleteAll();
          for (const skillId of input.extraSkillIds) {
            await tx.orm.public.TaskSkill.create({ taskId: id, skillId });
          }
        }
        return mapTask(updated, await extraSkillIdsOf(tx, id));
      });
    });
  }

  async delete(id: TaskId) {
    await withMappedDbErrors("Task", async () => {
      await this.db.orm.public.Task.where({ id }).deleteFirst();
    });
  }
}

export class PrismaTaskKeyIssuer implements TaskKeyIssuer {
  constructor(private readonly db: TrackerDb) {}

  async issueNext() {
    await ensureTaskKeyCounter(this.db);
    return this.db.transaction((tx) => issueTaskKey(tx));
  }
}
