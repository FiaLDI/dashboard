import type { CalendarDate } from "../../domain/calendar-date";
import type { AssessmentCadence, AssessmentKind } from "../../domain/assessment";
import type { Grade } from "../../domain/grade";
import type { BoardAssessment, BoardDay, BoardSkill } from "./load-board";
import type { ListedTask, TaskListItem } from "./list-tasks";

export type ScreenStatus = "empty" | "ready";

export type ShellContext = {
  profileName: string;
  profileRole: string;
  profileInitials: string;
  periodLabel: string;
  interfaceDate: CalendarDate;
  interfaceDateLabel: string;
  periodStartsOn: CalendarDate;
  periodEndsOn: CalendarDate;
  demoPresent: boolean;
  demoDate: CalendarDate;
};

export type OverviewScreen = {
  status: ScreenStatus;
  title: string;
  subtitle: string;
  emptyPlan: string;
  emptyWeek: string;
  emptyDay: string;
  emptySkills: string;
  emptyCheck: string;
  selectedDate: CalendarDate;
  periodStartsOn: CalendarDate;
  periodEndsOn: CalendarDate;
  startGradeLabel: string;
  targetGradeLabel: string;
  periodLabel: string;
  budgetPercent: number;
  budgetPercentLabel: string;
  budgetSpentLabel: string;
  budgetTotalLabel: string;
  budgetOverrun: boolean;
  week: BoardDay[];
  weekTitle: string;
  weekPlanLabel: string;
  weekFactLabel: string;
  dayTasks: ListedTask[];
  dayDoneCount: number;
  dayTaskCount: number;
  skills: BoardSkill[];
  nearestAssessment: BoardAssessment | null;
  listedSkills: Array<{ id: string; name: string }>;
};

export type PlanMonthCard = {
  year: number;
  month: number;
  label: string;
  topic: string;
  budgetMinutes: number;
  budgetHours: number;
  budgetRestMinutes: number;
  budgetLabel: string;
  factMinutes: number;
  factLabel: string;
  taskCount: number;
  percent: number;
  overrun: boolean;
  calendarDate: CalendarDate;
};

export type PlanSkillBudget = {
  id: string;
  name: string;
  budgetMinutes: number;
  budgetHours: number;
  budgetRestMinutes: number;
  budgetLabel: string;
};

export type PlanScreen = {
  status: ScreenStatus;
  title: string;
  subtitle: string;
  empty: string;
  startGrade: Grade;
  targetGrade: Grade;
  startGradeLabel: string;
  targetGradeLabel: string;
  totalBudgetMinutes: number;
  totalBudgetLabel: string;
  monthBudgetSumLabel: string;
  skillBudgetSumLabel: string;
  months: PlanMonthCard[];
  skills: PlanSkillBudget[];
};

export type CalendarScreen = {
  status: ScreenStatus;
  title: string;
  subtitle: string;
  emptyCalendar: string;
  emptyDay: string;
  selectedDate: CalendarDate;
  periodStartsOn: CalendarDate;
  periodEndsOn: CalendarDate;
  week: BoardDay[];
  weekTitle: string;
  monthDays: BoardDay[];
  monthPad: number;
  monthLabel: string;
  canGoPrevMonth: boolean;
  canGoNextMonth: boolean;
  prevMonthDate: CalendarDate | null;
  nextMonthDate: CalendarDate | null;
  dayTasks: ListedTask[];
  dayDoneCount: number;
  dayTaskCount: number;
  dayPlanLabel: string;
  dayFactLabel: string;
  listedSkills: Array<{ id: string; name: string }>;
};

export type TasksScreen = {
  status: ScreenStatus;
  title: string;
  subtitle: string;
  empty: string;
  searchPlaceholder: string;
  tasks: TaskListItem[];
  skills: Array<{ id: string; name: string }>;
  periodStartsOn: CalendarDate;
  periodEndsOn: CalendarDate;
  defaultPlannedOn: CalendarDate;
};

export type SkillHistoryItem = {
  assessmentId: string;
  assessedOn: CalendarDate;
  prompt: string;
  outcome: string;
  evidence: string;
  score: number;
  scoreLabel: string;
  taskKey: string | null;
};

