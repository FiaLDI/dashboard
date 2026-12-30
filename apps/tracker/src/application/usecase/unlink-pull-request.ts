import { NotFoundError } from "../../domain/errors";
import type { PullRequestId } from "../../domain/ids";
import type { TrackerPorts } from "./tracker-ports";

/** Отвязка удаляет связь в трекере и не удаляет pull request на GitHub. */
export async function unlinkPullRequest(
  ports: TrackerPorts,
  id: PullRequestId,
): Promise<void> {
  const existing = await ports.pullRequests.findById(id);
  if (!existing) {
    throw new NotFoundError("PullRequest", "Pull request не найден");
  }
  await ports.pullRequests.delete(id);
}
