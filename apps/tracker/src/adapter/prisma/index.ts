import type { TrackerDb } from "../../prisma/db";
import { PrismaAssessmentRepository } from "./assessment-repository";
import { PrismaPlanDayRepository } from "./plan-day-repository";
import { PrismaPlanRepository } from "./plan-repository";
import { PrismaPullRequestRepository } from "./pull-request-repository";
import { PrismaSkillRepository } from "./skill-repository";
import { PrismaTaskKeyIssuer, PrismaTaskRepository } from "./task-repository";
import { PrismaWorklogRepository } from "./worklog-repository";

export function createPrismaRepositories(db: TrackerDb) {
  return {
    plans: new PrismaPlanRepository(db),
    planDays: new PrismaPlanDayRepository(db),
    tasks: new PrismaTaskRepository(db),
    taskKeys: new PrismaTaskKeyIssuer(db),
    worklogs: new PrismaWorklogRepository(db),
    pullRequests: new PrismaPullRequestRepository(db),
    skills: new PrismaSkillRepository(db),
    assessments: new PrismaAssessmentRepository(db),
  };
}

export { PrismaAssessmentRepository } from "./assessment-repository";
export { PrismaPlanDayRepository } from "./plan-day-repository";
export { PrismaPlanRepository } from "./plan-repository";
export { PrismaPullRequestRepository } from "./pull-request-repository";
export { PrismaSkillRepository } from "./skill-repository";
export { PrismaTaskKeyIssuer, PrismaTaskRepository } from "./task-repository";
export { PrismaWorklogRepository } from "./worklog-repository";
