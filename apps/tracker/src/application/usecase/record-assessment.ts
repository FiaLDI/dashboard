import {
  isAssessmentCadence,
  isAssessmentKind,
  normalizeAssessmentPrompt,
  type Assessment,
  type AssessmentCadence,
  type AssessmentKind,
  type AssessmentResult,
} from "../../domain/assessment";
import { calendarDate, isCalendarDateInRange } from "../../domain/calendar-date";
import { NotFoundError, ValidationError } from "../../domain/errors";
import { isSkillScore, type SkillScore } from "../../domain/grade";
import { ensurePlanStructure } from "./ensure-plan-structure";
import type { TrackerPorts } from "./tracker-ports";

export type RecordAssessmentResultInput = {
  skillId: string;
  score: number;
};

export type RecordAssessmentCommand = {
  assessmentId?: string | null;
  assessedOn: string;
  kind: string;
  cadence: string;
  prompt: string;
  outcome?: string;
  evidence?: string;
  taskId?: string | null;
  results: RecordAssessmentResultInput[];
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

function readScore(value: number): SkillScore {
  if (!isSkillScore(value)) {
    throw new ValidationError("Балл проверки должен быть целым числом от 1 до 7");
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

/**
 * Записывает результат проверки. Баллы вводит пользователь.
 * Часы, PR и закрытые задачи этот use case не вызывает и балл не меняют.
 */
export async function recordAssessment(
  ports: TrackerPorts,
  command: RecordAssessmentCommand,
): Promise<{ assessment: Assessment; results: AssessmentResult[] }> {
  const plan = await ensurePlanStructure(ports);
  const assessedOn = calendarDate(command.assessedOn);
  if (!isCalendarDateInRange(assessedOn, plan.startsOn, plan.endsOn)) {
    throw new ValidationError(
      `Дата проверки должна быть в периоде плана ${plan.startsOn}…${plan.endsOn}`,
    );
  }
  if (command.results.length === 0) {
    throw new ValidationError("Укажите балл хотя бы одного навыка");
  }

  const seen = new Set<string>();
  const results: Array<{ skillId: string; score: SkillScore }> = [];
  for (const result of command.results) {
    if (seen.has(result.skillId)) {
      throw new ValidationError("Навык в проверке указан дважды");
    }
    seen.add(result.skillId);
    const skill = await ports.skills.findById(result.skillId);
    if (!skill) {
      throw new NotFoundError("Skill", "Навык не найден");
    }
    results.push({ skillId: skill.id, score: readScore(result.score) });
  }

  const payload = {
    assessedOn,
    kind: readKind(command.kind),
    cadence: readCadence(command.cadence),
    prompt: normalizeAssessmentPrompt(command.prompt),
    outcome: (command.outcome ?? "").trim(),
    evidence: (command.evidence ?? "").trim(),
    taskId: await optionalTaskId(ports, command.taskId),
  };

  const existingId = command.assessmentId?.trim() ?? "";
  if (existingId !== "") {
    const existing = await ports.assessments.findById(existingId);
    if (!existing) {
      throw new NotFoundError("Assessment", "Проверка не найдена");
    }
    const assessment = await ports.assessments.update(existing.id, payload);
    const stored = await ports.assessments.replaceResults(assessment.id, results);
    return { assessment, results: stored };
  }

  return ports.assessments.create({
    ...payload,
    results,
  });
}
