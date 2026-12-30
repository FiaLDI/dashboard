import { spawnSync } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { config } from "dotenv";
import pg from "pg";
import { seedOrdinary } from "../src/application/usecase/seed-ordinary";
import { cliPorts } from "../src/cli/ports";
import {
  assertOrdinaryReadUrl,
  assertProjectTestDatabase,
  ORDINARY_DATABASE_URL,
  TEST_DATABASE_URL,
} from "./env";

config({ path: ".env" });
config({ path: "../../.env" });

const trackerRoot = process.cwd();
export const SNAPSHOT_PATH = join(trackerRoot, "e2e/.ordinary-snapshot.json");

export type OrdinarySnapshot = {
  counts: string;
  tasks: string;
  worklogs: string;
  pullRequests: string;
};

export async function truncateTrackerTables(client: pg.Client): Promise<void> {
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

export async function snapshotOrdinary(
  client: pg.Client,
): Promise<OrdinarySnapshot> {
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

export async function withClient<T>(
  url: string,
  run: (client: pg.Client) => Promise<T>,
): Promise<T> {
  const client = new pg.Client({ connectionString: url });
  await client.connect();
  try {
    return await run(client);
  } finally {
    await client.end();
  }
}

export async function readOrdinarySnapshot(): Promise<OrdinarySnapshot> {
  assertOrdinaryReadUrl(ORDINARY_DATABASE_URL);
  return withClient(ORDINARY_DATABASE_URL, snapshotOrdinary);
}

export function saveOrdinarySnapshot(snapshot: OrdinarySnapshot): void {
  mkdirSync(dirname(SNAPSHOT_PATH), { recursive: true });
  writeFileSync(SNAPSHOT_PATH, JSON.stringify(snapshot, null, 2));
}

export function loadOrdinarySnapshot(): OrdinarySnapshot {
  return JSON.parse(readFileSync(SNAPSHOT_PATH, "utf8")) as OrdinarySnapshot;
}

export function migrateTestDatabase(): void {
  assertProjectTestDatabase(TEST_DATABASE_URL);
  const result = spawnSync("pnpm", ["exec", "prisma", "db", "migrate"], {
    cwd: trackerRoot,
    env: { ...process.env, DATABASE_URL: TEST_DATABASE_URL },
    encoding: "utf8",
  });
  if (result.status !== 0) {
    throw new Error(
      `Миграции ascent_test не применились:\n${result.stdout}\n${result.stderr}`,
    );
  }
}

export async function resetAndSeedOrdinary(): Promise<void> {
  assertProjectTestDatabase(TEST_DATABASE_URL);
  await withClient(TEST_DATABASE_URL, truncateTrackerTables);
  const { db, ports } = cliPorts(TEST_DATABASE_URL);
  try {
    await seedOrdinary(ports);
  } finally {
    await db.close();
  }
}

export async function countTestRows(): Promise<{
  tasks: number;
  worklogs: number;
  pullRequests: number;
}> {
  assertProjectTestDatabase(TEST_DATABASE_URL);
  return withClient(TEST_DATABASE_URL, async (client) => {
    const result = await client.query(`
      SELECT
        (SELECT count(*)::int FROM task) AS tasks,
        (SELECT count(*)::int FROM worklog) AS worklogs,
        (SELECT count(*)::int FROM pull_request) AS "pullRequests"
    `);
    const row = result.rows[0] as {
      tasks: number;
      worklogs: number;
      pullRequests: number;
    };
    return row;
  });
}

export function importYamlIntoTestDb(filePath: string): string {
  assertProjectTestDatabase(TEST_DATABASE_URL);
  const result = spawnSync(
    "pnpm",
    ["exec", "tsx", "src/cli/import-yaml.ts", filePath],
    {
      cwd: trackerRoot,
      env: { ...process.env, DATABASE_URL: TEST_DATABASE_URL },
      encoding: "utf8",
    },
  );
  if (result.status !== 0) {
    throw new Error(`Импорт YAML не удался:\n${result.stdout}\n${result.stderr}`);
  }
  return `${result.stdout}${result.stderr}`;
}

export function seedDemoIntoTestDb(): void {
  assertProjectTestDatabase(TEST_DATABASE_URL);
  const result = spawnSync("pnpm", ["seed:demo"], {
    cwd: trackerRoot,
    env: {
      ...process.env,
      DEMO_DATABASE_URL: TEST_DATABASE_URL,
      TEST_DATABASE_URL,
    },
    encoding: "utf8",
  });
  if (result.status !== 0) {
    throw new Error(`seed:demo не удался:\n${result.stdout}\n${result.stderr}`);
  }
}
