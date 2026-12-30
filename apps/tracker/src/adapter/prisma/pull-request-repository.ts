import type { PullRequestId, TaskId } from "../../domain/ids";
import type {
  CreatePullRequestInput,
  PullRequestRepository,
  UpdatePullRequestInput,
} from "../../port/pull-request-repository";
import type { TrackerDb } from "../../prisma/db";
import { withMappedDbErrors } from "./errors";
import { mapPullRequest } from "./mappers";

export class PrismaPullRequestRepository implements PullRequestRepository {
  constructor(private readonly db: TrackerDb) {}

  async create(input: CreatePullRequestInput) {
    return withMappedDbErrors("PullRequest", async () => {
      const row = await this.db.orm.public.PullRequest.create({
        taskId: input.taskId,
        owner: input.owner,
        repo: input.repo,
        number: input.number,
        url: input.url ?? null,
        title: input.title ?? null,
        linkSource: input.linkSource ?? "manual",
        githubState: input.githubState ?? null,
        headRef: input.headRef ?? null,
      });
      return mapPullRequest(row);
    });
  }

  async findById(id: PullRequestId) {
    const row = await this.db.orm.public.PullRequest.where({ id }).first();
    return row ? mapPullRequest(row) : null;
  }

  async findByOwnerRepoNumber(owner: string, repo: string, number: number) {
    const row = await this.db.orm.public.PullRequest.where({
      owner,
      repo,
      number,
    }).first();
    return row ? mapPullRequest(row) : null;
  }

  async list() {
    const rows = await this.db.orm.public.PullRequest.orderBy((pullRequest) =>
      pullRequest.number.asc(),
    ).all();
    return rows.map(mapPullRequest);
  }

  async listByTaskIds(taskIds: readonly TaskId[]) {
    if (taskIds.length === 0) {
      return [];
    }
    const rows = await this.db.orm.public.PullRequest.where((pullRequest) =>
      pullRequest.taskId.in([...taskIds]),
    )
      .orderBy((pullRequest) => pullRequest.number.asc())
      .all();
    return rows.map(mapPullRequest);
  }

  async update(id: PullRequestId, input: UpdatePullRequestInput) {
    return withMappedDbErrors("PullRequest", async () => {
      const existing = await this.db.orm.public.PullRequest.where({ id }).first();
      if (!existing) {
        throw new Error("Pull request не найден");
      }
      const updated = await this.db.orm.public.PullRequest.where({ id }).updateFirst({
        taskId: input.taskId ?? existing.taskId,
        url: input.url === undefined ? existing.url : input.url,
        title: input.title === undefined ? existing.title : input.title,
        linkSource: input.linkSource ?? existing.linkSource,
        githubState:
          input.githubState === undefined
            ? existing.githubState
            : input.githubState,
        headRef: input.headRef === undefined ? existing.headRef : input.headRef,
      });
      if (!updated) {
        throw new Error("Не удалось обновить pull request");
      }
      return mapPullRequest(updated);
    });
  }

  async delete(id: PullRequestId) {
    await withMappedDbErrors("PullRequest", async () => {
      await this.db.orm.public.PullRequest.where({ id }).deleteFirst();
    });
  }
}
