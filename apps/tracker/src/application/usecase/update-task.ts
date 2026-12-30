import { NotFoundError } from "../../domain/errors";
import type { SkillId, TaskId } from "../../domain/ids";
import { assertPositiveMinutes } from "../../domain/minutes";
import {
  assertTaskStatus,
  assertTaskType,
  normalizeTaskTitle,
  type Task,
} from "../../domain/task";
import { ensurePlanDay } from "./ensure-plan-day";
import type { TrackerPorts } from "./tracker-ports";

export type UpdateTaskCommand = {
  id: TaskId;
  title: string;
  plannedOn: string;
  estimateMinutes: number;
  description?: string;
  acceptanceCriteria?: string;
  status?: string;
  type?: string;
  primarySkillId?: SkillId | null;
  extraSkillIds?: SkillId[];
  notes?: string;
  result?: string;
};

export async function updateTask(
  ports: TrackerPorts,
  command: UpdateTaskCommand,
): Promise<Task> {
  const existing = await ports.tasks.findById(command.id);
  if (!existing) {
    throw new NotFoundError("Task", "Задача не найдена");
  }
  const title = normalizeTaskTitle(command.title);
  const estimateMinutes = assertPositiveMinutes(
    command.estimateMinutes,
    "Оценка",
  );
  const status = command.status
    ? assertTaskStatus(command.status)
    : existing.status;
  const type = command.type ? assertTaskType(command.type) : existing.type;
  const { day } = await ensurePlanDay(ports, command.plannedOn);
  const extraSkillIds = [
    ...new Set((command.extraSkillIds ?? existing.extraSkillIds).filter(Boolean)),
  ];
  return ports.tasks.update(existing.id, {
    planDayId: day.id,
    title,
    description: command.description ?? existing.description,
    acceptanceCriteria:
      command.acceptanceCriteria ?? existing.acceptanceCriteria,
    status,
    type,
    estimateMinutes,
    primarySkillId:
      command.primarySkillId === undefined
        ? existing.primarySkillId
        : command.primarySkillId,
    extraSkillIds,
    notes: command.notes ?? existing.notes,
    result: command.result ?? existing.result,
  });
}
