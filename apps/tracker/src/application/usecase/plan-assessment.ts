import {
  isAssessmentCadence,
  isAssessmentKind,
  normalizeAssessmentPrompt,
  type Assessment,
  type AssessmentCadence,
  type AssessmentKind,
} from "../../domain/assessment";
import { calendarDate, isCalendarDateInRange } from "../../domain/calendar-date";
import { NotFoundError, ValidationError } from "../../domain/errors";
import { ensurePlanStructure } from "./ensure-plan-structure";
import type { TrackerPorts } from "./tracker-ports";

export type PlanAssessmentCommand = {
  assessedOn: string;
  kind: string;
  cadence: string;
  prompt: string;
  taskId?: string | null;
};

function readKind(value: string): AssessmentKind {
  if (!isAssessmentKind(value)) {
    throw new ValidationError("Тип проверки: вопрос или эксперимент");
  }
  return value;
}

function readCadence(value: string): AssessmentCadence {
  if (!isAssessmentCadence(value)) {
    throw new ValidationError("Ритм проверки: ежемесячная, квартальная или разовая");
  }
  return value;
}

async function optionalTaskId(
  ports: TrackerPorts,
  taskId: string | null | undefined,
): Promise<string | null> {
  if (taskId === undefined || taskId === null || taskId.trim() === "") {
    return null;
  }
  const task = await ports.tasks.findById(taskId);
  if (!task) {
    throw new NotFoundError("Task", "Задача не найдена");
  }
  return task.id;
}

/** Планирует проверку. Вопрос или тему вводит пользователь. Баллы не выставляет. */
export async function planAssessment(
  ports: TrackerPorts,
  command: PlanAssessmentCommand,
): Promise<Assessment> {
  const plan = await ensurePlanStructure(ports);
  const assessedOn = calendarDate(command.assessedOn);
  if (!isCalendarDateInRange(assessedOn, plan.startsOn, plan.endsOn)) {
    throw new ValidationError(
      `Дата проверки должна быть в периоде плана ${plan.startsOn}…${plan.endsOn}`,
    );
  }
  const created = await ports.assessments.create({
    assessedOn,
    kind: readKind(command.kind),
    cadence: readCadence(command.cadence),
    prompt: normalizeAssessmentPrompt(command.prompt),
    taskId: await optionalTaskId(ports, command.taskId),
    results: [],
  });
  return created.assessment;
}
