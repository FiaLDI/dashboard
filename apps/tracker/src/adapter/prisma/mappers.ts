import { calendarDate } from "../../domain/calendar-date";
import type {
  Assessment,
  AssessmentCadence,
  AssessmentKind,
  AssessmentResult,
} from "../../domain/assessment";
import { ASSESSMENT_CADENCES, ASSESSMENT_KINDS } from "../../domain/assessment";
import type { Grade, SkillScore } from "../../domain/grade";
import { GRADES, isSkillScore } from "../../domain/grade";
import type { Plan, PlanMonthBudget } from "../../domain/plan";
import type { PlanDay } from "../../domain/plan-day";
import type {
  PullRequest,
  PullRequestGithubState,
  PullRequestLinkSource,
} from "../../domain/pull-request";
import {
  isPullRequestGithubState,
  isPullRequestLinkSource,
} from "../../domain/pull-request";
import type { Skill } from "../../domain/skill";
import type { Task, TaskStatus, TaskType } from "../../domain/task";
import { TASK_STATUSES, TASK_TYPES } from "../../domain/task";
import type { Worklog } from "../../domain/worklog";

function asGrade(value: string): Grade {
  if ((GRADES as readonly string[]).includes(value)) {
    return value as Grade;
  }
  throw new Error(`Неизвестный грейд: ${value}`);
}

function asTaskStatus(value: string): TaskStatus {
  if ((TASK_STATUSES as readonly string[]).includes(value)) {
    return value as TaskStatus;
  }
  throw new Error(`Неизвестный статус задачи: ${value}`);
}

function asTaskType(value: string): TaskType {
  if ((TASK_TYPES as readonly string[]).includes(value)) {
    return value as TaskType;
  }
  throw new Error(`Неизвестный тип задачи: ${value}`);
}

function asAssessmentKind(value: string): AssessmentKind {
  if ((ASSESSMENT_KINDS as readonly string[]).includes(value)) {
    return value as AssessmentKind;
  }
  throw new Error(`Неизвестный тип проверки: ${value}`);
}

function asAssessmentCadence(value: string): AssessmentCadence {
  if ((ASSESSMENT_CADENCES as readonly string[]).includes(value)) {
    return value as AssessmentCadence;
  }
  throw new Error(`Неизвестный ритм проверки: ${value}`);
}

function asSkillScore(value: number): SkillScore {
  if (!isSkillScore(value)) {
    throw new Error(`Балл навыка вне шкалы 1–7: ${value}`);
  }
  return value;
}

export function mapPlan(row: {
  id: string;
  startsOn: string;
  endsOn: string;
  timeZone: string;
  startGrade: string;
  targetGrade: string;
  totalBudgetMinutes: number;
  createdAt: Date;
  updatedAt: Date;
}): Plan {
  return {
    id: row.id,
    startsOn: calendarDate(row.startsOn),
    endsOn: calendarDate(row.endsOn),
    timeZone: row.timeZone,
    startGrade: asGrade(row.startGrade),
    targetGrade: asGrade(row.targetGrade),
    totalBudgetMinutes: row.totalBudgetMinutes,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

export function mapPlanMonthBudget(row: {
  id: string;
  planId: string;
  year: number;
  month: number;
  topic: string;
  budgetMinutes: number;
}): PlanMonthBudget {
  return {
    id: row.id,
    planId: row.planId,
    year: row.year,
    month: row.month,
    topic: row.topic,
    budgetMinutes: row.budgetMinutes,
  };
}

export function mapPlanDay(row: { id: string; planId: string; date: string }): PlanDay {
  return {
    id: row.id,
    planId: row.planId,
    date: calendarDate(row.date),
  };
}

export function mapSkill(row: {
  id: string;
  planId: string;
  name: string;
  startScore: number;
  targetScore: number;
  budgetMinutes: number;
}): Skill {
  return {
    id: row.id,
    planId: row.planId,
    name: row.name,
    startScore: asSkillScore(row.startScore),
    targetScore: asSkillScore(row.targetScore),
    budgetMinutes: row.budgetMinutes,
  };
}

export function mapTask(
  row: {
    id: string;
    planDayId: string;
    key: string;
    title: string;
    description: string;
    acceptanceCriteria: string;
    status: string;
    type: string;
    estimateMinutes: number;
    primarySkillId: string | null;
    notes: string;
    result: string;
    createdAt: Date;
    updatedAt: Date;
  },
  extraSkillIds: string[],
): Task {
  return {
    id: row.id,
    planDayId: row.planDayId,
    key: row.key,
    title: row.title,
    description: row.description,
    acceptanceCriteria: row.acceptanceCriteria,
    status: asTaskStatus(row.status),
    type: asTaskType(row.type),
    estimateMinutes: row.estimateMinutes,
    primarySkillId: row.primarySkillId,
    extraSkillIds,
    notes: row.notes,
    result: row.result,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

export function mapWorklog(row: {
  id: string;
  taskId: string;
  workedOn: string;
  minutes: number;
  comment: string;
  createdAt: Date;
  updatedAt: Date;
}): Worklog {
  return {
    id: row.id,
    taskId: row.taskId,
    workedOn: calendarDate(row.workedOn),
    minutes: row.minutes,
    comment: row.comment,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

function asPullRequestLinkSource(value: string): PullRequestLinkSource {
  if (isPullRequestLinkSource(value)) {
    return value;
  }
  throw new Error(`Неизвестный источник связи pull request: ${value}`);
}

function asPullRequestGithubState(
  value: string | null,
): PullRequestGithubState | null {
  if (value === null) {
    return null;
  }
  if (isPullRequestGithubState(value)) {
    return value;
  }
  throw new Error(`Неизвестное состояние pull request: ${value}`);
}

export function mapPullRequest(row: {
  id: string;
  taskId: string;
  owner: string;
  repo: string;
  number: number;
  url: string | null;
  title: string | null;
  linkSource: string;
  githubState: string | null;
  headRef: string | null;
  createdAt: Date;
  updatedAt: Date;
}): PullRequest {
  return {
    id: row.id,
    taskId: row.taskId,
    owner: row.owner,
    repo: row.repo,
    number: row.number,
    url: row.url,
    title: row.title,
    linkSource: asPullRequestLinkSource(row.linkSource),
    githubState: asPullRequestGithubState(row.githubState),
    headRef: row.headRef,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

export function mapAssessment(row: {
  id: string;
  assessedOn: string;
  kind: string;
  cadence: string;
  prompt: string;
  outcome: string;
  evidence: string;
  taskId: string | null;
  createdAt: Date;
}): Assessment {
  return {
    id: row.id,
    assessedOn: calendarDate(row.assessedOn),
    kind: asAssessmentKind(row.kind),
    cadence: asAssessmentCadence(row.cadence),
    prompt: row.prompt,
    outcome: row.outcome,
    evidence: row.evidence,
    taskId: row.taskId,
    createdAt: row.createdAt,
  };
}

export function mapAssessmentResult(row: {
  id: string;
  assessmentId: string;
  skillId: string;
  score: number;
}): AssessmentResult {
  return {
    id: row.id,
    assessmentId: row.assessmentId,
    skillId: row.skillId,
    score: asSkillScore(row.score),
  };
}
