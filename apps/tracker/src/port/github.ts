export type GitHubRepoRef = {
  owner: string;
  repo: string;
};

export type RemotePullRequest = {
  owner: string;
  repo: string;
  number: number;
  title: string;
  url: string;
  state: "open" | "closed" | "merged";
  headRef: string;
};

export type GitHubSyncStatus =
  | {
      mode: "manual";
      owner: string | null;
      repo: string | null;
      message: string;
    }
  | {
      mode: "ready";
      owner: string;
      repo: string;
      message: string;
    };

export interface GitHubPort {
  status(): GitHubSyncStatus;
  listPullRequests(): Promise<RemotePullRequest[]>;
}
