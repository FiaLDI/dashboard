import {
  githubPullRequestUrl,
  resolvePullRequestTaskKey,
  type PullRequest,
} from "../../domain/pull-request";
import type { RemotePullRequest } from "../../port/github";
import type { TrackerPorts } from "./tracker-ports";

export type SyncPullRequestConflict = {
  owner: string;
  repo: string;
  number: number;
  title: string;
  url: string;
  headRef: string;
  titleKeys: string[];
  branchKeys: string[];
};

export type SyncPullRequestsResult = {
  mode: "manual" | "synced";
  message: string;
  created: number;
  updated: number;
  unchanged: number;
  conflicts: SyncPullRequestConflict[];
};

export async function syncPullRequests(
  ports: TrackerPorts,
): Promise<SyncPullRequestsResult> {
  const status = ports.github.status();
  if (status.mode !== "ready") {
    return {
      mode: "manual",
      message: status.message,
      created: 0,
      updated: 0,
      unchanged: 0,
      conflicts: [],
    };
  }

  const remote = await ports.github.listPullRequests();
  const tasks = await ports.tasks.list();
  const taskByKey = new Map(tasks.map((task) => [task.key, task]));

  let created = 0;
  let updated = 0;
  let unchanged = 0;
  const conflicts: SyncPullRequestConflict[] = [];

  for (const item of remote) {
    const existing = await ports.pullRequests.findByOwnerRepoNumber(
      item.owner,
      item.repo,
      item.number,
    );
    if (existing) {
      const changed = await refreshExisting(ports, existing, item);
      if (changed) {
        updated += 1;
      } else {
        unchanged += 1;
      }
      continue;
    }

    const resolution = resolvePullRequestTaskKey({
      title: item.title,
      headRef: item.headRef,
    });
    if (resolution.kind === "conflict") {
      conflicts.push(toConflict(item, resolution.titleKeys, resolution.branchKeys));
      continue;
    }
    if (resolution.kind === "none") {
      unchanged += 1;
      continue;
    }

    const task = taskByKey.get(resolution.key);
    if (!task) {
      unchanged += 1;
      continue;
    }

    await ports.pullRequests.create({
      taskId: task.id,
      owner: item.owner,
      repo: item.repo,
      number: item.number,
      url: item.url || githubPullRequestUrl(item.owner, item.repo, item.number),
      title: item.title.trim() === "" ? null : item.title,
      linkSource: "github",
      githubState: item.state,
      headRef: item.headRef.trim() === "" ? null : item.headRef,
    });
    created += 1;
  }

  return {
    mode: "synced",
    message:
      conflicts.length > 0
        ? "Синхронизация завершена. Для части pull requests нужен ручной выбор задачи."
        : "Реестр pull requests обновлён.",
    created,
    updated,
    unchanged,
    conflicts,
  };
}

async function refreshExisting(
  ports: TrackerPorts,
  existing: PullRequest,
  item: RemotePullRequest,
): Promise<boolean> {
  const nextTitle = item.title.trim() === "" ? existing.title : item.title;
  const nextUrl =
    item.url.trim() === ""
      ? existing.url
      : item.url;
  const nextHead = item.headRef.trim() === "" ? existing.headRef : item.headRef;
  const same =
    existing.title === nextTitle &&
    existing.url === nextUrl &&
    existing.githubState === item.state &&
    existing.headRef === nextHead;
  if (same) {
    return false;
  }
  await ports.pullRequests.update(existing.id, {
    title: nextTitle,
    url: nextUrl,
    githubState: item.state,
    headRef: nextHead,
  });
  return true;
}

function toConflict(
  item: RemotePullRequest,
  titleKeys: string[],
  branchKeys: string[],
): SyncPullRequestConflict {
  return {
    owner: item.owner,
    repo: item.repo,
    number: item.number,
    title: item.title,
    url: item.url,
    headRef: item.headRef,
    titleKeys,
    branchKeys,
  };
}
