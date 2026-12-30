import { UniqueConflictError } from "../../domain/errors";
import { formatTaskKey } from "../../domain/task";
import type { TrackerDb, TrackerTx } from "../../prisma/db";
import { rethrowMappedDbError } from "./errors";

export const TASK_KEY_COUNTER_ID = "task";

export async function ensureTaskKeyCounter(db: TrackerDb): Promise<void> {
  const existing = await db.orm.public.TaskKeyCounter.where({
    id: TASK_KEY_COUNTER_ID,
  }).first();
  if (existing) {
    return;
  }
  try {
    await db.orm.public.TaskKeyCounter.create({
      id: TASK_KEY_COUNTER_ID,
      nextValue: 1,
    });
  } catch (error) {
    try {
      rethrowMappedDbError(error, "TaskKeyCounter");
    } catch (mapped) {
      if (mapped instanceof UniqueConflictError) {
        return;
      }
      throw mapped;
    }
  }
}

export async function issueTaskKey(tx: TrackerTx): Promise<string> {
  const locked = await tx.orm.public.TaskKeyCounter.where({
    id: TASK_KEY_COUNTER_ID,
  })
    .forUpdate()
    .first();
  if (!locked) {
    throw new Error("Счётчик ключей задач не найден");
  }
  const updated = await tx.orm.public.TaskKeyCounter.where({
    id: TASK_KEY_COUNTER_ID,
  }).updateFirst({ nextValue: locked.nextValue + 1 });
  if (!updated) {
    throw new Error("Не удалось выдать ключ задачи");
  }
  return formatTaskKey(locked.nextValue);
}

/** Сохраняет явный ключ импорта и поднимает счётчик, чтобы следующие ключи не пересеклись. */
export async function reserveExplicitTaskKey(
  tx: TrackerTx,
  sequence: number,
): Promise<string> {
  const locked = await tx.orm.public.TaskKeyCounter.where({
    id: TASK_KEY_COUNTER_ID,
  })
    .forUpdate()
    .first();
  if (!locked) {
    throw new Error("Счётчик ключей задач не найден");
  }
  if (locked.nextValue <= sequence) {
    const updated = await tx.orm.public.TaskKeyCounter.where({
      id: TASK_KEY_COUNTER_ID,
    }).updateFirst({ nextValue: sequence + 1 });
    if (!updated) {
      throw new Error("Не удалось обновить счётчик ключей задач");
    }
  }
  return formatTaskKey(sequence);
}
