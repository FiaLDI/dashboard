import { NotFoundError } from "../../domain/errors";
import type { PullRequestId, TaskId } from "../../domain/ids";
import type { PullRequest } from "../../domain/pull-request";
import type { TrackerPorts } from "./tracker-ports";

export type MovePullRequestCommand = {
  id: PullRequestId;
  taskId: TaskId;
};

/** Явный перенос связи на другую задачу. Сам pull request не удаляется. */
export async function movePullRequest(
  ports: TrackerPorts,
  command: MovePullRequestCommand,
): Promise<PullRequest> {
  const existing = await ports.pullRequests.findById(command.id);
  if (!existing) {
    throw new NotFoundError("PullRequest", "Pull request не найден");
  }
  const task = await ports.tasks.findById(command.taskId);
  if (!task) {
    throw new NotFoundError("Task", "Задача не найдена");
  }
  if (existing.taskId === task.id) {
    return existing;
  }
  return ports.pullRequests.update(existing.id, {
    taskId: task.id,
    linkSource: "manual",
  });
}
