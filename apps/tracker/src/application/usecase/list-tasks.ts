import type { CalendarDate } from "../../domain/calendar-date";
import type { PlanDayId } from "../../domain/ids";
import { DEFAULT_PLAN } from "../../domain/plan";
import type { Skill } from "../../domain/skill";
import type { Task, TaskStatus, TaskType } from "../../domain/task";
import type { Worklog } from "../../domain/worklog";
import type { TrackerPorts } from "./tracker-ports";

export type ListedWorklog = {
  id: string;
  workedOn: CalendarDate;
  minutes: number;
  comment: string;
};

export type ListedPullRequest = {
  id: string;
  number: number;
  owner: string;
  repo: string;
  url: string | null;
  title: string | null;
};

export type ListedTask = {
  id: string;
  key: string;
  title: string;
  description: string;
  acceptanceCriteria: string;
  status: TaskStatus;
  type: TaskType;
  estimateMinutes: number;
  plannedOn: CalendarDate;
  primarySkillId: string | null;
  primarySkillName: string | null;
  extraSkillIds: string[];
  extraSkillNames: string[];
  notes: string;
  result: string;
  worklogs: ListedWorklog[];
  pullRequests: ListedPullRequest[];
};

export type TaskList = {
  tasks: ListedTask[];
  skills: Array<{ id: string; name: string }>;
  periodStartsOn: CalendarDate;
  periodEndsOn: CalendarDate;
  defaultPlannedOn: CalendarDate;
};

export type TaskListItem = {
  id: string;
  key: string;
  title: string;
  status: TaskStatus;
  type: TaskType;
  estimateMinutes: number;
  plannedOn: CalendarDate;
  primarySkillId: string | null;
  primarySkillName: string | null;
  extraSkillIds: string[];
  extraSkillNames: string[];
  pullRequests: ListedPullRequest[];
};

export type TaskListRows = {
  tasks: TaskListItem[];
  skills: Array<{ id: string; name: string }>;
  periodStartsOn: CalendarDate;
  periodEndsOn: CalendarDate;
  defaultPlannedOn: CalendarDate;
};

export async function listTasks(ports: TrackerPorts): Promise<TaskList> {
  const plan = await ports.plans.findFirst();
  const periodStartsOn = plan?.startsOn ?? DEFAULT_PLAN.startsOn;
  const periodEndsOn = plan?.endsOn ?? DEFAULT_PLAN.endsOn;
  const defaultPlannedOn = periodStartsOn;
  if (!plan) {
    return {
      tasks: [],
      skills: [],
      periodStartsOn,
      periodEndsOn,
      defaultPlannedOn,
    };
  }

  const [tasks, days, skills, pullRequests, worklogs] = await Promise.all([
    ports.tasks.list(),
    ports.planDays.listByPlan(plan.id),
    ports.skills.listByPlan(plan.id),
    ports.pullRequests.list(),
    ports.worklogs.list(),
  ]);
  const listed = listListedTasks(tasks, days, skills, pullRequests, worklogs);

  return {
    tasks: listed,
    skills: skills.map((skill) => ({ id: skill.id, name: skill.name })),
    periodStartsOn,
    periodEndsOn,
    defaultPlannedOn,
  };
}

export async function listTaskRows(ports: TrackerPorts): Promise<TaskListRows> {
  const plan = await ports.plans.findFirst();
  const periodStartsOn = plan?.startsOn ?? DEFAULT_PLAN.startsOn;
  const periodEndsOn = plan?.endsOn ?? DEFAULT_PLAN.endsOn;
  const defaultPlannedOn = periodStartsOn;
  if (!plan) {
    return {
      tasks: [],
      skills: [],
      periodStartsOn,
      periodEndsOn,
      defaultPlannedOn,
    };
  }

  const [tasks, days, skills, extraLinks, pullRequests] = await Promise.all([
    ports.tasks.listSummaries(),
    ports.planDays.listByPlan(plan.id),
    ports.skills.listByPlan(plan.id),
    ports.tasks.listExtraSkillIds(),
    ports.pullRequests.list(),
  ]);
  const extraByTask = new Map<string, string[]>();
  for (const link of extraLinks) {
    const current = extraByTask.get(link.taskId) ?? [];
    current.push(link.skillId);
    extraByTask.set(link.taskId, current);
  }
  const dayById = new Map(days.map((day) => [day.id, day.date]));
  const skillById = new Map(skills.map((skill) => [skill.id, skill]));
  const pullRequestsByTask = new Map<string, ListedPullRequest[]>();
  for (const pullRequest of pullRequests) {
    const current = pullRequestsByTask.get(pullRequest.taskId) ?? [];
    current.push({
      id: pullRequest.id,
      number: pullRequest.number,
      owner: pullRequest.owner,
      repo: pullRequest.repo,
      url: pullRequest.url,
      title: pullRequest.title,
    });
    pullRequestsByTask.set(pullRequest.taskId, current);
  }

  const listed: TaskListItem[] = [];
  for (const task of tasks) {
    const plannedOn = dayById.get(task.planDayId);
    if (!plannedOn) {
      continue;
    }
    const extraSkillIds = extraByTask.get(task.id) ?? [];
    const primary = task.primarySkillId
      ? skillById.get(task.primarySkillId)
      : undefined;
    listed.push({
      id: task.id,
      key: task.key,
      title: task.title,
      status: task.status,
      type: task.type,
      estimateMinutes: task.estimateMinutes,
      plannedOn,
      primarySkillId: task.primarySkillId,
      primarySkillName: primary?.name ?? null,
      extraSkillIds,
      extraSkillNames: extraSkillIds
        .map((id) => skillById.get(id)?.name)
        .filter((name): name is string => Boolean(name)),
      pullRequests: pullRequestsByTask.get(task.id) ?? [],
    });
  }
  listed.sort((left, right) => {
    if (left.plannedOn !== right.plannedOn) {
      return left.plannedOn < right.plannedOn ? -1 : 1;
    }
    return left.key.localeCompare(right.key);
  });

  return {
    tasks: listed,
    skills: skills.map((skill) => ({ id: skill.id, name: skill.name })),
    periodStartsOn,
    periodEndsOn,
    defaultPlannedOn,
  };
}

