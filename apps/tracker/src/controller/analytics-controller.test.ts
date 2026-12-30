import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const here = dirname(fileURLToPath(import.meta.url));

describe("controller аналитики", () => {
  it("controller вызывает use case аналитики без Prisma", () => {
    const source = readFileSync(join(here, "analytics-controller.ts"), "utf8");
    expect(source).toMatch(/getAnalyticsScreen/);
    expect(source).toMatch(/trackerPorts/);
    expect(source).not.toMatch(/@prisma\//);
    expect(source).not.toMatch(/prisma\/db/);
    expect(source).not.toMatch(/adapter\/prisma/);
  });

  it("экран аналитики не содержит вторую формулу расчёта", () => {
    const source = readFileSync(
      join(here, "../ui/pages/AnalyticsView.tsx"),
      "utf8",
    );
    expect(source).not.toMatch(/budgetShare/);
    expect(source).not.toMatch(/completionInRange/);
    expect(source).not.toMatch(/factMinutesInRange/);
    expect(source).not.toMatch(/plannedMinutesInRange/);
    expect(source).not.toMatch(/estimateMinutes/);
    expect(source).toMatch(/data\.budgetPercentLabel/);
    expect(source).toMatch(/data\.completionLabel/);
    expect(source).toMatch(/перерасход/);
  });
});
