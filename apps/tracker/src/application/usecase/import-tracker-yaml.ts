import type { TrackerYamlDocument } from "../../adapter/yaml/tracker-yaml";
import { calendarDate, isCalendarDateInRange } from "../../domain/calendar-date";
import { NotFoundError, UniqueConflictError, ValidationError } from "../../domain/errors";
import { isSkillScore } from "../../domain/grade";
import { assertPositiveMinutes } from "../../domain/minutes";
import {
  DEFAULT_TASK_TYPE,
  normalizeTaskTitle,
  type Task,
} from "../../domain/task";
import { ensurePlanDay } from "./ensure-plan-day";
import { seedOrdinary } from "./seed-ordinary";
import type { TrackerPorts } from "./tracker-ports";

export type ImportTrackerYamlResult = {
  createdTasks: number;
  skippedTasks: number;
  createdWorklogs: number;
  skippedWorklogs: number;
  createdPullRequests: number;
  skippedPullRequests: number;
  createdAssessments: number;
  skippedAssessments: number;
};

function skillIdByName(
  skills: Array<{ id: string; name: string }>,
  name: string | undefined,
): string | null {
  if (!name || name.trim() === "") {
    return null;
  }
  const skill = skills.find((item) => item.name === name);
  if (!skill) {
    throw new NotFoundError("Skill", `Навык не найден: ${name}`);
  }
  return skill.id;
}

async function findTaskForImport(
  ports: TrackerPorts,
  key: string | undefined,
  plannedOn: string,
  title: string,
): Promise<Task | null> {
  if (key) {
    return ports.tasks.findByKey(key);
  }
  const tasks = await ports.tasks.list();
  const days = await ports.planDays.listByPlan((await seedOrdinary(ports)).plan.id);
  const day = days.find((item) => item.date === plannedOn);
  if (!day) {
    return null;
  }
  return (
    tasks.find((task) => task.planDayId === day.id && task.title === title) ?? null
  );
}

/**
 * Идемпотентный импорт YAML. Существующие записи с тем же ключом
 * или естественным ключом пропускаются и не дублируются.
 * Учебные формулировки агент не подставляет: импортируется только файл пользователя.
 */
