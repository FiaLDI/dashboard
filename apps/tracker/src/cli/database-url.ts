const PROJECT_HOSTS = new Set(["127.0.0.1", "localhost"]);
const PROJECT_PORT = "55432";
const ORDINARY_DATABASE = "ascent";
const DEMO_DATABASES = new Set(["ascent_test", "ascent_demo"]);

export function parseDatabaseUrl(url: string): URL {
  try {
    return new URL(url);
  } catch {
    throw new Error(`Некорректный DATABASE_URL: ${url}`);
  }
}

export function databaseName(url: string): string {
  return parseDatabaseUrl(url).pathname.replace(/^\//, "");
}

export function assertProjectPostgres(url: string): void {
  const parsed = parseDatabaseUrl(url);
  if (!PROJECT_HOSTS.has(parsed.hostname)) {
    throw new Error(`Разрешён только PostgreSQL этого проекта на localhost: ${url}`);
  }
  if (parsed.port !== PROJECT_PORT) {
    throw new Error(`Разрешён только порт 55432 этого проекта: ${url}`);
  }
}

export function assertOrdinaryDatabase(url: string): void {
  assertProjectPostgres(url);
  if (databaseName(url) !== ORDINARY_DATABASE) {
    throw new Error(`Обычный seed работает только с базой ascent: ${url}`);
  }
}

export function assertDemoDatabase(url: string): void {
  assertProjectPostgres(url);
  const name = databaseName(url);
  if (name === ORDINARY_DATABASE) {
    throw new Error(
      "seed:demo запрещено запускать на обычной базе ascent. Используйте ascent_test.",
    );
  }
  if (!DEMO_DATABASES.has(name)) {
    throw new Error(
      `seed:demo работает только с ascent_test или ascent_demo, получено: ${name}`,
    );
  }
}

export function readOrdinaryDatabaseUrl(
  env: Record<string, string | undefined> = process.env,
): string {
  const url = env["DATABASE_URL"];
  if (!url) {
    throw new Error("Не задан DATABASE_URL");
  }
  assertOrdinaryDatabase(url);
  return url;
}

export function readDemoDatabaseUrl(
  env: Record<string, string | undefined> = process.env,
): string {
  const url =
    env["DEMO_DATABASE_URL"] ??
    env["TEST_DATABASE_URL"] ??
    "postgresql://ascent:ascent@127.0.0.1:55432/ascent_test";
  assertDemoDatabase(url);
  return url;
}
