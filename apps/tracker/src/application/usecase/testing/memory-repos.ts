import type { Assessment, AssessmentResult } from "../../../domain/assessment";
import { UniqueConflictError } from "../../../domain/errors";
import type { Plan, PlanMonthBudget } from "../../../domain/plan";
import type { PlanDay } from "../../../domain/plan-day";
import type { PullRequest } from "../../../domain/pull-request";
import type { Skill } from "../../../domain/skill";
import {
  DEFAULT_TASK_TYPE,
  formatTaskKey,
  parseTaskKeySequence,
  type Task,
} from "../../../domain/task";
import type { Worklog } from "../../../domain/worklog";
import type {
  AssessmentRepository,
  CreateAssessmentInput,
  CreateAssessmentResultInput,
  UpdateAssessmentInput,
} from "../../../port/assessment-repository";
import type {
  CreatePlanDayInput,
  PlanDayRepository,
} from "../../../port/plan-day-repository";
import type {
  CreatePlanInput,
  PlanRepository,
  SaveMonthBudgetInput,
  UpdatePlanGradesInput,
  UpdatePlanPeriodInput,
} from "../../../port/plan-repository";
import type {
  CreatePullRequestInput,
  PullRequestRepository,
  UpdatePullRequestInput,
} from "../../../port/pull-request-repository";
import type {
  CreateSkillInput,
  SkillRepository,
  UpdateSkillInput,
} from "../../../port/skill-repository";
import type {
  CreateTaskInput,
  TaskRepository,
  TaskSummary,
  UpdateTaskInput,
} from "../../../port/task-repository";
import type {
  CreateWorklogInput,
  UpdateWorklogInput,
  WorklogRepository,
} from "../../../port/worklog-repository";
import type { TrackerPorts } from "../tracker-ports";
import { FakeGitHub } from "./fake-github";

function now(): Date {
  return new Date("2027-01-01T00:00:00.000Z");
}

