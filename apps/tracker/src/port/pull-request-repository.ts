import type { PullRequestId, TaskId } from "../domain/ids";
import type {
  PullRequest,
  PullRequestGithubState,
  PullRequestLinkSource,
} from "../domain/pull-request";

export type CreatePullRequestInput = {
  taskId: TaskId;
  owner: string;
  repo: string;
  number: number;
  url?: string | null;
  title?: string | null;
  linkSource?: PullRequestLinkSource;
  githubState?: PullRequestGithubState | null;
  headRef?: string | null;
};

export type UpdatePullRequestInput = {
  taskId?: TaskId;
  url?: string | null;
  title?: string | null;
  linkSource?: PullRequestLinkSource;
  githubState?: PullRequestGithubState | null;
  headRef?: string | null;
};

export interface PullRequestRepository {
  create(input: CreatePullRequestInput): Promise<PullRequest>;
  findById(id: PullRequestId): Promise<PullRequest | null>;
  findByOwnerRepoNumber(
    owner: string,
    repo: string,
    number: number,
  ): Promise<PullRequest | null>;
  list(): Promise<PullRequest[]>;
  listByTaskIds(taskIds: readonly TaskId[]): Promise<PullRequest[]>;
  update(id: PullRequestId, input: UpdatePullRequestInput): Promise<PullRequest>;
  delete(id: PullRequestId): Promise<void>;
}