export async function importTrackerYaml(
  ports: TrackerPorts,
  document: TrackerYamlDocument,
): Promise<ImportTrackerYamlResult> {
  const seeded = await seedOrdinary(ports);
  const plan = seeded.plan;

  if (document.months) {
    for (const month of document.months) {
      const existing = (await ports.plans.listMonthBudgets(plan.id)).find(
        (item) => item.year === month.year && item.month === month.month,
      );
      if (!existing) {
        await ports.plans.saveMonthBudget({
          planId: plan.id,
          year: month.year,
          month: month.month,
          topic: month.topic ?? "",
          budgetMinutes: month.budgetMinutes ?? 0,
        });
        continue;
      }
      if (
        (month.topic !== undefined && existing.topic === "") ||
        (month.budgetMinutes !== undefined &&
          existing.budgetMinutes === 0 &&
          month.budgetMinutes > 0)
      ) {
        await ports.plans.saveMonthBudget({
          planId: plan.id,
          year: month.year,
          month: month.month,
          topic: month.topic ?? existing.topic,
          budgetMinutes: month.budgetMinutes ?? existing.budgetMinutes,
        });
      }
    }
  }

  if (document.skills) {
    const existingSkills = await ports.skills.listByPlan(plan.id);
    for (const skill of document.skills) {
      if (existingSkills.some((item) => item.name === skill.name)) {
        continue;
      }
      const startScore = skill.startScore ?? 1;
      const targetScore = skill.targetScore ?? 1;
      if (!isSkillScore(startScore) || !isSkillScore(targetScore)) {
        throw new ValidationError(`Баллы навыка ${skill.name} должны быть от 1 до 7`);
      }
      await ports.skills.create({
        planId: plan.id,
        name: skill.name,
        startScore,
        targetScore,
        budgetMinutes: skill.budgetMinutes ?? 0,
      });
    }
  }

  const result: ImportTrackerYamlResult = {
    createdTasks: 0,
    skippedTasks: 0,
    createdWorklogs: 0,
    skippedWorklogs: 0,
    createdPullRequests: 0,
    skippedPullRequests: 0,
    createdAssessments: 0,
    skippedAssessments: 0,
  };

  const skills = await ports.skills.listByPlan(plan.id);

  for (const item of document.tasks ?? []) {
    const title = normalizeTaskTitle(item.title);
    const estimateMinutes = assertPositiveMinutes(item.estimateMinutes, "Оценка");
    const plannedOn = calendarDate(item.plannedOn);
    if (!isCalendarDateInRange(plannedOn, plan.startsOn, plan.endsOn)) {
      throw new ValidationError(
        `Дата задачи должна быть в периоде плана ${plan.startsOn}…${plan.endsOn}`,
      );
    }

    let task = await findTaskForImport(ports, item.key, plannedOn, title);
    if (task) {
      result.skippedTasks += 1;
    } else {
      const { day } = await ensurePlanDay(ports, plannedOn);
      const extraSkillIds = (item.extraSkills ?? [])
        .map((name) => skillIdByName(skills, name))
        .filter((id): id is string => id !== null);
      try {
        task = await ports.tasks.create({
          planDayId: day.id,
          key: item.key,
          title,
          description: item.description ?? "",
          acceptanceCriteria: item.acceptanceCriteria ?? "",
          status: item.status ?? "planned",
          type: item.type ?? DEFAULT_TASK_TYPE,
          estimateMinutes,
          primarySkillId: skillIdByName(skills, item.primarySkill),
          extraSkillIds,
          notes: item.notes ?? "",
          result: item.result ?? "",
        });
        result.createdTasks += 1;
      } catch (error) {
        if (error instanceof UniqueConflictError && item.key) {
          task = await ports.tasks.findByKey(item.key);
          result.skippedTasks += 1;
        } else {
          throw error;
        }
      }
    }

    if (!task) {
      throw new Error(`Не удалось импортировать задачу ${item.key ?? title}`);
    }

    const existingLogs = await ports.worklogs.listByTask(task.id);
    for (const log of item.worklogs ?? []) {
      const duplicate = existingLogs.some(
        (stored) =>
          stored.workedOn === log.workedOn &&
          stored.minutes === log.minutes &&
          stored.comment === (log.comment ?? ""),
      );
      if (duplicate) {
        result.skippedWorklogs += 1;
        continue;
      }
      await ports.worklogs.create({
        taskId: task.id,
        workedOn: calendarDate(log.workedOn),
        minutes: log.minutes,
        comment: log.comment ?? "",
      });
      result.createdWorklogs += 1;
    }

    for (const pullRequest of item.pullRequests ?? []) {
      const existing = await ports.pullRequests.findByOwnerRepoNumber(
        pullRequest.owner,
        pullRequest.repo,
        pullRequest.number,
      );
      if (existing) {
        result.skippedPullRequests += 1;
        continue;
      }
      await ports.pullRequests.create({
        taskId: task.id,
        owner: pullRequest.owner,
        repo: pullRequest.repo,
        number: pullRequest.number,
        url: pullRequest.url ?? null,
        title: pullRequest.title ?? null,
        linkSource: "manual",
      });
      result.createdPullRequests += 1;
    }
  }

  const storedAssessments = await ports.assessments.list();
  for (const item of document.assessments ?? []) {
    const duplicate = storedAssessments.some(
      (assessment) =>
        assessment.assessedOn === item.assessedOn &&
        assessment.kind === item.kind &&
        assessment.prompt === item.prompt,
    );
    if (duplicate) {
      result.skippedAssessments += 1;
      continue;
    }
    if (item.results.length === 0) {
      const outcomeText = (item.outcome ?? "").trim();
      const evidenceText = (item.evidence ?? "").trim();
      if (outcomeText !== "" || evidenceText !== "") {
        throw new ValidationError("Будущая проверка не содержит результат");
      }
    }
    const task = item.taskKey ? await ports.tasks.findByKey(item.taskKey) : null;
    if (item.taskKey && !task) {
      throw new NotFoundError("Task", `Задача не найдена: ${item.taskKey}`);
    }
    const results = item.results.map((entry) => {
      const skillId = skillIdByName(skills, entry.skill);
      if (!skillId) {
        throw new NotFoundError("Skill", `Навык не найден: ${entry.skill}`);
      }
      return { skillId, score: entry.score };
    });
    const created = await ports.assessments.create({
      assessedOn: calendarDate(item.assessedOn),
      kind: item.kind,
      cadence: item.cadence ?? "adhoc",
      prompt: item.prompt,
      outcome: item.outcome ?? "",
      evidence: item.evidence ?? "",
      taskId: task?.id ?? null,
      results,
    });
    storedAssessments.push(created.assessment);
    result.createdAssessments += 1;
  }

  return result;
}
