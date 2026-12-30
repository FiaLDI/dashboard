import { config } from "dotenv";
import pg from "pg";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { UniqueConflictError } from "../../domain/errors";
import { createTrackerDb, type TrackerDb } from "../../prisma/db";
import { createPrismaRepositories } from "./index";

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

describe("Prisma adapter", () => {
  let db: TrackerDb;
  let sql: pg.Client;
  let repos: ReturnType<typeof createPrismaRepositories>;

  beforeAll(async () => {
    assertProjectTestDatabase(TEST_DATABASE_URL);
    db = createTrackerDb(TEST_DATABASE_URL);
    sql = new pg.Client({ connectionString: TEST_DATABASE_URL });
    await sql.connect();
    repos = createPrismaRepositories(db);
  });

  beforeEach(async () => {
    await truncateTrackerTables(sql);
  });

  afterAll(async () => {
    await sql.end();
    await db.close();
  });

  async function seedPlanDay(date = "2027-03-10") {
    const plan = await repos.plans.create({
      startsOn: "2027-01-01",
      endsOn: "2027-06-30",
      startGrade: "junior",
      targetGrade: "middle",
      totalBudgetMinutes: 10140,
    });
    const day = await repos.planDays.create({ planId: plan.id, date });
    return { plan, day };
  }

  it("держит уникальность PlanDay по плану и дате", async () => {
    const { plan } = await seedPlanDay("2027-03-10");
    await expect(
      repos.planDays.create({ planId: plan.id, date: "2027-03-10" }),
    ).rejects.toBeInstanceOf(UniqueConflictError);
    const stored = await repos.planDays.findByPlanAndDate(plan.id, "2027-03-10");
    expect(stored?.date).toBe("2027-03-10");
  });

  it("атомарно выдаёт разные ключи при двух параллельных созданиях", async () => {
    const { day } = await seedPlanDay();
    const [first, second] = await Promise.all([
      repos.tasks.create({
        planDayId: day.id,
        title: "Первая",
        estimateMinutes: 30,
      }),
      repos.tasks.create({
        planDayId: day.id,
        title: "Вторая",
        estimateMinutes: 45,
      }),
    ]);
    const keys = [first.key, second.key].sort();
    expect(keys).toEqual(["DEV-001", "DEV-002"]);
    expect(first.key).not.toBe(second.key);
  });

  it("отклоняет неуникальный PullRequest owner/repo/number", async () => {
    const { day } = await seedPlanDay();
    const task = await repos.tasks.create({
      planDayId: day.id,
      title: "Задача с PR",
      estimateMinutes: 20,
    });
    const other = await repos.tasks.create({
      planDayId: day.id,
      title: "Другая задача",
      estimateMinutes: 20,
    });
    await repos.pullRequests.create({
      taskId: task.id,
      owner: "ascent",
      repo: "tracker",
      number: 17,
    });
    await expect(
      repos.pullRequests.create({
        taskId: other.id,
        owner: "ascent",
        repo: "tracker",
        number: 17,
      }),
    ).rejects.toBeInstanceOf(UniqueConflictError);
    const stored = await repos.pullRequests.findByOwnerRepoNumber(
      "ascent",
      "tracker",
      17,
    );
    expect(stored?.taskId).toBe(task.id);
  });

  it("не сдвигает DATE из-за пояса", async () => {
    const { plan, day } = await seedPlanDay("2027-03-10");
    const task = await repos.tasks.create({
      planDayId: day.id,
      title: "Дата работы",
      estimateMinutes: 15,
    });
    const worklog = await repos.worklogs.create({
      taskId: task.id,
      workedOn: "2027-03-10",
      minutes: 35,
    });

    expect(plan.startsOn).toBe("2027-01-01");
    expect(day.date).toBe("2027-03-10");
    expect(worklog.workedOn).toBe("2027-03-10");

    await sql.query("SET TIME ZONE 'Pacific/Kiritimati'");
    const east = await sql.query<{ date: string; worked: string; starts: string }>(
      `SELECT d.date::text AS date, w."workedOn"::text AS worked, p."startsOn"::text AS starts
       FROM plan_day d
       JOIN plan p ON p.id = d."planId"
       JOIN task t ON t."planDayId" = d.id
       JOIN worklog w ON w."taskId" = t.id
       WHERE d.id = $1`,
      [day.id],
    );
    expect(east.rows[0]).toEqual({
      date: "2027-03-10",
      worked: "2027-03-10",
      starts: "2027-01-01",
    });

    await sql.query("SET TIME ZONE 'America/Los_Angeles'");
    const west = await sql.query<{ date: string; worked: string }>(
      `SELECT date::text AS date, "workedOn"::text AS worked
       FROM plan_day d
       JOIN task t ON t."planDayId" = d.id
       JOIN worklog w ON w."taskId" = t.id
       WHERE d.id = $1`,
      [day.id],
    );
    expect(west.rows[0]).toEqual({
      date: "2027-03-10",
      worked: "2027-03-10",
    });

    const rereadDay = await repos.planDays.findById(day.id);
    const rereadWorklog = await repos.worklogs.findById(worklog.id);
    expect(rereadDay?.date).toBe("2027-03-10");
    expect(rereadWorklog?.workedOn).toBe("2027-03-10");

    const types = await sql.query<{ column_name: string; data_type: string }>(
      `SELECT column_name, data_type
       FROM information_schema.columns
       WHERE table_schema = 'public'
         AND (
           (table_name = 'plan' AND column_name IN ('startsOn', 'endsOn'))
           OR (table_name = 'plan_day' AND column_name = 'date')
           OR (table_name = 'worklog' AND column_name = 'workedOn')
           OR (table_name = 'assessment' AND column_name = 'assessedOn')
         )
       ORDER BY table_name, column_name`,
    );
    expect(types.rows.every((row) => row.data_type === "date")).toBe(true);

    const stamps = await sql.query<{ data_type: string }>(
      `SELECT data_type
       FROM information_schema.columns
       WHERE table_schema = 'public'
         AND table_name = 'plan'
         AND column_name = 'createdAt'`,
    );
    expect(stamps.rows[0]?.data_type).toBe("timestamp with time zone");
  });
});
