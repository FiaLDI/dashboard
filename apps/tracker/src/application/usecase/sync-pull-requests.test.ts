import { describe, expect, it } from "vitest";
import {
  GitHubAccessError,
  GitHubRateLimitError,
  GitHubUnavailableError,
} from "../../domain/errors";
import { changeTaskStatus } from "./change-task-status";
import { createTask } from "./create-task";
import { linkPullRequest } from "./link-pull-request";
import { syncPullRequests } from "./sync-pull-requests";
import { readyGitHub } from "./testing/fake-github";
import { createMemoryPorts } from "./testing/memory-repos";

function remotePull(overrides: {
  number: number;
  title: string;
  headRef: string;
  state?: "open" | "closed" | "merged";
}) {
  return {
    owner: "acme",
    repo: "ascent",
    number: overrides.number,
    title: overrides.title,
    url: `https://github.com/acme/ascent/pull/${overrides.number}`,
    state: overrides.state ?? "open",
    headRef: overrides.headRef,
  };
}

describe("синхронизация pull requests", () => {
  it("создаёт связи и повторно не плодит дубли", async () => {
    const ports = createMemoryPorts();
    ports.github.setStatus(readyGitHub().status());
    const task = await createTask(ports, {
      title: "Очередь",
      plannedOn: "2027-01-01",
      estimateMinutes: 30,
    });
    await changeTaskStatus(ports, task.id, "in_progress");
    ports.github.pulls = [
      remotePull({
        number: 11,
        title: "[DEV-001] очередь",
        headRef: "feature/DEV-001-queue",
        state: "merged",
      }),
    ];

    const first = await syncPullRequests(ports);
    expect(first.mode).toBe("synced");
    expect(first.created).toBe(1);
    expect(await ports.pullRequests.list()).toHaveLength(1);
    const stored = (await ports.pullRequests.list())[0];
    expect(stored?.taskId).toBe(task.id);
    expect(stored?.linkSource).toBe("github");
    expect(stored?.githubState).toBe("merged");
    expect((await ports.tasks.findById(task.id))?.status).toBe("in_progress");

    const second = await syncPullRequests(ports);
    expect(second.created).toBe(0);
    expect(await ports.pullRequests.list()).toHaveLength(1);
    expect((await ports.pullRequests.list())[0]?.id).toBe(stored?.id);
  });

  it("без токена остаётся ручной режим и не ходит в GitHub", async () => {
    const ports = createMemoryPorts();
    const task = await createTask(ports, {
      title: "Ручная",
      plannedOn: "2027-01-01",
      estimateMinutes: 20,
    });
    await linkPullRequest(ports, {
      taskId: task.id,
      numberOrUrl: "24",
      owner: "acme",
      repo: "ascent",
    });

    const result = await syncPullRequests(ports);
    expect(result.mode).toBe("manual");
    expect(result.message).toMatch(/ручной режим/i);
    expect(ports.github.listCalls).toBe(0);
    expect(await ports.pullRequests.list()).toHaveLength(1);
    expect((await ports.pullRequests.list())[0]?.linkSource).toBe("manual");
  });

  it("показывает ошибку доступа 401/403", async () => {
    const ports = createMemoryPorts();
    ports.github.setStatus(readyGitHub().status());
    ports.github.error = new GitHubAccessError();
    await expect(syncPullRequests(ports)).rejects.toBeInstanceOf(GitHubAccessError);
    expect(await ports.pullRequests.list()).toHaveLength(0);
  });

  it("показывает ошибку лимита 429", async () => {
    const ports = createMemoryPorts();
    ports.github.setStatus(readyGitHub().status());
    ports.github.error = new GitHubRateLimitError();
    await expect(syncPullRequests(ports)).rejects.toBeInstanceOf(
      GitHubRateLimitError,
    );
  });

  it("показывает ошибку сети и 5xx", async () => {
    const ports = createMemoryPorts();
    ports.github.setStatus(readyGitHub().status());
    ports.github.error = new GitHubUnavailableError();
    await expect(syncPullRequests(ports)).rejects.toBeInstanceOf(
      GitHubUnavailableError,
    );
  });

  it("при конфликте ключей заголовка и ветки требует ручной выбор", async () => {
    const ports = createMemoryPorts();
    ports.github.setStatus(readyGitHub().status());
    await createTask(ports, {
      title: "Первая",
      plannedOn: "2027-01-01",
      estimateMinutes: 20,
    });
    await createTask(ports, {
      title: "Вторая",
      plannedOn: "2027-01-01",
      estimateMinutes: 20,
    });
    ports.github.pulls = [
      remotePull({
        number: 30,
        title: "[DEV-001] спорный ключ",
        headRef: "feature/DEV-002-other",
      }),
    ];

    const result = await syncPullRequests(ports);
    expect(result.conflicts).toHaveLength(1);
    expect(result.conflicts[0]?.titleKeys).toEqual(["DEV-001"]);
    expect(result.conflicts[0]?.branchKeys).toEqual(["DEV-002"]);
    expect(await ports.pullRequests.list()).toHaveLength(0);

    const again = await syncPullRequests(ports);
    expect(again.conflicts).toHaveLength(1);
    expect(await ports.pullRequests.list()).toHaveLength(0);
  });

  it("не даёт автоматике перебить ручную привязку", async () => {
    const ports = createMemoryPorts();
    ports.github.setStatus(readyGitHub().status());
    const first = await createTask(ports, {
      title: "Ручная задача",
      plannedOn: "2027-01-01",
      estimateMinutes: 20,
    });
    const second = await createTask(ports, {
      title: "Другая задача",
      plannedOn: "2027-01-01",
      estimateMinutes: 20,
    });
    const linked = await linkPullRequest(ports, {
      taskId: first.id,
      numberOrUrl: "24",
      owner: "acme",
      repo: "ascent",
      title: "ручная связь",
    });
    ports.github.pulls = [
      remotePull({
        number: 24,
        title: "[DEV-002] автоключ",
        headRef: "feature/DEV-002-auto",
      }),
    ];

    await syncPullRequests(ports);
    const stored = await ports.pullRequests.findById(linked.id);
    expect(stored?.taskId).toBe(first.id);
    expect(stored?.taskId).not.toBe(second.id);
    expect(stored?.linkSource).toBe("manual");
    expect(stored?.title).toBe("[DEV-002] автоключ");
    expect(await ports.pullRequests.list()).toHaveLength(1);
  });
});
