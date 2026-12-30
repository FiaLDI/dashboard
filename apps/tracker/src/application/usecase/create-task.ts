import { assertPositiveMinutes } from "../../domain/minutes";
import {
  assertTaskStatus,
  assertTaskType,
  DEFAULT_TASK_TYPE,
  normalizeTaskTitle,
  type Task,
  type TaskStatus,
  type TaskType,
} from "../../domain/task";
import type { SkillId } from "../../domain/ids";
import { ensurePlanDay } from "./ensure-plan-day";
import type { TrackerPorts } from "./tracker-ports";

export type CreateTaskCommand = {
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

export async function createTask(
  ports: TrackerPorts,
  command: CreateTaskCommand,
): Promise<Task> {
  const title = normalizeTaskTitle(command.title);
  const estimateMinutes = assertPositiveMinutes(
    command.estimateMinutes,
    "Оценка",
  );
  const status: TaskStatus = command.status
    ? assertTaskStatus(command.status)
    : "planned";
  const type: TaskType = command.type
    ? assertTaskType(command.type)
    : DEFAULT_TASK_TYPE;
  const extraSkillIds = uniqueSkillIds(command.extraSkillIds ?? []);
  const { day } = await ensurePlanDay(ports, command.plannedOn);
  return ports.tasks.create({
    planDayId: day.id,
    title,
    description: command.description ?? "",
    acceptanceCriteria: command.acceptanceCriteria ?? "",
    status,
    type,
    estimateMinutes,
    primarySkillId: command.primarySkillId ?? null,
    extraSkillIds,
    notes: command.notes ?? "",
    result: command.result ?? "",
  });
}

function uniqueSkillIds(ids: SkillId[]): SkillId[] {
  return [...new Set(ids.filter((id) => id.trim() !== ""))];
}