export function createMemoryPorts(): TrackerPorts & {
  github: FakeGitHub;
  snapshot: () => {
    plans: Plan[];
    days: PlanDay[];
    tasks: Task[];
    worklogs: Worklog[];
    pullRequests: PullRequest[];
  };
} {
  const plans: Plan[] = [];
  const days: PlanDay[] = [];
  const tasks: Task[] = [];
  const worklogs: Worklog[] = [];
  const skills: Skill[] = [];
  const monthBudgets: PlanMonthBudget[] = [];
  const assessments: Assessment[] = [];
  const assessmentResults: AssessmentResult[] = [];
  const pullRequests: PullRequest[] = [];
  let planSeq = 1;
  let daySeq = 1;
  let taskSeq = 1;
  let keySeq = 1;
  let worklogSeq = 1;
  let skillSeq = 1;
  let budgetSeq = 1;
  let assessmentSeq = 1;
  let assessmentResultSeq = 1;
  let pullRequestSeq = 1;
  let assessmentClock = Date.parse("2027-01-01T00:00:00.000Z");

  const planRepo: PlanRepository = {
    async create(input: CreatePlanInput) {
      const plan: Plan = {
        id: `plan-${planSeq++}`,
        startsOn: input.startsOn,
        endsOn: input.endsOn,
        timeZone: input.timeZone ?? "Europe/Moscow",
        startGrade: input.startGrade,
        targetGrade: input.targetGrade,
        totalBudgetMinutes: input.totalBudgetMinutes,
        createdAt: now(),
        updatedAt: now(),
      };
      plans.push(plan);
      return plan;
    },
    async findById(id) {
      return plans.find((plan) => plan.id === id) ?? null;
    },
    async findFirst() {
      return plans[0] ?? null;
    },
    async updateGrades(id, input: UpdatePlanGradesInput) {
      const plan = plans.find((item) => item.id === id);
      if (!plan) {
        throw new Error("План не найден");
      }
      plan.startGrade = input.startGrade;
      plan.targetGrade = input.targetGrade;
      plan.updatedAt = now();
      return plan;
    },
    async updatePeriod(id, input: UpdatePlanPeriodInput) {
      const plan = plans.find((item) => item.id === id);
      if (!plan) {
        throw new Error("План не найден");
      }
      plan.endsOn = input.endsOn;
      plan.totalBudgetMinutes = input.totalBudgetMinutes;
      plan.updatedAt = now();
      return plan;
    },
    async saveMonthBudget(input: SaveMonthBudgetInput) {
      const existing = monthBudgets.find(
        (budget) =>
          budget.planId === input.planId &&
          budget.year === input.year &&
          budget.month === input.month,
      );
      if (existing) {
        existing.budgetMinutes = input.budgetMinutes;
        if (input.topic !== undefined) {
          existing.topic = input.topic;
        }
        return existing;
      }
      const created: PlanMonthBudget = {
        id: `budget-${budgetSeq++}`,
        planId: input.planId,
        year: input.year,
        month: input.month,
        topic: input.topic ?? "",
        budgetMinutes: input.budgetMinutes,
      };
      monthBudgets.push(created);
      return created;
    },
    async listMonthBudgets(planId) {
      return monthBudgets.filter((budget) => budget.planId === planId);
    },
  };

  const planDayRepo: PlanDayRepository = {
    async create(input: CreatePlanDayInput) {
      if (
        days.some(
          (day) => day.planId === input.planId && day.date === input.date,
        )
      ) {
        throw new UniqueConflictError("PlanDay", "Нарушена уникальность: PlanDay");
      }
      const day: PlanDay = {
        id: `day-${daySeq++}`,
        planId: input.planId,
        date: input.date,
      };
      days.push(day);
      return day;
    },
    async findById(id) {
      return days.find((day) => day.id === id) ?? null;
    },
    async findByPlanAndDate(planId, date) {
      return (
        days.find((day) => day.planId === planId && day.date === date) ?? null
      );
    },
    async listByPlan(planId) {
      return days.filter((day) => day.planId === planId);
    },
  };

  const taskRepo: TaskRepository = {
    async create(input: CreateTaskInput) {
      let key = formatTaskKey(keySeq);
      if (input.key) {
        const sequence = parseTaskKeySequence(input.key);
        key = formatTaskKey(sequence);
        if (tasks.some((task) => task.key === key)) {
          throw new UniqueConflictError("Task", "Нарушена уникальность: Task");
        }
        if (sequence >= keySeq) {
          keySeq = sequence + 1;
        }
      } else {
        keySeq += 1;
      }
      const task: Task = {
        id: `task-${taskSeq++}`,
        planDayId: input.planDayId,
        key,
        title: input.title,
        description: input.description ?? "",
        acceptanceCriteria: input.acceptanceCriteria ?? "",
        status: input.status ?? "planned",
        type: input.type ?? DEFAULT_TASK_TYPE,
        estimateMinutes: input.estimateMinutes,
        primarySkillId: input.primarySkillId ?? null,
        extraSkillIds: input.extraSkillIds ?? [],
        notes: input.notes ?? "",
        result: input.result ?? "",
        createdAt: now(),
        updatedAt: now(),
      };
      tasks.push(task);
      return task;
    },
    async findById(id) {
      return tasks.find((task) => task.id === id) ?? null;
    },
    async findByKey(key) {
      return tasks.find((task) => task.key === key) ?? null;
    },
    async list() {
      return [...tasks];
    },
    async listSummaries() {
      return tasks.map(
        (task): TaskSummary => ({
          id: task.id,
          planDayId: task.planDayId,
          key: task.key,
          title: task.title,
          status: task.status,
          type: task.type,
          estimateMinutes: task.estimateMinutes,
          primarySkillId: task.primarySkillId,
          extraSkillIds: [],
          result: task.result,
        }),
      );
    },
    async listExtraSkillIds() {
      return tasks.flatMap((task) =>
        task.extraSkillIds.map((skillId) => ({ taskId: task.id, skillId })),
      );
    },
    async existsTitleOnPlanDay(planDayId, title) {
      return tasks.some(
        (task) => task.planDayId === planDayId && task.title === title,
      );
    },
    async listByPlanDay(planDayId) {
      return tasks.filter((task) => task.planDayId === planDayId);
    },
    async update(id, input: UpdateTaskInput) {
      const task = tasks.find((item) => item.id === id);
      if (!task) {
        throw new Error("Задача не найдена");
      }
      if (input.planDayId !== undefined) task.planDayId = input.planDayId;
      if (input.title !== undefined) task.title = input.title;
      if (input.description !== undefined) task.description = input.description;
      if (input.acceptanceCriteria !== undefined) {
        task.acceptanceCriteria = input.acceptanceCriteria;
      }
      if (input.status !== undefined) task.status = input.status;
      if (input.type !== undefined) task.type = input.type;
      if (input.estimateMinutes !== undefined) {
        task.estimateMinutes = input.estimateMinutes;
      }
      if (input.primarySkillId !== undefined) {
        task.primarySkillId = input.primarySkillId;
      }
      if (input.extraSkillIds !== undefined) {
        task.extraSkillIds = input.extraSkillIds;
      }
      if (input.notes !== undefined) task.notes = input.notes;
      if (input.result !== undefined) task.result = input.result;
      task.updatedAt = now();
      return task;
    },
    async delete(id) {
      const index = tasks.findIndex((task) => task.id === id);
      if (index >= 0) {
        tasks.splice(index, 1);
      }
      for (let i = worklogs.length - 1; i >= 0; i -= 1) {
        if (worklogs[i]?.taskId === id) {
          worklogs.splice(i, 1);
        }
      }
    },
  };

  const worklogRepo: WorklogRepository = {
    async create(input: CreateWorklogInput) {
      const worklog: Worklog = {
        id: `worklog-${worklogSeq++}`,
        taskId: input.taskId,
        workedOn: input.workedOn,
        minutes: input.minutes,
        comment: input.comment ?? "",
        createdAt: now(),
        updatedAt: now(),
      };
      worklogs.push(worklog);
      return worklog;
    },
    async findById(id) {
      return worklogs.find((worklog) => worklog.id === id) ?? null;
    },
    async listByTask(taskId) {
      return worklogs.filter((worklog) => worklog.taskId === taskId);
    },
    async list() {
      return [...worklogs];
    },
    async update(id, input: UpdateWorklogInput) {
      const worklog = worklogs.find((item) => item.id === id);
      if (!worklog) {
        throw new Error("Запись времени не найдена");
      }
      if (input.workedOn !== undefined) worklog.workedOn = input.workedOn;
      if (input.minutes !== undefined) worklog.minutes = input.minutes;
      if (input.comment !== undefined) worklog.comment = input.comment;
      worklog.updatedAt = now();
      return worklog;
    },
    async delete(id) {
      const index = worklogs.findIndex((worklog) => worklog.id === id);
      if (index >= 0) {
        worklogs.splice(index, 1);
      }
    },
  };

  const skillRepo: SkillRepository = {
    async create(input: CreateSkillInput) {
      const skill: Skill = {
        id: `skill-${skillSeq++}`,
        planId: input.planId,
        name: input.name,
        startScore: input.startScore,
        targetScore: input.targetScore,
        budgetMinutes: input.budgetMinutes,
      };
      skills.push(skill);
      return skill;
    },
    async findById(id) {
      return skills.find((skill) => skill.id === id) ?? null;
    },
    async listByPlan(planId) {
      return skills.filter((skill) => skill.planId === planId);
    },
    async update(id, input: UpdateSkillInput) {
      const skill = skills.find((item) => item.id === id);
      if (!skill) {
        throw new Error("Навык не найден");
      }
      if (input.name !== undefined) skill.name = input.name;
      if (input.startScore !== undefined) skill.startScore = input.startScore;
      if (input.targetScore !== undefined) skill.targetScore = input.targetScore;
      if (input.budgetMinutes !== undefined) {
        skill.budgetMinutes = input.budgetMinutes;
      }
      return skill;
    },
  };

  const assessmentRepo: AssessmentRepository = {
    async create(input: CreateAssessmentInput) {
      const assessment: Assessment = {
        id: `assessment-${assessmentSeq++}`,
        assessedOn: input.assessedOn,
        kind: input.kind,
        cadence: input.cadence ?? "adhoc",
        prompt: input.prompt,
        outcome: input.outcome ?? "",
        evidence: input.evidence ?? "",
        taskId: input.taskId ?? null,
        createdAt: new Date(assessmentClock++),
      };
      assessments.push(assessment);
      const results: AssessmentResult[] = [];
      for (const result of input.results) {
        const stored: AssessmentResult = {
          id: `assessment-result-${assessmentResultSeq++}`,
          assessmentId: assessment.id,
          skillId: result.skillId,
          score: result.score,
        };
        assessmentResults.push(stored);
        results.push(stored);
      }
      return { assessment, results };
    },
    async findById(id) {
      return assessments.find((assessment) => assessment.id === id) ?? null;
    },
    async list() {
      return [...assessments];
    },
    async listResults(assessmentId) {
      return assessmentResults.filter(
        (result) => result.assessmentId === assessmentId,
      );
    },
    async listAllResults() {
      return [...assessmentResults];
    },
    async update(id, input: UpdateAssessmentInput) {
      const assessment = assessments.find((item) => item.id === id);
      if (!assessment) {
        throw new Error("Проверка не найдена");
      }
      if (input.assessedOn !== undefined) assessment.assessedOn = input.assessedOn;
      if (input.kind !== undefined) assessment.kind = input.kind;
      if (input.cadence !== undefined) assessment.cadence = input.cadence;
      if (input.prompt !== undefined) assessment.prompt = input.prompt;
      if (input.outcome !== undefined) assessment.outcome = input.outcome;
      if (input.evidence !== undefined) assessment.evidence = input.evidence;
      if (input.taskId !== undefined) assessment.taskId = input.taskId;
      return assessment;
    },
    async replaceResults(
      assessmentId,
      results: CreateAssessmentResultInput[],
    ) {
      for (let i = assessmentResults.length - 1; i >= 0; i -= 1) {
        if (assessmentResults[i]?.assessmentId === assessmentId) {
          assessmentResults.splice(i, 1);
        }
      }
      const stored: AssessmentResult[] = [];
      for (const result of results) {
        const row: AssessmentResult = {
          id: `assessment-result-${assessmentResultSeq++}`,
          assessmentId,
          skillId: result.skillId,
          score: result.score,
        };
        assessmentResults.push(row);
        stored.push(row);
      }
      return stored;
    },
  };

  const pullRequestRepo: PullRequestRepository = {
    async create(input: CreatePullRequestInput) {
      if (
        pullRequests.some(
          (item) =>
            item.owner === input.owner &&
            item.repo === input.repo &&
            item.number === input.number,
        )
      ) {
        throw new UniqueConflictError(
          "PullRequest",
          "Нарушена уникальность: PullRequest",
        );
      }
      const pullRequest: PullRequest = {
        id: `pr-${pullRequestSeq++}`,
        taskId: input.taskId,
        owner: input.owner,
        repo: input.repo,
        number: input.number,
        url: input.url ?? null,
        title: input.title ?? null,
        linkSource: input.linkSource ?? "manual",
        githubState: input.githubState ?? null,
        headRef: input.headRef ?? null,
        createdAt: now(),
        updatedAt: now(),
      };
      pullRequests.push(pullRequest);
      return pullRequest;
    },
    async findById(id) {
      return pullRequests.find((item) => item.id === id) ?? null;
    },
    async findByOwnerRepoNumber(owner, repo, number) {
      return (
        pullRequests.find(
          (item) =>
            item.owner === owner && item.repo === repo && item.number === number,
        ) ?? null
      );
    },
    async list() {
      return [...pullRequests];
    },
    async listByTaskIds(taskIds) {
      const ids = new Set(taskIds);
      return pullRequests.filter((item) => ids.has(item.taskId));
    },
    async update(id, input: UpdatePullRequestInput) {
      const index = pullRequests.findIndex((item) => item.id === id);
      const current = pullRequests[index];
      if (index < 0 || !current) {
        throw new Error("Pull request не найден");
      }
      const updated: PullRequest = {
        ...current,
        taskId: input.taskId ?? current.taskId,
        url: input.url === undefined ? current.url : input.url,
        title: input.title === undefined ? current.title : input.title,
        linkSource: input.linkSource ?? current.linkSource,
        githubState:
          input.githubState === undefined
            ? current.githubState
            : input.githubState,
        headRef: input.headRef === undefined ? current.headRef : input.headRef,
        updatedAt: now(),
      };
      pullRequests[index] = updated;
      return updated;
    },
    async delete(id) {
      const index = pullRequests.findIndex((item) => item.id === id);
      if (index >= 0) {
        pullRequests.splice(index, 1);
      }
    },
  };

  const github = new FakeGitHub();

  return {
    plans: planRepo,
    planDays: planDayRepo,
    tasks: taskRepo,
    worklogs: worklogRepo,
    skills: skillRepo,
    assessments: assessmentRepo,
    pullRequests: pullRequestRepo,
    github,
    snapshot: () => ({ plans, days, tasks, worklogs, pullRequests }),
  };
}
