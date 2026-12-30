import { loadOrdinarySnapshot, readOrdinarySnapshot } from "./db";

export default async function globalTeardown(): Promise<void> {
  const before = loadOrdinarySnapshot();
  const after = await readOrdinarySnapshot();
  if (JSON.stringify(before) !== JSON.stringify(after)) {
    throw new Error(
      `Обычная база ascent изменилась во время e2e.\nДо: ${JSON.stringify(before)}\nПосле: ${JSON.stringify(after)}`,
    );
  }
}
