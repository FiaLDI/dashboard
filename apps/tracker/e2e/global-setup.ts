import {
  migrateTestDatabase,
  readOrdinarySnapshot,
  resetAndSeedOrdinary,
  saveOrdinarySnapshot,
} from "./db";
import { assertProjectTestDatabase, TEST_DATABASE_URL } from "./env";

export default async function globalSetup(): Promise<void> {
  assertProjectTestDatabase(TEST_DATABASE_URL);
  const ordinary = await readOrdinarySnapshot();
  saveOrdinarySnapshot(ordinary);
  migrateTestDatabase();
  await resetAndSeedOrdinary();
}
