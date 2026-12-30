import { parse as parseYaml } from "yaml";
import {
  isAssessmentCadence,
  isAssessmentKind,
  type AssessmentCadence,
  type AssessmentKind,
} from "../../domain/assessment";
import { calendarDate, isCalendarDate } from "../../domain/calendar-date";
import { ValidationError } from "../../domain/errors";
import { isGrade, isSkillScore, type Grade, type SkillScore } from "../../domain/grade";
import {
  isTaskStatus,
  isTaskType,
  normalizeTaskKey,
  type TaskStatus,
  type TaskType,
} from "../../domain/task";

export type YamlPlan = {
  startsOn?: string;
  endsOn?: string;
  timeZone?: string;
  startGrade?: Grade;
  targetGrade?: Grade;
  totalBudgetMinutes?: number;
};

export type YamlMonth = {
  year: number;
  month: number;
  topic?: string;
  budgetMinutes?: number;
};

export type YamlSkill = {
  name: string;
  startScore?: SkillScore;
  targetScore?: SkillScore;
  budgetMinutes?: number;
};

export type YamlWorklog = {
  workedOn: string;
  minutes: number;
  comment?: string;
};

export type YamlPullRequest = {
  owner: string;
  repo: string;
  number: number;
  url?: string;
  title?: string;
};

export type YamlTask = {
  key?: string;
  title: string;
  plannedOn: string;
  estimateMinutes: number;
  status?: TaskStatus;
  type?: TaskType;
  description?: string;
  acceptanceCriteria?: string;
  primarySkill?: string;
  extraSkills?: string[];
  notes?: string;
  result?: string;
  worklogs?: YamlWorklog[];
  pullRequests?: YamlPullRequest[];
};

export type YamlAssessmentResult = {
  skill: string;
  score: SkillScore;
};

export type YamlAssessment = {
  assessedOn: string;
  kind: AssessmentKind;
  cadence?: AssessmentCadence;
  prompt: string;
  outcome?: string;
  evidence?: string;
  taskKey?: string;
  results: YamlAssessmentResult[];
};

export type TrackerYamlDocument = {
  demo?: boolean;
  plan?: YamlPlan;
  months?: YamlMonth[];
  skills?: YamlSkill[];
  tasks?: YamlTask[];
  assessments?: YamlAssessment[];
};

function asRecord(value: unknown, label: string): Record<string, unknown> {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    throw new ValidationError(`${label} должен быть объектом`);
  }
  return value as Record<string, unknown>;
}

function optionalString(value: unknown, label: string): string | undefined {
  if (value === undefined || value === null) {
    return undefined;
  }
  if (typeof value !== "string") {
    throw new ValidationError(`${label} должен быть строкой`);
  }
  return value;
}

function requiredString(value: unknown, label: string): string {
  const text = optionalString(value, label)?.trim() ?? "";
  if (text === "") {
    throw new ValidationError(`${label} обязателен`);
  }
  return text;
}

function optionalInt(value: unknown, label: string): number | undefined {
  if (value === undefined || value === null) {
    return undefined;
  }
  if (typeof value !== "number" || !Number.isInteger(value)) {
    throw new ValidationError(`${label} должен быть целым числом`);
  }
  return value;
}

function requiredInt(value: unknown, label: string): number {
  const parsed = optionalInt(value, label);
  if (parsed === undefined) {
    throw new ValidationError(`${label} обязателен`);
  }
  return parsed;
}

function readDate(value: unknown, label: string): string {
  const text = requiredString(value, label);
  if (!isCalendarDate(text)) {
    throw new ValidationError(`${label} должна быть календарной датой YYYY-MM-DD`);
  }
  return calendarDate(text);
}

function readGrade(value: unknown, label: string): Grade | undefined {
  if (value === undefined || value === null) {
    return undefined;
  }
  const text = requiredString(value, label);
  if (!isGrade(text)) {
    throw new ValidationError(`${label}: неизвестный грейд ${text}`);
  }
  return text;
}

function readScore(value: unknown, label: string): SkillScore {
  const score = requiredInt(value, label);
  if (!isSkillScore(score)) {
    throw new ValidationError(`${label} должен быть целым числом от 1 до 7`);
  }
  return score;
}

function readPlan(value: unknown): YamlPlan | undefined {
  if (value === undefined || value === null) {
    return undefined;
  }
  const row = asRecord(value, "plan");
  return {
    startsOn:
      row["startsOn"] === undefined
        ? undefined
        : readDate(row["startsOn"], "plan.startsOn"),
    endsOn:
      row["endsOn"] === undefined ? undefined : readDate(row["endsOn"], "plan.endsOn"),
    timeZone: optionalString(row["timeZone"], "plan.timeZone"),
    startGrade: readGrade(row["startGrade"], "plan.startGrade"),
    targetGrade: readGrade(row["targetGrade"], "plan.targetGrade"),
    totalBudgetMinutes: optionalInt(
      row["totalBudgetMinutes"],
      "plan.totalBudgetMinutes",
    ),
  };
}