export async function getListedTask(
  ports: TrackerPorts,
  taskId: string,
): Promise<ListedTask | null> {
  const task = await ports.tasks.findById(taskId);
  if (!task) {
    return null;
  }
  const plan = await ports.plans.findFirst();
  if (!plan) {
    return null;
  }
  const [days, skills, worklogs, pullRequests] = await Promise.all([
    ports.planDays.listByPlan(plan.id),
    ports.skills.listByPlan(plan.id),
    ports.worklogs.listByTask(task.id),
    ports.pullRequests.listByTaskIds([task.id]),
  ]);
  const plannedOn = days.find((day) => day.id === task.planDayId)?.date;
  if (!plannedOn) {
    return null;
  }
  return toListedTask(
    task,
    plannedOn,
    new Map(skills.map((skill) => [skill.id, skill])),
    worklogs,
    pullRequests.map((pullRequest) => ({
      id: pullRequest.id,
      number: pullRequest.number,
      owner: pullRequest.owner,
      repo: pullRequest.repo,
      url: pullRequest.url,
      title: pullRequest.title,
    })),
  );
}

export async function listTasksForPlanDay(
  ports: TrackerPorts,
  planDayId: PlanDayId,
  plannedOn: CalendarDate,
  skills: Skill[],
  worklogs?: Worklog[],
): Promise<ListedTask[]> {
  const tasks = await ports.tasks.listByPlanDay(planDayId);
  const taskIds = new Set(tasks.map((task) => task.id));
  const [pullRequests, storedWorklogs] = await Promise.all([
    ports.pullRequests.listByTaskIds([...taskIds]),
    worklogs ? Promise.resolve(worklogs) : ports.worklogs.list(),
  ]);
  const dayWorklogs = storedWorklogs.filter((worklog) =>
    taskIds.has(worklog.taskId),
  );
  return listListedTasks(
    tasks,
    [{ id: planDayId, date: plannedOn }],
    skills,
    pullRequests,
    dayWorklogs,
  );
}

function listListedTasks(
  tasks: Task[],
  days: Array<{ id: string; date: CalendarDate }>,
  skills: Skill[],
  pullRequests: Array<{
    id: string;
    taskId: string;
    number: number;
    owner: string;
    repo: string;
    url: string | null;
    title: string | null;
  }>,
  worklogs: Worklog[],
): ListedTask[] {
  const dayById = new Map(days.map((day) => [day.id, day.date]));
  const skillById = new Map(skills.map((skill) => [skill.id, skill]));
  const pullRequestsByTask = new Map<string, ListedPullRequest[]>();
  for (const pullRequest of pullRequests) {
    const current = pullRequestsByTask.get(pullRequest.taskId) ?? [];
    current.push({
      id: pullRequest.id,
      number: pullRequest.number,
      owner: pullRequest.owner,
      repo: pullRequest.repo,
      url: pullRequest.url,
      title: pullRequest.title,
    });
    pullRequestsByTask.set(pullRequest.taskId, current);
  }
  const worklogsByTask = new Map<string, Worklog[]>();
  for (const worklog of worklogs) {
    const current = worklogsByTask.get(worklog.taskId) ?? [];
    current.push(worklog);
    worklogsByTask.set(worklog.taskId, current);
  }

  const listed: ListedTask[] = [];
  for (const task of tasks) {
    const plannedOn = dayById.get(task.planDayId);
    if (!plannedOn) {
      continue;
    }
    listed.push(
      toListedTask(
        task,
        plannedOn,
        skillById,
        worklogsByTask.get(task.id) ?? [],
        pullRequestsByTask.get(task.id) ?? [],
      ),
    );
  }

  listed.sort((left, right) => {
    if (left.plannedOn !== right.plannedOn) {
      return left.plannedOn < right.plannedOn ? -1 : 1;
    }
    return left.key.localeCompare(right.key);
  });
  return listed;
}

function toListedTask(
  task: Task,
  plannedOn: CalendarDate,
  skillById: Map<string, Skill>,
  worklogs: Worklog[],
  pullRequests: ListedPullRequest[],
): ListedTask {
  const primary = task.primarySkillId
    ? skillById.get(task.primarySkillId)
    : undefined;
  return {
    id: task.id,
    key: task.key,
    title: task.title,
    description: task.description,
    acceptanceCriteria: task.acceptanceCriteria,
    status: task.status,
    type: task.type,
    estimateMinutes: task.estimateMinutes,
    plannedOn,
    primarySkillId: task.primarySkillId,
    primarySkillName: primary?.name ?? null,
    extraSkillIds: task.extraSkillIds,
    extraSkillNames: task.extraSkillIds
      .map((id) => skillById.get(id)?.name)
      .filter((name): name is string => Boolean(name)),
    notes: task.notes,
    result: task.result,
    worklogs: worklogs.map((worklog) => ({
      id: worklog.id,
      workedOn: worklog.workedOn,
      minutes: worklog.minutes,
      comment: worklog.comment,
    })),
    pullRequests,
  };
}
