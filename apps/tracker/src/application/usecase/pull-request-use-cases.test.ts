import { describe, expect, it } from "vitest";
import {
  PullRequestConflictError,
  UniqueConflictError,
} from "../../domain/errors";
import { changeTaskStatus } from "./change-task-status";
import { createTask } from "./create-task";
import { filterTasks } from "./filter-tasks";
import { linkPullRequest } from "./link-pull-request";
import { listTasks } from "./list-tasks";
import { movePullRequest } from "./move-pull-request";
import { createMemoryPorts } from "./testing/memory-repos";
import { unlinkPullRequest } from "./unlink-pull-request";

describe("ручные pull requests", () => {
  it("держит уникальность owner/repo/number и не создаёт дубль", async () => {
    const ports = createMemoryPorts();
    const first = await createTask(ports, {
      title: "Первая",
      plannedOn: "2027-01-01",
      estimateMinutes: 30,
    });
    const second = await createTask(ports, {
      title: "Вторая",
      plannedOn: "2027-01-01",
      estimateMinutes: 30,
    });

    const linked = await linkPullRequest(ports, {
      taskId: first.id,
      numberOrUrl: "https://github.com/ascent/tracker/pull/17",
    });
    const again = await linkPullRequest(ports, {
      taskId: first.id,
      numberOrUrl: "#17",
      owner: "ascent",
      repo: "tracker",
    });
    expect(again.id).toBe(linked.id);
    expect(await ports.pullRequests.list()).toHaveLength(1);

    await expect(
      ports.pullRequests.create({
        taskId: second.id,
        owner: "ascent",
        repo: "tracker",
        number: 17,
      }),
    ).rejects.toBeInstanceOf(UniqueConflictError);
    expect(await ports.pullRequests.list()).toHaveLength(1);
  });

  it("показывает конфликт и переносит PR только явно", async () => {
    const ports = createMemoryPorts();
    const first = await createTask(ports, {
      title: "Исходная",
      plannedOn: "2027-01-01",
      estimateMinutes: 30,
    });
    const second = await createTask(ports, {
      title: "Целевая",
      plannedOn: "2027-01-02",
      estimateMinutes: 30,
    });
    const linked = await linkPullRequest(ports, {
      taskId: first.id,
      numberOrUrl: "24",
      owner: "ascent",
      repo: "tracker",
    });

    await expect(
      linkPullRequest(ports, {
        taskId: second.id,
        numberOrUrl: "https://github.com/ascent/tracker/pull/24",
      }),
    ).rejects.toBeInstanceOf(PullRequestConflictError);

    const stillOnFirst = await ports.pullRequests.findById(linked.id);
    expect(stillOnFirst?.taskId).toBe(first.id);

    const moved = await movePullRequest(ports, {
      id: linked.id,
      taskId: second.id,
    });
    expect(moved.taskId).toBe(second.id);
    expect(moved.number).toBe(24);
    expect((await ports.pullRequests.list()).map((item) => item.taskId)).toEqual([
      second.id,
    ]);
  });

  it("закрывает задачу без PR", async () => {
    const ports = createMemoryPorts();
    const task = await createTask(ports, {
      title: "Закрытие без PR",
      plannedOn: "2027-01-01",
      estimateMinutes: 45,
    });
    expect(await ports.pullRequests.list()).toHaveLength(0);

    const done = await changeTaskStatus(ports, task.id, "done");
    expect(done.status).toBe("done");
    expect(done.key).toBe("DEV-001");
    expect(await ports.pullRequests.list()).toHaveLength(0);
  });

  it("отвязка снимает связь в трекере", async () => {
    const ports = createMemoryPorts();
    const task = await createTask(ports, {
      title: "Отвязка",
      plannedOn: "2027-01-01",
      estimateMinutes: 20,
    });
    const linked = await linkPullRequest(ports, {
      taskId: task.id,
      numberOrUrl: "9",
      owner: "ascent",
      repo: "tracker",
    });
    await unlinkPullRequest(ports, linked.id);
    expect(await ports.pullRequests.findById(linked.id)).toBeNull();
    expect(await ports.tasks.findById(task.id)).not.toBeNull();
  });

  it("поиск задач учитывает PR", async () => {
    const ports = createMemoryPorts();
    const task = await createTask(ports, {
      title: "Поиск по PR",
      plannedOn: "2027-01-01",
      estimateMinutes: 20,
    });
    await linkPullRequest(ports, {
      taskId: task.id,
      numberOrUrl: "31",
      owner: "ascent",
      repo: "tracker",
      title: "ручная связь",
    });
    const list = await listTasks(ports);
    expect(filterTasks(list.tasks, "#31", "all")).toHaveLength(1);
    expect(filterTasks(list.tasks, "ascent/tracker", "all")).toHaveLength(1);
    expect(filterTasks(list.tasks, "нет-такого", "all")).toHaveLength(0);
  });
});
