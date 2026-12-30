import type { GitHubSyncStatus } from "../../port/github";

export type GitHubAdapterConfig = {
  token: string | null;
  owner: string | null;
  repo: string | null;
};

function trimOrNull(value: string | undefined): string | null {
  if (value === undefined) {
    return null;
  }
  const trimmed = value.trim();
  return trimmed === "" ? null : trimmed;
}

export function readGitHubAdapterConfig(
  env: NodeJS.ProcessEnv = process.env,
): GitHubAdapterConfig {
  const owner = trimOrNull(env["GITHUB_OWNER"]);
  const repo = trimOrNull(env["GITHUB_REPO"]);
  return {
    token: trimOrNull(env["GITHUB_TOKEN"]),
    owner: owner ? owner.toLowerCase() : null,
    repo: repo ? repo.toLowerCase() : null,
  };
}

export function githubSyncStatus(config: GitHubAdapterConfig): GitHubSyncStatus {
  if (!config.token) {
    return {
      mode: "manual",
      owner: config.owner,
      repo: config.repo,
      message: "Токен GitHub не задан. Доступен ручной режим привязки.",
    };
  }
  if (!config.owner || !config.repo) {
    return {
      mode: "manual",
      owner: config.owner,
      repo: config.repo,
      message:
        "Репозиторий GitHub не задан. Укажите GITHUB_OWNER и GITHUB_REPO или привяжите pull request вручную.",
    };
  }
  return {
    mode: "ready",
    owner: config.owner,
    repo: config.repo,
    message: `Синхронизация читает ${config.owner}/${config.repo}. Токен остаётся на сервере.`,
  };
}
