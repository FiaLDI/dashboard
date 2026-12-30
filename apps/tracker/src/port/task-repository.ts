import type { PlanDayId, SkillId, TaskId } from "../domain/ids";
import type { Task, TaskKey, TaskStatus, TaskType } from "../domain/task";

export type CreateTaskInput = {
  planDayId: PlanDayId;
  /** Если задан, ключ сохраняется как есть. Нужен идемпотентному импорту. */
  key?: TaskKey;
  title: string;
  description?: string;
  acceptanceCriteria?: string;
  status?: TaskStatus;
  type?: TaskType;
  estimateMinutes: number;
  primarySkillId?: SkillId | null;
  extraSkillIds?: SkillId[];
  notes?: string;
  result?: string;
};

export type UpdateTaskInput = {
  planDayId?: PlanDayId;
  title?: string;
  description?: string;
  acceptanceCriteria?: string;
  status?: TaskStatus;
  type?: TaskType;
  estimateMinutes?: number;
  primarySkillId?: SkillId | null;
  extraSkillIds?: SkillId[];
  notes?: string;
  result?: string;
};

/** Поля задачи без описания, критериев и заметок. Для счётчиков и списков экранов. */
export type TaskSummary = {
  id: TaskId;
  planDayId: PlanDayId;
  key: TaskKey;
  title: string;
  status: TaskStatus;
  type: TaskType;
  estimateMinutes: number;
  primarySkillId: SkillId | null;
  extraSkillIds: SkillId[];
  result: string;
};

export interface TaskRepository {
  create(input: CreateTaskInput): Promise<Task>;
  findById(id: TaskId): Promise<Task | null>;
  findByKey(key: TaskKey): Promise<Task | null>;
  list(): Promise<Task[]>;
  listSummaries(): Promise<TaskSummary[]>;
  listExtraSkillIds(): Promise<Array<{ taskId: TaskId; skillId: SkillId }>>;
  existsTitleOnPlanDay(planDayId: PlanDayId, title: string): Promise<boolean>;
  listByPlanDay(planDayId: PlanDayId): Promise<Task[]>;
  update(id: TaskId, input: UpdateTaskInput): Promise<Task>;
  delete(id: TaskId): Promise<void>;
}
