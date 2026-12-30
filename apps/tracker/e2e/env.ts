export const TEST_DATABASE_URL =
  process.env["TEST_DATABASE_URL"] ??
  "postgresql://ascent:ascent@127.0.0.1:55432/ascent_test";

export const ORDINARY_DATABASE_URL =
  process.env["DATABASE_URL"] ??
  "postgresql://ascent:ascent@127.0.0.1:55432/ascent";

export const E2E_PORT = 3010;
export const E2E_BASE_URL = `http://127.0.0.1:${E2E_PORT}`;

export function assertProjectTestDatabase(url: string): void {
  const parsed = new URL(url);
  if (parsed.hostname !== "127.0.0.1" && parsed.hostname !== "localhost") {
    throw new Error(`E2E только на локальной БД проекта: ${url}`);
  }
  if (parsed.port !== "55432") {
    throw new Error(`E2E только на порту 55432: ${url}`);
  }
  if (parsed.pathname !== "/ascent_test") {
    throw new Error(`E2E только в базе ascent_test: ${url}`);
  }
}

export function assertOrdinaryReadUrl(url: string): void {
  const parsed = new URL(url);
  if (parsed.port !== "55432" || parsed.pathname !== "/ascent") {
    throw new Error(`Снимок обычной БД только для ascent на 55432: ${url}`);
  }
}