function readMonths(value: unknown): YamlMonth[] | undefined {
  if (value === undefined || value === null) {
    return undefined;
  }
  if (!Array.isArray(value)) {
    throw new ValidationError("months должен быть списком");
  }
  return value.map((item, index) => {
    const row = asRecord(item, `months[${index}]`);
    const month = requiredInt(row["month"], `months[${index}].month`);
    if (month < 1 || month > 12) {
      throw new ValidationError(`months[${index}].month должен быть от 1 до 12`);
    }
    return {
      year: requiredInt(row["year"], `months[${index}].year`),
      month,
      topic: optionalString(row["topic"], `months[${index}].topic`),
      budgetMinutes: optionalInt(
        row["budgetMinutes"],
        `months[${index}].budgetMinutes`,
      ),
    };
  });
}

function readSkills(value: unknown): YamlSkill[] | undefined {
  if (value === undefined || value === null) {
    return undefined;
  }
  if (!Array.isArray(value)) {
    throw new ValidationError("skills должен быть списком");
  }
  return value.map((item, index) => {
    const row = asRecord(item, `skills[${index}]`);
    return {
      name: requiredString(row["name"], `skills[${index}].name`),
      startScore:
        row["startScore"] === undefined
          ? undefined
          : readScore(row["startScore"], `skills[${index}].startScore`),
      targetScore:
        row["targetScore"] === undefined
          ? undefined
          : readScore(row["targetScore"], `skills[${index}].targetScore`),
      budgetMinutes: optionalInt(
        row["budgetMinutes"],
        `skills[${index}].budgetMinutes`,
      ),
    };
  });
}

function readWorklogs(value: unknown, label: string): YamlWorklog[] | undefined {
  if (value === undefined || value === null) {
    return undefined;
  }
  if (!Array.isArray(value)) {
    throw new ValidationError(`${label} должен быть списком`);
  }
  return value.map((item, index) => {
    const row = asRecord(item, `${label}[${index}]`);
    const minutes = requiredInt(row["minutes"], `${label}[${index}].minutes`);
    if (minutes <= 0) {
      throw new ValidationError(`${label}[${index}].minutes должна быть положительной`);
    }
    return {
      workedOn: readDate(row["workedOn"], `${label}[${index}].workedOn`),
      minutes,
      comment: optionalString(row["comment"], `${label}[${index}].comment`),
    };
  });
}

function readPullRequests(
  value: unknown,
  label: string,
): YamlPullRequest[] | undefined {
  if (value === undefined || value === null) {
    return undefined;
  }
  if (!Array.isArray(value)) {
    throw new ValidationError(`${label} должен быть списком`);
  }
  return value.map((item, index) => {
    const row = asRecord(item, `${label}[${index}]`);
    const number = requiredInt(row["number"], `${label}[${index}].number`);
    if (number <= 0) {
      throw new ValidationError(`${label}[${index}].number должен быть положительным`);
    }
    return {
      owner: requiredString(row["owner"], `${label}[${index}].owner`),
      repo: requiredString(row["repo"], `${label}[${index}].repo`),
      number,
      url: optionalString(row["url"], `${label}[${index}].url`),
      title: optionalString(row["title"], `${label}[${index}].title`),
    };
  });
}

