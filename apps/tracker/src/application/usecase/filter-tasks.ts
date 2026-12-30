import type { TaskStatus, TaskType } from "../../domain/task";
import type { ListedPullRequest } from "./list-tasks";

export type TaskSearchFields = {
  key: string;
  title: string;
  status: TaskStatus;
  type: TaskType;
  primarySkillName: string | null;
  extraSkillNames: string[];
  pullRequests: ListedPullRequest[];
};

export function filterTasks<T extends TaskSearchFields>(
  tasks: readonly T[],
  query: string,
  status: TaskStatus | "all",
  type: TaskType | "all" = "all",
): T[] {
  const needle = query.trim().toLowerCase();
  return tasks.filter((task) => {
    if (status !== "all" && task.status !== status) {
      return false;
    }
    if (type !== "all" && task.type !== type) {
      return false;
    }
    if (needle === "") {
      return true;
    }
    const haystack = [
      task.key,
      task.title,
      task.primarySkillName ?? "",
      ...task.extraSkillNames,
      ...task.pullRequests.flatMap((pullRequest) => [
        String(pullRequest.number),
        `#${pullRequest.number}`,
        pullRequest.owner,
        pullRequest.repo,
        `${pullRequest.owner}/${pullRequest.repo}`,
        `${pullRequest.owner}/${pullRequest.repo}#${pullRequest.number}`,
        pullRequest.url ?? "",
        pullRequest.title ?? "",
      ]),
    ]
      .join(" ")
      .toLowerCase();
    return haystack.includes(needle);
  });
}
