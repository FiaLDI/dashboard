import { config } from "dotenv";
import pg from "pg";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { createPrismaRepositories } from "../../adapter/prisma";
import { createTrackerDb, type TrackerDb } from "../../prisma/db";
import { createTask } from "./create-task";
import { createWorklog } from "./create-worklog";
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

describe("задачи: ключ и дата worklog", () => {
  let db: TrackerDb;
  let sql: pg.Client;
  let ports: TrackerPorts;

  beforeAll(async () => {
    assertProjectTestDatabase(TEST_DATABASE_URL);
    db = createTrackerDb(TEST_DATABASE_URL);
    sql = new pg.Client({ connectionString: TEST_DATABASE_URL });
    await sql.connect();
    const repos = createPrismaRepositories(db);
    ports = {
      plans: repos.plans,
      planDays: repos.planDays,
      tasks: repos.tasks,
      worklogs: repos.worklogs,
      skills: repos.skills,
      assessments: repos.assessments,
      pullRequests: repos.pullRequests,
      github: new FakeGitHub(),
    };
  });

  beforeEach(async () => {
    await truncateTrackerTables(sql);
  });

  afterAll(async () => {
    await sql.end();
    await db.close();
  });

  it("создание без seed выдаёт DEV-001 и минимальный план", async () => {
    const task = await createTask(ports, {
      title: "Первая задача",
      plannedOn: "2027-01-01",
      estimateMinutes: 60,
    });
    expect(task.key).toBe("DEV-001");

    const plan = await ports.plans.findFirst();
    expect(plan?.startsOn).toBe("2027-01-01");
    expect(plan?.endsOn).toBe("2027-08-31");
    expect(plan?.timeZone).toBe("Europe/Moscow");

    const day = await ports.planDays.findByPlanAndDate(plan!.id, "2027-01-01");
    expect(day?.id).toBe(task.planDayId);

    const tasks = await sql.query<{ count: string }>(
      "SELECT count(*)::text AS count FROM task",
    );
    expect(tasks.rows[0]?.count).toBe("1");
    expect(task.type).toBe("practice");
  });

  it("создание задачи сохраняет тип", async () => {
    const task = await createTask(ports, {
      title: "Спроектировать границы",
      plannedOn: "2027-01-01",
      estimateMinutes: 60,
      type: "design",
    });
    expect(task.type).toBe("design");
    const stored = await sql.query<{ type: string }>(
      `SELECT type FROM task WHERE key = $1`,
      [task.key],
    );
    expect(stored.rows[0]?.type).toBe("design");
  });

  it("worklog хранит свою дату, отличную от дня задачи", async () => {
    const task = await createTask(ports, {
      title: "Своя дата факта",
      plannedOn: "2027-03-10",
      estimateMinutes: 90,
    });
    const worklog = await createWorklog(ports, {
      taskId: task.id,
      workedOn: "2027-03-11",
      hours: 0,
      minutes: 35,
      comment: "факт на следующий день",
    });
    expect(worklog.workedOn).toBe("2027-03-11");

    const stored = await ports.worklogs.findById(worklog.id);
    expect(stored?.workedOn).toBe("2027-03-11");

    const day = await ports.planDays.findById(task.planDayId);
    expect(day?.date).toBe("2027-03-10");
    expect(stored?.workedOn).not.toBe(day?.date);
  });
});
