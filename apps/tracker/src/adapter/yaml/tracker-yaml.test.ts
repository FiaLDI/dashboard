import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { ValidationError } from "../../domain/errors";
import { parseTrackerYaml } from "./tracker-yaml";

const here = dirname(fileURLToPath(import.meta.url));
const exampleYaml = readFileSync(
  join(here, "../../../demo/import-example.yaml"),
  "utf8",
);
const demoYaml = readFileSync(join(here, "../../../demo/ascent-demo.yaml"), "utf8");

describe("разбор YAML трекера", () => {
  it("читает каркас полей без учебной программы", () => {
    const document = parseTrackerYaml(`
plan:
  startsOn: "2027-01-01"
  endsOn: "2027-06-30"
tasks:
  - key: DEV-001
    title: "Пример поля title"
    plannedOn: "2027-01-04"
    estimateMinutes: 90
    status: planned
`);
    expect(document.tasks).toHaveLength(1);
    expect(document.tasks?.[0]?.key).toBe("DEV-001");
    expect(document.tasks?.[0]?.title).toBe("Пример поля title");
    expect(document.tasks?.[0]?.type).toBeUndefined();
  });

  it("принимает type: design", () => {
    const document = parseTrackerYaml(`
tasks:
  - title: "Пример поля title"
    plannedOn: "2027-01-04"
    estimateMinutes: 90
    type: design
`);
    expect(document.tasks?.[0]?.type).toBe("design");
  });

  it("отклоняет неизвестный type", () => {
    expect(() =>
      parseTrackerYaml(`
tasks:
  - title: "Пример поля title"
    plannedOn: "2027-01-04"
    estimateMinutes: 90
    type: lecture
`),
    ).toThrow(ValidationError);
  });

  it("принимает запланированную проверку с пустым results", () => {
    const document = parseTrackerYaml(`
assessments:
  - assessedOn: "2027-01-30"
    kind: question
    cadence: monthly
    prompt: "Пример поля prompt"
    outcome: ""
    evidence: ""
    results: []
`);
    expect(document.assessments).toHaveLength(1);
    expect(document.assessments?.[0]?.results).toEqual([]);
    expect(document.assessments?.[0]?.prompt).toBe("Пример поля prompt");
  });

  it("считает отсутствие results пустым списком", () => {
    const document = parseTrackerYaml(`
assessments:
  - assessedOn: "2027-01-30"
    kind: question
    cadence: monthly
    prompt: "Пример поля prompt"
    outcome: ""
    evidence: ""
`);
    expect(document.assessments?.[0]?.results).toEqual([]);
  });

  it("отклоняет outcome у проверки без результатов", () => {
    expect(() =>
      parseTrackerYaml(`
assessments:
  - assessedOn: "2027-01-30"
    kind: question
    cadence: monthly
    prompt: "Пример поля prompt"
    outcome: "Пример поля outcome"
    evidence: ""
    results: []
`),
    ).toThrow(ValidationError);
  });

  it("по-прежнему читает проверку с баллами", () => {
    const document = parseTrackerYaml(`
assessments:
  - assessedOn: "2027-01-30"
    kind: question
    cadence: adhoc
    prompt: "Пример поля prompt"
    outcome: ""
    evidence: ""
    results:
      - skill: "PostgreSQL"
        score: 3
`);
    expect(document.assessments?.[0]?.results).toEqual([
      { skill: "PostgreSQL", score: 3 },
    ]);
  });

  it("читает обновлённый import-example.yaml", () => {
    const document = parseTrackerYaml(exampleYaml);
    expect(document.tasks).toHaveLength(1);
    expect(document.tasks?.[0]?.title).toBe("Пример поля title");
    expect(document.tasks?.[0]?.type).toBe("practice");
    expect(document.assessments).toHaveLength(2);
    const scored = document.assessments?.find(
      (item) => (item.results?.length ?? 0) > 0,
    );
    const planned = document.assessments?.find(
      (item) => (item.results?.length ?? 0) === 0,
    );
    expect(scored?.prompt).toBe("Пример поля prompt");
    expect(scored?.results).toEqual([{ skill: "PostgreSQL", score: 3 }]);
    expect(planned?.prompt).toBe("Пример поля prompt");
    expect(planned?.results).toEqual([]);
    expect(planned?.outcome ?? "").toBe("");
    expect(planned?.evidence ?? "").toBe("");
  });

  it("читает обновлённый ascent-demo.yaml", () => {
    const document = parseTrackerYaml(demoYaml);
    expect(document.demo).toBe(true);
    expect(document.tasks).toHaveLength(36);
    expect(document.tasks?.every((task) => task.type !== undefined)).toBe(true);
    expect(document.tasks?.[0]?.title).toBe("Спроектировать границы модулей");
    expect(document.tasks?.[0]?.type).toBe("design");
    expect(document.assessments).toHaveLength(3);
    expect(
      document.assessments?.every((item) => (item.results?.length ?? 0) > 0),
    ).toBe(true);
  });
});
