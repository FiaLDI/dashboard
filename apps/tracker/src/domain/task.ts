import { ValidationError } from "./errors";
import type { PlanDayId, SkillId, TaskId } from "./ids";

export const TASK_STATUSES = ["planned", "in_progress", "done"] as const;

export type TaskStatus = (typeof TASK_STATUSES)[number];

export const TASK_STATUS_LABELS: Record<TaskStatus, string> = {
  planned: "В плане",
  in_progress: "В работе",
  done: "Выполнена",
};

export const TASK_TYPES = [
  "theory",
  "practice",
  "design",
  "experiment",
  "review",
] as const;

export type TaskType = (typeof TASK_TYPES)[number];

export const DEFAULT_TASK_TYPE: TaskType = "practice";

export const TASK_TYPE_LABELS: Record<TaskType, string> = {
  theory: "Теория",
  practice: "Практика",
  design: "Проектирование",
  experiment: "Эксперимент",
  review: "Ревью",
};

export function isTaskStatus(value: string): value is TaskStatus {
  return (TASK_STATUSES as readonly string[]).includes(value);
}

export function assertTaskStatus(value: string): TaskStatus {
  if (!isTaskStatus(value)) {
    throw new ValidationError(`Неизвестный статус задачи: ${value}`);
  }
  return value;
}

export function isTaskType(value: string): value is TaskType {
  return (TASK_TYPES as readonly string[]).includes(value);
}

export function assertTaskType(value: string): TaskType {
  if (!isTaskType(value)) {
    throw new ValidationError(`Неизвестный тип задачи: ${value}`);
  }
  return value;
}

export function normalizeTaskTitle(title: string): string {
  const trimmed = title.trim();
  if (trimmed === "") {
    throw new ValidationError("Название задачи обязательно");
  }
  return trimmed;
}

/** Закрытие без PR и повторное открытие разрешены: статус меняется явно. */
export function nextToggledStatus(status: TaskStatus): TaskStatus {
  return status === "done" ? "planned" : "done";
}

export type TaskKey = string;

export type Task = {
  id: TaskId;
  planDayId: PlanDayId;
  key: TaskKey;
  title: string;
  description: string;
  acceptanceCriteria: string;
  status: TaskStatus;
  type: TaskType;
  estimateMinutes: number;
  primarySkillId: SkillId | null;
  extraSkillIds: SkillId[];
  notes: string;
  result: string;
  createdAt: Date;
  updatedAt: Date;
};

export function formatTaskKey(sequence: number): TaskKey {
  if (!Number.isInteger(sequence) || sequence < 1) {
    throw new Error(`Некорректный номер ключа задачи: ${sequence}`);
  }
  return `DEV-${String(sequence).padStart(3, "0")}`;
}

const TASK_KEY = /^DEV-([0-9]+)$/;

export function parseTaskKeySequence(key: string): number {
  const match = TASK_KEY.exec(key.trim());
  if (!match?.[1]) {
    throw new ValidationError(`Некорректный ключ задачи: ${key}`);
  }
  const sequence = Number(match[1]);
  if (!Number.isInteger(sequence) || sequence < 1) {
    throw new ValidationError(`Некорректный ключ задачи: ${key}`);
  }
  return sequence;
}

export function normalizeTaskKey(key: string): TaskKey {
  return formatTaskKey(parseTaskKeySequence(key));
}
