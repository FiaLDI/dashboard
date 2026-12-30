import type { CalendarDate } from "./calendar-date";
import { ValidationError } from "./errors";
import type { SkillScore } from "./grade";
import type { AssessmentId, AssessmentResultId, SkillId, TaskId } from "./ids";

export const ASSESSMENT_KINDS = ["question", "experiment"] as const;
export const ASSESSMENT_CADENCES = ["monthly", "quarterly", "adhoc"] as const;

export type AssessmentKind = (typeof ASSESSMENT_KINDS)[number];
export type AssessmentCadence = (typeof ASSESSMENT_CADENCES)[number];

export const ASSESSMENT_KIND_LABELS: Record<AssessmentKind, string> = {
  question: "Вопрос",
  experiment: "Эксперимент",
};

export const ASSESSMENT_CADENCE_LABELS: Record<AssessmentCadence, string> = {
  monthly: "Ежемесячная проверка",
  quarterly: "Квартальное интервью",
  adhoc: "Проверка",
};

export function isAssessmentKind(value: string): value is AssessmentKind {
  return (ASSESSMENT_KINDS as readonly string[]).includes(value);
}

export function isAssessmentCadence(value: string): value is AssessmentCadence {
  return (ASSESSMENT_CADENCES as readonly string[]).includes(value);
}

export function normalizeAssessmentPrompt(value: string): string {
  const prompt = value.trim();
  if (prompt === "") {
    throw new ValidationError("Введите вопрос или тему проверки");
  }
  return prompt;
}

export type Assessment = {
  id: AssessmentId;
  assessedOn: CalendarDate;
  kind: AssessmentKind;
  cadence: AssessmentCadence;
  prompt: string;
  outcome: string;
  evidence: string;
  taskId: TaskId | null;
  createdAt: Date;
};

export type AssessmentResult = {
  id: AssessmentResultId;
  assessmentId: AssessmentId;
  skillId: SkillId;
  score: SkillScore;
};
