import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { parseTrackerYaml } from "../../adapter/yaml/tracker-yaml";
import { DEMO_DATE, DEMO_SIGNATURE_TITLE } from "../../domain/demo";
import { ValidationError } from "../../domain/errors";
import { currentSkillScore } from "../../domain/skill-score";
import { createTask } from "./create-task";
import { getAssessmentsScreen } from "./get-assessments-screen";
import { getOverviewScreen } from "./get-overview";
import { getShell } from "./get-shell";
import { hasDemoData } from "./has-demo-data";
import { importTrackerYaml } from "./import-tracker-yaml";
import { seedDemo } from "./seed-demo";
import { seedOrdinary } from "./seed-ordinary";
import { createMemoryPorts } from "./testing/memory-repos";
import type { Clock } from "../../port/clock";

const here = dirname(fileURLToPath(import.meta.url));
const exampleYaml = readFileSync(
  join(here, "../../../demo/import-example.yaml"),
  "utf8",
);
const demoYaml = readFileSync(join(here, "../../../demo/ascent-demo.yaml"), "utf8");

const clock: Clock = {
  now() {
    return new Date("2026-12-30T12:00:00.000Z");
  },
};

describe("обычный seed и YAML", () => {
  it("повторный seed не создаёт дубли и не добавляет задачи", async () => {
    const ports = createMemoryPorts();
    await seedOrdinary(ports);
    const seeded = await ports.plans.findFirst();
    expect(seeded).not.toBeNull();
    if (!seeded) {
      return;
    }
    const firstDays = (await ports.planDays.listByPlan(seeded.id)).length;
    const firstSkills = (await ports.skills.listByPlan(seeded.id)).length;
    await seedOrdinary(ports);
    const plan = await ports.plans.findFirst();
    expect(plan).not.toBeNull();
    if (!plan) {
      return;
    }
    expect(await ports.planDays.listByPlan(plan.id)).toHaveLength(firstDays);
    expect(await ports.skills.listByPlan(plan.id)).toHaveLength(firstSkills);
    expect(await ports.tasks.list()).toHaveLength(0);
    expect(firstDays).toBe(243);
    expect(firstSkills).toBe(8);
  });

  it("повторный импорт YAML не создаёт дубли", async () => {
    const ports = createMemoryPorts();
    const document = parseTrackerYaml(exampleYaml);
    await importTrackerYaml(ports, document);
    await importTrackerYaml(ports, document);
    expect(await ports.tasks.list()).toHaveLength(1);
    expect(await ports.worklogs.list()).toHaveLength(1);
    expect(await ports.pullRequests.list()).toHaveLength(1);
    expect(await ports.assessments.list()).toHaveLength(2);
    expect(await ports.assessments.listAllResults()).toHaveLength(1);
    const stored = await ports.tasks.findByKey("DEV-001");
    expect(stored?.type).toBe("practice");
  });

  it("YAML без type даёт practice", async () => {
    const ports = createMemoryPorts();
    const document = parseTrackerYaml(`
tasks:
  - key: DEV-010
    title: "Пример поля title"
    plannedOn: "2027-01-04"
    estimateMinutes: 90
`);
    await importTrackerYaml(ports, document);
    const stored = await ports.tasks.findByKey("DEV-010");
    expect(stored?.type).toBe("practice");
  });

  it("YAML с type: design сохраняет design", async () => {
    const ports = createMemoryPorts();
    const document = parseTrackerYaml(`
tasks:
  - key: DEV-011
    title: "Пример поля title"
    plannedOn: "2027-01-04"
    estimateMinutes: 90
    type: design
`);
    await importTrackerYaml(ports, document);
    const stored = await ports.tasks.findByKey("DEV-011");
    expect(stored?.type).toBe("design");
  });

  it("YAML с results: [] создаёт запланированную проверку и не меняет балл", async () => {
    const ports = createMemoryPorts();
    await seedOrdinary(ports);
    const plan = await ports.plans.findFirst();
    expect(plan).not.toBeNull();
    if (!plan) {
      return;
    }
    const skill = (await ports.skills.listByPlan(plan.id)).find(
      (item) => item.name === "PostgreSQL",
    );
    expect(skill).toBeDefined();
    if (!skill) {
      return;
    }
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
    const imported = await importTrackerYaml(ports, document);
    expect(imported.createdAssessments).toBe(1);
    expect(await ports.assessments.list()).toHaveLength(1);
    expect(await ports.assessments.listAllResults()).toHaveLength(0);
    const assessments = await ports.assessments.list();
    const results = await ports.assessments.listAllResults();
    expect(currentSkillScore(skill, assessments, results)).toBe(skill.startScore);
    const screen = await getAssessmentsScreen(ports);
    const planned = screen.history.find(
      (item) => item.prompt === "Пример поля prompt",
    );
    expect(planned?.recorded).toBe(false);
    expect(planned?.results).toEqual([]);
  });

  it("YAML без поля results создаёт запланированную проверку", async () => {
    const ports = createMemoryPorts();
    const document = parseTrackerYaml(`
assessments:
  - assessedOn: "2027-01-30"
    kind: question
    cadence: monthly
    prompt: "Пример поля prompt"
    outcome: ""
    evidence: ""
`);
    await importTrackerYaml(ports, document);
    expect(await ports.assessments.list()).toHaveLength(1);
    expect(await ports.assessments.listAllResults()).toHaveLength(0);
  });

  it("YAML с баллами по-прежнему записывает результат", async () => {
    const ports = createMemoryPorts();
    await seedOrdinary(ports);
    const plan = await ports.plans.findFirst();
    expect(plan).not.toBeNull();
    if (!plan) {
      return;
    }
    const skill = (await ports.skills.listByPlan(plan.id)).find(
      (item) => item.name === "PostgreSQL",
    );
    expect(skill).toBeDefined();
    if (!skill) {
      return;
    }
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
        score: 4
`);
    await importTrackerYaml(ports, document);
    const storedResults = await ports.assessments.listAllResults();
    expect(storedResults).toHaveLength(1);
    expect(storedResults[0]?.score).toBe(4);
    const assessments = await ports.assessments.list();
    expect(currentSkillScore(skill, assessments, storedResults)).toBe(4);
    const screen = await getAssessmentsScreen(ports);
    expect(screen.history[0]?.recorded).toBe(true);
  });

  it("отклоняет outcome у проверки с пустыми results", async () => {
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
    const ports = createMemoryPorts();
    await expect(
      importTrackerYaml(ports, {
        assessments: [
          {
            assessedOn: "2027-01-30",
            kind: "question",
            cadence: "monthly",
            prompt: "Пример поля prompt",
            outcome: "Пример поля outcome",
            evidence: "",
            results: [],
          },
        ],
      }),
    ).rejects.toBeInstanceOf(ValidationError);
    expect(await ports.assessments.list()).toHaveLength(0);
  });

  it("повторный импорт запланированной проверки не создаёт дубль", async () => {
    const ports = createMemoryPorts();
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
    await importTrackerYaml(ports, document);
    const second = await importTrackerYaml(ports, document);
    expect(second.createdAssessments).toBe(0);
    expect(second.skippedAssessments).toBe(1);
    expect(await ports.assessments.list()).toHaveLength(1);
    expect(await ports.assessments.listAllResults()).toHaveLength(0);
  });

  it("повторный импорт не меняет тип уже существующей задачи", async () => {
    const ports = createMemoryPorts();
    await importTrackerYaml(
      ports,
      parseTrackerYaml(`
tasks:
  - key: DEV-012
    title: "Пример поля title"
    plannedOn: "2027-01-04"
    estimateMinutes: 90
    type: theory
`),
    );
    await importTrackerYaml(
      ports,
      parseTrackerYaml(`
tasks:
  - key: DEV-012
    title: "Другое название"
    plannedOn: "2027-01-04"
    estimateMinutes: 30
    type: design
`),
    );
    const stored = await ports.tasks.findByKey("DEV-012");
    expect(stored?.type).toBe("theory");
    expect(stored?.title).toBe("Пример поля title");
    expect(stored?.estimateMinutes).toBe(90);
    expect(await ports.tasks.list()).toHaveLength(1);
  });

  it("не затирает уже существующую задачу пользователя", async () => {
    const ports = createMemoryPorts();
    await seedOrdinary(ports);
    const plan = await ports.plans.findFirst();
    expect(plan).not.toBeNull();
    if (!plan) {
      return;
    }
    const skill = (await ports.skills.listByPlan(plan.id))[0];
    const created = await createTask(ports, {
      title: "Разобрать границы модулей",
      plannedOn: "2027-01-01",
      estimateMinutes: 45,
      primarySkillId: skill?.id,
    });
    await seedOrdinary(ports);
    const stored = await ports.tasks.findByKey(created.key);
    expect(stored?.title).toBe("Разобрать границы модулей");
    expect(await ports.tasks.list()).toHaveLength(1);
  });

  it("после seed принимает задачу июля", async () => {
    const ports = createMemoryPorts();
    await seedOrdinary(ports);
    await importTrackerYaml(
      ports,
      parseTrackerYaml(`
tasks:
  - key: DEV-162
    title: "Пример поля title"
    plannedOn: "2027-07-01"
    estimateMinutes: 60
    type: design
`),
    );
    const stored = await ports.tasks.findByKey("DEV-162");
    expect(stored?.title).toBe("Пример поля title");
    const plan = await ports.plans.findFirst();
    expect(plan?.endsOn).toBe("2027-08-31");
  });

  it("пустая база открывается без демо-активности", async () => {
    const ports = createMemoryPorts();
    await seedOrdinary(ports);
    const shell = await getShell(ports, clock);
    const overview = await getOverviewScreen(ports, undefined, clock);
    expect(await hasDemoData(ports)).toBe(false);
    expect(shell.demoPresent).toBe(false);
    expect(shell.interfaceDate).toBe("2027-01-01");
    expect(overview.selectedDate).toBe("2027-01-01");
    expect(overview.dayTasks).toHaveLength(0);
    expect(await ports.tasks.list()).toHaveLength(0);
  });

  it("демо поднимается отдельно и повтор не плодит задачи", async () => {
    const ports = createMemoryPorts();
    const document = parseTrackerYaml(demoYaml);
    await seedDemo(ports, document);
    const first = await ports.tasks.list();
    await seedDemo(ports, document);
    expect(await ports.tasks.list()).toHaveLength(first.length);
    expect(await hasDemoData(ports)).toBe(true);
    const overview = await getOverviewScreen(ports, undefined, clock);
    expect(overview.selectedDate).toBe(DEMO_DATE);
    expect(
      overview.dayTasks.some((task) => task.title === DEMO_SIGNATURE_TITLE),
    ).toBe(true);
  });
});
