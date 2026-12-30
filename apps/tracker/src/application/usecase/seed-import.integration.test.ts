import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { config } from "dotenv";
import pg from "pg";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { createPrismaRepositories } from "../../adapter/prisma";
import { parseTrackerYaml } from "../../adapter/yaml/tracker-yaml";
import { createTrackerDb, type TrackerDb } from "../../prisma/db";
import { getOverviewScreen } from "./get-overview";
import { getShell } from "./get-shell";
import { hasDemoData } from "./has-demo-data";
import { importTrackerYaml } from "./import-tracker-yaml";
import { seedDemo } from "./seed-demo";
import { seedOrdinary } from "./seed-ordinary";
import { FakeGitHub } from "./testing/fake-github";
import type { TrackerPorts } from "./tracker-ports";
import type { Clock } from "../../port/clock";

config({ path: ".env" });
config({ path: "../../.env" });

const TEST_DATABASE_URL =
  process.env["TEST_DATABASE_URL"] ??
  "postgresql://ascent:ascent@127.0.0.1:55432/ascent_test";
const ORDINARY_DATABASE_URL =
  process.env["DATABASE_URL"] ??
  "postgresql://ascent:ascent@127.0.0.1:55432/ascent";

const here = dirname(fileURLToPath(import.meta.url));
const exampleYaml = parseTrackerYaml(
  readFileSync(join(here, "../../../demo/import-example.yaml"), "utf8"),
);
const demoYaml = parseTrackerYaml(
  readFileSync(join(here, "../../../demo/ascent-demo.yaml"), "utf8"),
);

const clock: Clock = {
  now() {
    return new Date("2026-12-30T12:00:00.000Z");
  },
};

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

function assertOrdinaryReadUrl(url: string): void {
  const parsed = new URL(url);
  if (parsed.port !== "55432" || parsed.pathname !== "/ascent") {
    throw new Error(`Снимок обычной БД только для ascent на 55432: ${url}`);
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

type OrdinarySnapshot = {
  tasks: string;
  worklogs: string;
  pullRequests: string;
  counts: string;
};

async function snapshotOrdinary(client: pg.Client): Promise<OrdinarySnapshot> {
  const counts = await client.query(`
    SELECT
      (SELECT count(*) FROM plan) AS plan,
      (SELECT count(*) FROM skill) AS skill,
      (SELECT count(*) FROM task) AS task,
      (SELECT count(*) FROM worklog) AS worklog,
      (SELECT count(*) FROM pull_request) AS pull_request
  `);
  const tasks = await client.query(
    `SELECT key, title, status, "estimateMinutes" FROM task ORDER BY key`,
  );
  const worklogs = await client.query(
    `SELECT "workedOn", minutes, comment FROM worklog ORDER BY "workedOn", minutes`,
  );
  const pullRequests = await client.query(
    `SELECT owner, repo, number FROM pull_request ORDER BY owner, repo, number`,
  );
  return {
    counts: JSON.stringify(counts.rows),
    tasks: JSON.stringify(tasks.rows),
    worklogs: JSON.stringify(worklogs.rows),
    pullRequests: JSON.stringify(pullRequests.rows),
  };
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

describe("seed и YAML на тестовой базе", () => {
  let db: TrackerDb;
  let sql: pg.Client;
  let ordinary: pg.Client;
  let ports: TrackerPorts;
  let ordinaryBefore: OrdinarySnapshot;

  beforeAll(async () => {
    assertProjectTestDatabase(TEST_DATABASE_URL);
    assertOrdinaryReadUrl(ORDINARY_DATABASE_URL);
    db = createTrackerDb(TEST_DATABASE_URL);
    sql = new pg.Client({ connectionString: TEST_DATABASE_URL });
    ordinary = new pg.Client({ connectionString: ORDINARY_DATABASE_URL });
    await sql.connect();
    await ordinary.connect();
    ports = portsFrom(db);
    ordinaryBefore = await snapshotOrdinary(ordinary);
  });

  beforeEach(async () => {
    await truncateTrackerTables(sql);
  });

  afterAll(async () => {
    const ordinaryAfter = await snapshotOrdinary(ordinary);
    expect(ordinaryAfter).toEqual(ordinaryBefore);
    await sql.end();
    await ordinary.end();
    await db.close();
  });

  it("повторный seed и повторный импорт не создают дубли", async () => {
    await seedOrdinary(ports);
    const plan = await ports.plans.findFirst();
    expect(plan).not.toBeNull();
    if (!plan) {
      return;
    }
    const days = await ports.planDays.listByPlan(plan.id);
    const skills = await ports.skills.listByPlan(plan.id);
    await seedOrdinary(ports);
    expect(await ports.planDays.listByPlan(plan.id)).toHaveLength(days.length);
    expect(await ports.skills.listByPlan(plan.id)).toHaveLength(skills.length);
    expect(await ports.tasks.list()).toHaveLength(0);

    await importTrackerYaml(ports, exampleYaml);
    await importTrackerYaml(ports, exampleYaml);
    expect(await ports.tasks.list()).toHaveLength(1);
    expect(await ports.worklogs.list()).toHaveLength(1);
    expect(await ports.pullRequests.list()).toHaveLength(1);
  });

  it("seed:demo не меняет обычную БД и повтор не плодит демо", async () => {
    const before = await snapshotOrdinary(ordinary);
    await seedDemo(ports, demoYaml);
    const taskCount = (await ports.tasks.list()).length;
    await seedDemo(ports, demoYaml);
    expect(await ports.tasks.list()).toHaveLength(taskCount);
    expect(taskCount).toBeGreaterThan(0);
    expect(await hasDemoData(ports)).toBe(true);
    expect(await snapshotOrdinary(ordinary)).toEqual(before);
    expect(before.tasks).toBe(ordinaryBefore.tasks);
  });

  it("пустая база открывается без демо-активности", async () => {
    await seedOrdinary(ports);
    const shell = await getShell(ports, clock);
    const overview = await getOverviewScreen(ports, undefined, clock);
    expect(await ports.tasks.list()).toHaveLength(0);
    expect(await hasDemoData(ports)).toBe(false);
    expect(shell.demoPresent).toBe(false);
    expect(overview.selectedDate).toBe("2027-01-01");
    expect(overview.dayTasks).toHaveLength(0);
  });
});
