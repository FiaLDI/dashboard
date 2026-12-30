import {
  GitHubAccessError,
  GitHubNotConfiguredError,
  GitHubRateLimitError,
  GitHubUnavailableError,
} from "../../domain/errors";
import type {
  GitHubPort,
  GitHubSyncStatus,
  RemotePullRequest,
} from "../../port/github";
import {
  githubSyncStatus,
  type GitHubAdapterConfig,
} from "./config";

const GITHUB_API = "https://api.github.com";
const PAGE_SIZE = 100;
const MAX_PAGES = 10;

type FetchLike = (
  input: string,
  init?: {
    method?: string;
    headers?: Record<string, string>;
  },
) => Promise<{
  ok: boolean;
  status: number;
  headers: { get(name: string): string | null };
  json(): Promise<unknown>;
}>;

type GitHubPullPayload = {
  number?: unknown;
  title?: unknown;
  html_url?: unknown;
  state?: unknown;
  merged_at?: unknown;
  head?: { ref?: unknown };
};

export class GitHubPullRequestAdapter implements GitHubPort {
  constructor(
    private readonly config: GitHubAdapterConfig,
    private readonly fetchFn: FetchLike = fetch,
  ) {}

  status(): GitHubSyncStatus {
    return githubSyncStatus(this.config);
  }

  async listPullRequests(): Promise<RemotePullRequest[]> {
    const status = this.status();
    if (status.mode !== "ready" || !this.config.token) {
      throw new GitHubNotConfiguredError(status.message);
    }

    const collected: RemotePullRequest[] = [];
    for (let page = 1; page <= MAX_PAGES; page += 1) {
      const payload = await this.requestPage(
        status.owner,
        status.repo,
        page,
        this.config.token,
      );
      collected.push(...payload);
      if (payload.length < PAGE_SIZE) {
        break;
      }
    }
    return collected;
  }

  private async requestPage(
    owner: string,
    repo: string,
    page: number,
    token: string,
  ): Promise<RemotePullRequest[]> {
    const url =
      `${GITHUB_API}/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}` +
      `/pulls?state=all&per_page=${PAGE_SIZE}&page=${page}`;

    let response: Awaited<ReturnType<FetchLike>>;
    try {
      response = await this.fetchFn(url, {
        method: "GET",
        headers: {
          Accept: "application/vnd.github+json",
          Authorization: `Bearer ${token}`,
          "X-GitHub-Api-Version": "2022-11-28",
          "User-Agent": "ascent-tracker",
        },
      });
    } catch {
      throw new GitHubUnavailableError();
    }

    if (response.status === 429 || isRateLimited(response)) {
      throw new GitHubRateLimitError();
    }
    if (response.status === 401 || response.status === 403) {
      throw new GitHubAccessError();
    }
    if (response.status >= 500 || !response.ok) {
      throw new GitHubUnavailableError();
    }

    let body: unknown;
    try {
      body = await response.json();
    } catch {
      throw new GitHubUnavailableError();
    }
    if (!Array.isArray(body)) {
      throw new GitHubUnavailableError();
    }
    return body.flatMap((item) => mapRemotePullRequest(item, owner, repo));
  }
}

function isRateLimited(response: {
  status: number;
  headers: { get(name: string): string | null };
}): boolean {
  if (response.status !== 403) {
    return false;
  }
  return response.headers.get("x-ratelimit-remaining") === "0";
}

function mapRemotePullRequest(
  item: unknown,
  owner: string,
  repo: string,
): RemotePullRequest[] {
  if (!item || typeof item !== "object") {
    return [];
  }
  const payload = item as GitHubPullPayload;
  if (typeof payload.number !== "number" || !Number.isInteger(payload.number)) {
    return [];
  }
  const title = typeof payload.title === "string" ? payload.title : "";
  const url =
    typeof payload.html_url === "string" && payload.html_url.trim() !== ""
      ? payload.html_url
      : `https://github.com/${owner}/${repo}/pull/${payload.number}`;
  const headRef =
    payload.head && typeof payload.head.ref === "string" ? payload.head.ref : "";
  const merged = payload.merged_at !== null && payload.merged_at !== undefined;
  const state: RemotePullRequest["state"] = merged
    ? "merged"
    : payload.state === "closed"
      ? "closed"
      : "open";
  return [
    {
      owner,
      repo,
      number: payload.number,
      title,
      url,
      state,
      headRef,
    },
  ];
}