function readTasks(value: unknown): YamlTask[] | undefined {
  if (value === undefined || value === null) {
    return undefined;
  }
  if (!Array.isArray(value)) {
    throw new ValidationError("tasks должен быть списком");
  }
  return value.map((item, index) => {
    const row = asRecord(item, `tasks[${index}]`);
    const statusRaw = optionalString(row["status"], `tasks[${index}].status`);
    if (statusRaw !== undefined && !isTaskStatus(statusRaw)) {
      throw new ValidationError(`tasks[${index}].status неизвестен: ${statusRaw}`);
    }
    const typeRaw = optionalString(row["type"], `tasks[${index}].type`);
    if (typeRaw !== undefined && !isTaskType(typeRaw)) {
      throw new ValidationError(`tasks[${index}].type неизвестен: ${typeRaw}`);
    }
    const extra = row["extraSkills"];
    if (extra !== undefined && extra !== null && !Array.isArray(extra)) {
      throw new ValidationError(`tasks[${index}].extraSkills должен быть списком`);
    }
    const keyRaw = optionalString(row["key"], `tasks[${index}].key`);
    return {
      key: keyRaw ? normalizeTaskKey(keyRaw) : undefined,
      title: requiredString(row["title"], `tasks[${index}].title`),
      plannedOn: readDate(row["plannedOn"], `tasks[${index}].plannedOn`),
      estimateMinutes: requiredInt(
        row["estimateMinutes"],
        `tasks[${index}].estimateMinutes`,
      ),
      status: statusRaw,
      type: typeRaw,
      description: optionalString(row["description"], `tasks[${index}].description`),
      acceptanceCriteria: optionalString(
        row["acceptanceCriteria"],
        `tasks[${index}].acceptanceCriteria`,
      ),
      primarySkill: optionalString(
        row["primarySkill"],
        `tasks[${index}].primarySkill`,
      ),
      extraSkills: Array.isArray(extra)
        ? extra.map((skill, skillIndex) =>
            requiredString(skill, `tasks[${index}].extraSkills[${skillIndex}]`),
          )
        : undefined,
      notes: optionalString(row["notes"], `tasks[${index}].notes`),
      result: optionalString(row["result"], `tasks[${index}].result`),
      worklogs: readWorklogs(row["worklogs"], `tasks[${index}].worklogs`),
      pullRequests: readPullRequests(
        row["pullRequests"],
        `tasks[${index}].pullRequests`,
      ),
    };
  });
}

function readAssessments(value: unknown): YamlAssessment[] | undefined {
  if (value === undefined || value === null) {
    return undefined;
  }
  if (!Array.isArray(value)) {
    throw new ValidationError("assessments должен быть списком");
  }
  return value.map((item, index) => {
    const row = asRecord(item, `assessments[${index}]`);
    const kind = requiredString(row["kind"], `assessments[${index}].kind`);
    if (!isAssessmentKind(kind)) {
      throw new ValidationError(`assessments[${index}].kind неизвестен: ${kind}`);
    }
    const cadenceRaw = optionalString(row["cadence"], `assessments[${index}].cadence`);
    if (cadenceRaw !== undefined && !isAssessmentCadence(cadenceRaw)) {
      throw new ValidationError(
        `assessments[${index}].cadence неизвестен: ${cadenceRaw}`,
      );
    }
    const resultsRaw = row["results"];
    if (
      resultsRaw !== undefined &&
      resultsRaw !== null &&
      !Array.isArray(resultsRaw)
    ) {
      throw new ValidationError(`assessments[${index}].results должен быть списком`);
    }
    const results = Array.isArray(resultsRaw)
      ? resultsRaw.map((result, resultIndex) => {
          const resultRow = asRecord(
            result,
            `assessments[${index}].results[${resultIndex}]`,
          );
          return {
            skill: requiredString(
              resultRow["skill"],
              `assessments[${index}].results[${resultIndex}].skill`,
            ),
            score: readScore(
              resultRow["score"],
              `assessments[${index}].results[${resultIndex}].score`,
            ),
          };
        })
      : [];
    const outcome = optionalString(row["outcome"], `assessments[${index}].outcome`);
    const evidence = optionalString(row["evidence"], `assessments[${index}].evidence`);
    if (results.length === 0) {
      const outcomeText = (outcome ?? "").trim();
      const evidenceText = (evidence ?? "").trim();
      if (outcomeText !== "" || evidenceText !== "") {
        throw new ValidationError(
          `assessments[${index}]: будущая проверка не содержит результат`,
        );
      }
    }
    const taskKeyRaw = optionalString(row["taskKey"], `assessments[${index}].taskKey`);
    return {
      assessedOn: readDate(row["assessedOn"], `assessments[${index}].assessedOn`),
      kind,
      cadence: cadenceRaw,
      prompt: requiredString(row["prompt"], `assessments[${index}].prompt`),
      outcome,
      evidence,
      taskKey: taskKeyRaw ? normalizeTaskKey(taskKeyRaw) : undefined,
      results,
    };
  });
}

export function parseTrackerYaml(source: string): TrackerYamlDocument {
  let raw: unknown;
  try {
    raw = parseYaml(source);
  } catch (error) {
    const message = error instanceof Error ? error.message : "некорректный YAML";
    throw new ValidationError(`Не удалось разобрать YAML: ${message}`);
  }
  if (raw === null || raw === undefined) {
    return {};
  }
  const root = asRecord(raw, "корень YAML");
  const demo = root["demo"];
  if (demo !== undefined && typeof demo !== "boolean") {
    throw new ValidationError("demo должен быть true или false");
  }
  return {
    demo: demo === true,
    plan: readPlan(root["plan"]),
    months: readMonths(root["months"]),
    skills: readSkills(root["skills"]),
    tasks: readTasks(root["tasks"]),
    assessments: readAssessments(root["assessments"]),
  };
}