export type SkillRelatedTask = {
  id: string;
  key: string;
  title: string;
  plannedOn: CalendarDate;
  result: string;
};

export type SkillCard = {
  id: string;
  name: string;
  startScore: number;
  startLabel: string;
  currentScore: number;
  currentLabel: string;
  targetScore: number;
  targetLabel: string;
  budgetLabel: string;
  color: string;
  icon: BoardSkill["icon"];
  history: SkillHistoryItem[];
  tasks: SkillRelatedTask[];
};

export type SkillsScreen = {
  status: ScreenStatus;
  title: string;
  subtitle: string;
  emptySkills: string;
  emptyHistory: string;
  emptyTasks: string;
  selectedSkillId: string | null;
  skills: SkillCard[];
};

export type AssessmentHistoryItem = {
  id: string;
  assessedOn: CalendarDate;
  kind: AssessmentKind;
  kindLabel: string;
  cadence: AssessmentCadence;
  cadenceLabel: string;
  prompt: string;
  outcome: string;
  evidence: string;
  recorded: boolean;
  taskId: string | null;
  taskKey: string | null;
  results: Array<{
    skillId: string;
    skillName: string;
    score: number;
    scoreLabel: string;
  }>;
};

export type AssessmentsScreen = {
  status: ScreenStatus;
  title: string;
  subtitle: string;
  emptyHistory: string;
  emptyMonthly: string;
  emptyQuarterly: string;
  periodStartsOn: CalendarDate;
  periodEndsOn: CalendarDate;
  defaultDate: CalendarDate;
  skills: Array<{ id: string; name: string }>;
  tasks: Array<{ id: string; key: string; title: string }>;
  history: AssessmentHistoryItem[];
  monthly: AssessmentHistoryItem[];
  quarterly: AssessmentHistoryItem[];
};

export type AnalyticsBudgetSlice = {
  factMinutes: number;
  factLabel: string;
  planMinutes: number;
  planLabel: string;
  budgetMinutes: number;
  budgetLabel: string;
  percent: number;
  percentLabel: string;
  barPercent: number;
  overrun: boolean;
};

export type AnalyticsMonthRow = AnalyticsBudgetSlice & {
  year: number;
  month: number;
  label: string;
  calendarDate: CalendarDate;
};

export type AnalyticsWeekRow = {
  start: CalendarDate;
  end: CalendarDate;
  label: string;
  planMinutes: number;
  planLabel: string;
  factMinutes: number;
  factLabel: string;
};

export type AnalyticsDirectionRow = AnalyticsBudgetSlice & {
  skillId: string | null;
  name: string;
};

export type AnalyticsScreen = {
  status: ScreenStatus;
  title: string;
  subtitle: string;
  emptyDirections: string;
  emptyMonths: string;
  emptyWeeks: string;
  emptyCompletion: string;
  periodStartsOn: CalendarDate;
  periodEndsOn: CalendarDate;
  totalFactMinutes: number;
  totalFactLabel: string;
  totalPlanMinutes: number;
  totalPlanLabel: string;
  totalBudgetMinutes: number;
  totalBudgetLabel: string;
  budgetPercent: number;
  budgetPercentLabel: string;
  budgetBarPercent: number;
  budgetOverrun: boolean;
  months: AnalyticsMonthRow[];
  weeks: AnalyticsWeekRow[];
  directions: AnalyticsDirectionRow[];
  completionStatus: "ok" | "no_plan";
  completionLabel: string;
  completionPercent: number | null;
  completedMinutes: number;
  plannedMinutes: number;
  completedMinutesLabel: string;
  plannedMinutesLabel: string;
  doneTaskCount: number;
  taskCount: number;
};

export type PullRequestRegistryItem = {
  id: string;
  owner: string;
  repo: string;
  number: number;
  title: string | null;
  url: string;
  stateLabel: string;
  taskId: string;
  taskKey: string;
  taskTitle: string;
};

export type PullRequestsScreen = {
  status: ScreenStatus;
  title: string;
  subtitle: string;
  empty: string;
  note: string;
  pullRequests: PullRequestRegistryItem[];
  tasks: Array<{ id: string; key: string; title: string }>;
  defaultOwner: string;
  defaultRepo: string;
  github: {
    mode: "manual" | "ready";
    message: string;
    canSync: boolean;
  };
};
