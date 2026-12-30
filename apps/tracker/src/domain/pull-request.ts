import { ValidationError } from "./errors";
import type { PullRequestId, TaskId } from "./ids";
import { formatTaskKey, type TaskKey } from "./task";

export const PULL_REQUEST_LINK_SOURCES = ["manual", "github"] as const;
export type PullRequestLinkSource = (typeof PULL_REQUEST_LINK_SOURCES)[number];

export const PULL_REQUEST_GITHUB_STATES = ["open", "closed", "merged"] as const;
export type PullRequestGithubState = (typeof PULL_REQUEST_GITHUB_STATES)[number];

export type PullRequest = {
  id: PullRequestId;
  taskId: TaskId;
  owner: string;
  repo: string;
  number: number;
  url: string | null;
  title: string | null;
  linkSource: PullRequestLinkSource;
  githubState: PullRequestGithubState | null;
  headRef: string | null;
  createdAt: Date;
  updatedAt: Date;
};

export type ParsedPullRequestRef = {
  owner: string;
  repo: string;
  number: number;
  url: string;
};

const GITHUB_PULL_URL =
  /^(?:https?:\/\/)?(?:www\.)?github\.com\/([^/\s]+)\/([^/\s]+)\/pull\/([1-9]\d*)\/?(?:[?#].*)?$/i;
const OWNER_REPO_HASH = /^([^/\s#]+)\/([^/\s#]+)#([1-9]\d*)$/;
const OWNER_REPO_PULL = /^([^/\s]+)\/([^/\s]+)\/pull\/([1-9]\d*)$/i;
const NUMBER_ONLY = /^#?([1-9]\d{0,8})$/;
const REPO_PART = /^[A-Za-z0-9_.-]+$/;

export const MANUAL_PULL_REQUEST_STATE = "Ручная связь";
export const GITHUB_PULL_REQUEST_STATE_LABELS: Record<
  PullRequestGithubState,
  string
> = {
  open: "Открыт",
  closed: "Закрыт",
  merged: "Смержен",
};

const TITLE_TASK_KEY = /\[(DEV-\d+)\]/gi;
const BRANCH_TASK_KEY = /(?:^|\/)(DEV-\d+)(?=$|[-_/])/gi;

export function isPullRequestLinkSource(
  value: string,
): value is PullRequestLinkSource {
  return (PULL_REQUEST_LINK_SOURCES as readonly string[]).includes(value);
}

export function isPullRequestGithubState(
  value: string,
): value is PullRequestGithubState {
  return (PULL_REQUEST_GITHUB_STATES as readonly string[]).includes(value);
}

export function pullRequestStateLabel(pullRequest: {
  linkSource: PullRequestLinkSource;
  githubState: PullRequestGithubState | null;
}): string {
  if (pullRequest.githubState) {
    const state = GITHUB_PULL_REQUEST_STATE_LABELS[pullRequest.githubState];
    return pullRequest.linkSource === "manual"
      ? `${MANUAL_PULL_REQUEST_STATE} · ${state}`
      : state;
  }
  return pullRequest.linkSource === "github"
    ? "Синхронизация GitHub"
    : MANUAL_PULL_REQUEST_STATE;
}

function normalizeParsedTaskKey(raw: string): TaskKey | null {
  const match = /^DEV-(\d+)$/i.exec(raw.trim());
  if (!match?.[1]) {
    return null;
  }
  const sequence = Number(match[1]);
  if (!Number.isInteger(sequence) || sequence < 1) {
    return null;
  }
  return formatTaskKey(sequence);
}

function uniqueTaskKeys(values: string[]): TaskKey[] {
  const keys: TaskKey[] = [];
  for (const value of values) {
    const key = normalizeParsedTaskKey(value);
    if (key && !keys.includes(key)) {
      keys.push(key);
    }
  }
  return keys;
}

export function parseTaskKeysFromTitle(title: string): TaskKey[] {
  return uniqueTaskKeys(
    [...title.matchAll(TITLE_TASK_KEY)].flatMap((match) =>
      match[1] ? [match[1]] : [],
    ),
  );
}

export function parseTaskKeysFromBranch(branch: string): TaskKey[] {
  return uniqueTaskKeys(
    [...branch.matchAll(BRANCH_TASK_KEY)].flatMap((match) =>
      match[1] ? [match[1]] : [],
    ),
  );
}

export type PullRequestKeyResolution =
  | { kind: "none" }
  | { kind: "key"; key: TaskKey }
  | {
      kind: "conflict";
      titleKeys: TaskKey[];
      branchKeys: TaskKey[];
    };

export function resolvePullRequestTaskKey(input: {
  title: string;
  headRef: string;
}): PullRequestKeyResolution {
  const titleKeys = parseTaskKeysFromTitle(input.title);
  const branchKeys = parseTaskKeysFromBranch(input.headRef);
  if (titleKeys.length > 1 || branchKeys.length > 1) {
    return { kind: "conflict", titleKeys, branchKeys };
  }
  const titleKey = titleKeys[0];
  const branchKey = branchKeys[0];
  if (titleKey && branchKey && titleKey !== branchKey) {
    return { kind: "conflict", titleKeys, branchKeys };
  }
  const key = titleKey ?? branchKey;
  if (!key) {
    return { kind: "none" };
  }
  return { kind: "key", key };
}

export function githubPullRequestUrl(
  owner: string,
  repo: string,
  number: number,
): string {
  return `https://github.com/${owner}/${repo}/pull/${number}`;
}

export function normalizeRepoPart(value: string, label: string): string {
  const trimmed = value.trim();
  if (trimmed === "" || !REPO_PART.test(trimmed)) {
    throw new ValidationError(`${label} указан неверно`);
  }
  return trimmed.toLowerCase();
}

export function parsePullRequestNumber(value: string): number {
  const match = NUMBER_ONLY.exec(value.trim());
  if (!match?.[1]) {
    throw new ValidationError("Номер pull request должен быть положительным целым");
  }
  return Number(match[1]);
}

export function parsePullRequestRef(input: {
  numberOrUrl: string;
  owner?: string;
  repo?: string;
}): ParsedPullRequestRef {
  const raw = input.numberOrUrl.trim();
  if (raw === "") {
    throw new ValidationError("Укажите номер или URL pull request");
  }

  const fromUrl = GITHUB_PULL_URL.exec(raw);
  if (fromUrl?.[1] && fromUrl[2] && fromUrl[3]) {
    const owner = normalizeRepoPart(fromUrl[1], "Owner");
    const repo = normalizeRepoPart(fromUrl[2], "Repo");
    const number = Number(fromUrl[3]);
    return { owner, repo, number, url: githubPullRequestUrl(owner, repo, number) };
  }

  const fromHash = OWNER_REPO_HASH.exec(raw);
  if (fromHash?.[1] && fromHash[2] && fromHash[3]) {
    const owner = normalizeRepoPart(fromHash[1], "Owner");
    const repo = normalizeRepoPart(fromHash[2], "Repo");
    const number = Number(fromHash[3]);
    return { owner, repo, number, url: githubPullRequestUrl(owner, repo, number) };
  }

  const fromPath = OWNER_REPO_PULL.exec(raw);
  if (fromPath?.[1] && fromPath[2] && fromPath[3]) {
    const owner = normalizeRepoPart(fromPath[1], "Owner");
    const repo = normalizeRepoPart(fromPath[2], "Repo");
    const number = Number(fromPath[3]);
    return { owner, repo, number, url: githubPullRequestUrl(owner, repo, number) };
  }

  const number = parsePullRequestNumber(raw);
  const owner = normalizeRepoPart(input.owner ?? "", "Owner");
  const repo = normalizeRepoPart(input.repo ?? "", "Repo");
  return {
    owner,
    repo,
    number,
    url: githubPullRequestUrl(owner, repo, number),
  };
}

export function normalizePullRequestTitle(value: string | undefined): string | null {
  if (value === undefined) {
    return null;
  }
  const trimmed = value.trim();
  return trimmed === "" ? null : trimmed;
}
