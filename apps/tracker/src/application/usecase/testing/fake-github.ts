import {
  GitHubAccessError,
  GitHubNotConfiguredError,
  GitHubRateLimitError,
  GitHubUnavailableError,
} from "../../../domain/errors";
import type {
  GitHubPort,
  GitHubSyncStatus,
  RemotePullRequest,
} from "../../../port/github";

export class FakeGitHub implements GitHubPort {
  pulls: RemotePullRequest[] = [];
  listCalls = 0;
  error: Error | null = null;
  private currentStatus: GitHubSyncStatus;

  constructor(
    status: GitHubSyncStatus = {
      mode: "manual",
      owner: null,
      repo: null,
      message: "Токен GitHub не задан. Доступен ручной режим привязки.",
    },
  ) {
    this.currentStatus = status;
  }

  setStatus(status: GitHubSyncStatus) {
    this.currentStatus = status;
  }

  status(): GitHubSyncStatus {
    return this.currentStatus;
  }

  async listPullRequests(): Promise<RemotePullRequest[]> {
    this.listCalls += 1;
    if (this.currentStatus.mode !== "ready") {
      throw new GitHubNotConfiguredError(this.currentStatus.message);
    }
    if (this.error) {
      throw this.error;
    }
    return this.pulls.map((pull) => ({ ...pull }));
  }
}

export function readyGitHub(
  owner = "acme",
  repo = "ascent",
): FakeGitHub {
  return new FakeGitHub({
    mode: "ready",
    owner,
    repo,
    message: `Синхронизация читает ${owner}/${repo}. Токен остаётся на сервере.`,
  });
}

export {
  GitHubAccessError,
  GitHubRateLimitError,
  GitHubUnavailableError,
};
