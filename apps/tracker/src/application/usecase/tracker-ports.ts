import type { AssessmentRepository } from "../../port/assessment-repository";
import type { GitHubPort } from "../../port/github";
import type { PlanDayRepository } from "../../port/plan-day-repository";
import type { PlanRepository } from "../../port/plan-repository";
import type { PullRequestRepository } from "../../port/pull-request-repository";
import type { SkillRepository } from "../../port/skill-repository";
import type { TaskRepository } from "../../port/task-repository";
import type { WorklogRepository } from "../../port/worklog-repository";

export type TrackerPorts = {
  plans: PlanRepository;
  planDays: PlanDayRepository;
  tasks: TaskRepository;
  worklogs: WorklogRepository;
  skills: SkillRepository;
  assessments: AssessmentRepository;
  pullRequests: PullRequestRepository;
  github: GitHubPort;
};
