import { CheckConstraintError, UniqueConflictError } from "../../domain/errors";

function sqlStateOf(error: unknown): string | undefined {
  let current: unknown = error;
  for (let depth = 0; depth < 6 && current; depth += 1) {
    if (typeof current === "object" && current !== null && "sqlState" in current) {
      const state = (current as { sqlState?: unknown }).sqlState;
      if (typeof state === "string") {
        return state;
      }
    }
    current = current instanceof Error ? current.cause : undefined;
  }
  return undefined;
}

export function rethrowMappedDbError(error: unknown, entity: string): never {
  const sqlState = sqlStateOf(error);
  if (sqlState === "23505") {
    throw new UniqueConflictError(entity, `Нарушена уникальность: ${entity}`);
  }
  if (sqlState === "23514") {
    throw new CheckConstraintError(entity, `Нарушено ограничение схемы: ${entity}`);
  }
  throw error;
}

export async function withMappedDbErrors<T>(
  entity: string,
  run: () => Promise<T>,
): Promise<T> {
  try {
    return await run();
  } catch (error) {
    rethrowMappedDbError(error, entity);
  }
}
