import { createPrismaRepositories } from "../adapter/prisma";
import { createTrackerDb, type TrackerDb } from "../prisma/db";
import type { GitHubPort } from "../port/github";
import type { TrackerPorts } from "../application/usecase/tracker-ports";

const unusedGitHub: GitHubPort = {
  status() {
    return {
      mode: "manual",
      owner: null,
      repo: null,
      message: "CLI seed не вызывает GitHub.",
    };
  },
  async listPullRequests() {
    return [];
  },
};

export function cliPorts(url: string): { db: TrackerDb; ports: TrackerPorts } {
  const db = createTrackerDb(url);
  const repos = createPrismaRepositories(db);
  return {
    db,
    ports: {
      plans: repos.plans,
      planDays: repos.planDays,
      tasks: repos.tasks,
      worklogs: repos.worklogs,
      skills: repos.skills,
      assessments: repos.assessments,
      pullRequests: repos.pullRequests,
      github: unusedGitHub,
    },
  };
}
