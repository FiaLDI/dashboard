import { describe, expect, it } from "vitest";
import {
  assertDemoDatabase,
  assertOrdinaryDatabase,
  readDemoDatabaseUrl,
} from "./database-url";

describe("URL баз seed", () => {
  it("обычный seed принимает только ascent на 55432", () => {
    expect(() =>
      assertOrdinaryDatabase("postgresql://ascent:ascent@127.0.0.1:55432/ascent"),
    ).not.toThrow();
    expect(() =>
      assertOrdinaryDatabase(
        "postgresql://ascent:ascent@127.0.0.1:55432/ascent_test",
      ),
    ).toThrow(/ascent/);
  });

  it("seed:demo отвергает обычную базу ascent", () => {
    expect(() =>
      assertDemoDatabase("postgresql://ascent:ascent@127.0.0.1:55432/ascent"),
    ).toThrow(/ascent/);
    expect(() =>
      assertDemoDatabase("postgresql://ascent:ascent@127.0.0.1:55432/ascent_test"),
    ).not.toThrow();
    expect(() =>
      assertDemoDatabase("postgresql://ascent:ascent@127.0.0.1:5432/ascent_test"),
    ).toThrow(/55432/);
  });

  it("по умолчанию demo URL указывает на ascent_test", () => {
    expect(readDemoDatabaseUrl({})).toBe(
      "postgresql://ascent:ascent@127.0.0.1:55432/ascent_test",
    );
  });
});
