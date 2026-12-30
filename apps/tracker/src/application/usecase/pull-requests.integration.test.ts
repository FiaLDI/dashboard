import { config } from "dotenv";
import pg from "pg";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { createPrismaRepositories } from "../../adapter/prisma";
import { PullRequestConflictError } from "../../domain/errors";
import { createTrackerDb, type TrackerDb } from "../../prisma/db";
import { changeTaskStatus } from "./change-task-status";
import { createTask } from "./create-task";
import { linkPullRequest } from "./link-pull-request";
import { movePullRequest } from "./move-pull-request";
import { FakeGitHub } from "./testing/fake-github";
import type { TrackerPorts } from "./tracker-ports";

config({ path: ".env" });
config({ path: "../../.env" });

const TEST_DATABASE_URL =
  process.env["TEST_DATABASE_URL"] ??
  "postgresql://ascent:ascent@127.0.0.1:55432/ascent_test";

function assertProjectTestDatabase(url: string): void {
  const parsed = new URL(url);
  if (parsed.hostname !== "127.0.0.1" && parsed.hostname !== "localhost") {
    throw new Error(`Интеграционные тесты только на локальной БД проекта: ${url}`);
  }
  if (parsed.port !== "55432") {
    throw new Error(`Интеграционные тесты только на порту 55432: ${url}`);
  }
  if (parsed.pathname !== "/ascent_test") {
    throw new Error(`Интеграционные тесты только в базе ascent_test: ${url}`);
  }
}

async function truncateTrackerTables(client: pg.Client): Promise<void> {
  await client.query(`
    TRUNCATE TABLE
      assessment_result,
      assessment,
      pull_request,
      worklog,
      task_skill,
      task,
      task_key_counter,
      plan_day,
      plan_month_budget,
      skill,
      plan
    RESTART IDENTITY CASCADE
  `);
}

function portsFrom(db: TrackerDb): TrackerPorts {
  const repos = createPrismaRepositories(db);
  return {
    plans: repos.plans,
    planDays: repos.planDays,
    tasks: repos.tasks,
    worklogs: repos.worklogs,
    skills: repos.skills,
    assessments: repos.assessments,
    pullRequests: repos.pullRequests,
    github: new FakeGitHub(),
  };
}

describe("pull requests: уникальность, конфликт и перезапуск", () => {
  let db: TrackerDb;
  let sql: pg.Client;
  let ports: TrackerPorts;

  beforeAll(async () => {
    assertProjectTestDatabase(TEST_DATABASE_URL);
    db = createTrackerDb(TEST_DATABASE_URL);
    sql = new pg.Client({ connectionString: TEST_DATABASE_URL });
    await sql.connect();
    ports = portsFrom(db);
  });

  beforeEach(async () => {
    await truncateTrackerTables(sql);
  });

  afterAll(async () => {
    await sql.end();
    await db.close();
  });

  it("повтор того же owner/repo/number не создаёт вторую строку", async () => {
    const task = await createTask(ports, {
      title: "Уникальный PR",
      plannedOn: "2027-01-01",
      estimateMinutes: 30,
    });
    const first = await linkPullRequest(ports, {
      taskId: task.id,
      numberOrUrl: "https://github.com/ascent/tracker/pull/17",
    });
    const second = await linkPullRequest(ports, {
      taskId: task.id,
      numberOrUrl: "17",
      owner: "ascent",
      repo: "tracker",
    });
    expect(second.id).toBe(first.id);

    const count = await sql.query<{ count: string }>(
      "SELECT count(*)::text AS count FROM pull_request",
    );
    expect(count.rows[0]?.count).toBe("1");
  });

  it("конфликт не переносит PR, явный перенос меняет задачу", async () => {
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
        numberOrUrl: "24",
        owner: "ascent",
        repo: "tracker",
      }),
    ).rejects.toBeInstanceOf(PullRequestConflictError);

    const beforeMove = await ports.pullRequests.findById(linked.id);
    expect(beforeMove?.taskId).toBe(first.id);

    const moved = await movePullRequest(ports, {
      id: linked.id,
      taskId: second.id,
    });
    expect(moved.taskId).toBe(second.id);
  });

  it("закрывает задачу без PR", async () => {
    const task = await createTask(ports, {
      title: "Без PR",
      plannedOn: "2027-01-01",
      estimateMinutes: 45,
    });
    const done = await changeTaskStatus(ports, task.id, "done");
    expect(done.status).toBe("done");
    const stored = await ports.pullRequests.list();
    expect(stored).toHaveLength(0);
  });

  it("после перезапуска связи читаются из базы", async () => {
    const task = await createTask(ports, {
      title: "Связь после рестарта",
      plannedOn: "2027-03-10",
      estimateMinutes: 90,
    });
    const first = await linkPullRequest(ports, {
      taskId: task.id,
      numberOrUrl: "https://github.com/ascent/tracker/pull/24",
    });
    const second = await linkPullRequest(ports, {
      taskId: task.id,
      numberOrUrl: "25",
      owner: "ascent",
      repo: "tracker",
    });

    await db.close();
    db = createTrackerDb(TEST_DATABASE_URL);
    ports = portsFrom(db);

    const restored = await ports.pullRequests.list();
    expect(restored.map((item) => item.number).sort((a, b) => a - b)).toEqual([
      24, 25,
    ]);
    expect(restored.every((item) => item.taskId === task.id)).toBe(true);
    expect(await ports.pullRequests.findById(first.id)).not.toBeNull();
    expect(await ports.pullRequests.findById(second.id)).not.toBeNull();
    const reloadedTask = await ports.tasks.findByKey("DEV-001");
    expect(reloadedTask?.id).toBe(task.id);
  });
});
