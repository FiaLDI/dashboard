import {
  NotFoundError,
  PullRequestConflictError,
} from "../../domain/errors";
import type { TaskId } from "../../domain/ids";
import {
  normalizePullRequestTitle,
  parsePullRequestRef,
  type PullRequest,
} from "../../domain/pull-request";
import type { TrackerPorts } from "./tracker-ports";

export type LinkPullRequestCommand = {
  taskId: TaskId;
  numberOrUrl: string;
  owner?: string;
  repo?: string;
  title?: string;
};

export async function linkPullRequest(
  ports: TrackerPorts,
  command: LinkPullRequestCommand,
): Promise<PullRequest> {
  const task = await ports.tasks.findById(command.taskId);
  if (!task) {
    throw new NotFoundError("Task", "Задача не найдена");
  }

  const parsed = parsePullRequestRef({
    numberOrUrl: command.numberOrUrl,
    owner: command.owner,
    repo: command.repo,
  });
  const title = normalizePullRequestTitle(command.title);
  const existing = await ports.pullRequests.findByOwnerRepoNumber(
    parsed.owner,
    parsed.repo,
    parsed.number,
  );

  if (existing) {
    if (existing.taskId === task.id) {
      if (existing.linkSource !== "manual" || (title && existing.title !== title)) {
        return ports.pullRequests.update(existing.id, {
          linkSource: "manual",
          title: title ?? existing.title,
        });
      }
      return existing;
    }
    const other = await ports.tasks.findById(existing.taskId);
    throw new PullRequestConflictError({
      pullRequestId: existing.id,
      existingTaskId: existing.taskId,
      existingTaskKey: other?.key ?? existing.taskId,
      existingTaskTitle: other?.title ?? "другая задача",
      owner: existing.owner,
      repo: existing.repo,
      number: existing.number,
    });
  }

  return ports.pullRequests.create({
    taskId: task.id,
    owner: parsed.owner,
    repo: parsed.repo,
    number: parsed.number,
    url: parsed.url,
    title,
    linkSource: "manual",
  });
}
