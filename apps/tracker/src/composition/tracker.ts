import { cache } from "react";
import { systemClock } from "../adapter/clock/system-clock";
import {
  GitHubPullRequestAdapter,
  readGitHubAdapterConfig,
} from "../adapter/github";
import { createPrismaRepositories } from "../adapter/prisma";
import { db } from "../prisma/db";
import type { TrackerPorts } from "../application/usecase/tracker-ports";
import type { Clock } from "../port/clock";

function createPorts(): TrackerPorts {
  const repos = createPrismaRepositories(db);
  return {
    plans: repos.plans,
    planDays: repos.planDays,
    tasks: repos.tasks,
    worklogs: repos.worklogs,
    skills: repos.skills,
    assessments: repos.assessments,
    pullRequests: repos.pullRequests,
    github: new GitHubPullRequestAdapter(readGitHubAdapterConfig()),
  };
}

export const trackerPorts = cache(createPorts);

export function trackerClock(): Clock {
  return systemClock;
}
