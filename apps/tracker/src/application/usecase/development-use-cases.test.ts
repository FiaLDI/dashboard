import { describe, expect, it } from "vitest";
import { ValidationError } from "../../domain/errors";
import { currentSkillScore } from "../../domain/skill-score";
import { changePlanGrade } from "./change-plan-grade";
import { changeTaskStatus } from "./change-task-status";
import { createTask } from "./create-task";
import { createWorklog } from "./create-worklog";
import { ensurePlanStructure } from "./ensure-plan-structure";
import { recordAssessment } from "./record-assessment";
import { saveMonthPlan } from "./save-month-plan";
import { saveSkillBudgets } from "./save-skill-budgets";
import { createMemoryPorts } from "./testing/memory-repos";

describe("план, проверки и грейд", () => {
  it("отказывается сохранять бюджеты, если суммы не сходятся", async () => {
    const ports = createMemoryPorts();
    const plan = await ensurePlanStructure(ports);
    const months = await ports.plans.listMonthBudgets(plan.id);
    const january = months.find((item) => item.month === 1);
    expect(january).toBeDefined();

    await expect(
      saveMonthPlan(ports, {
        year: 2027,
        month: 1,
        topic: "Тема января",
        hours: 27,
        minutes: 0,
      }),
    ).rejects.toBeInstanceOf(ValidationError);

    const afterMonth = await ports.plans.listMonthBudgets(plan.id);
    expect(afterMonth.find((item) => item.month === 1)?.budgetMinutes).toBe(
      january?.budgetMinutes,
    );
    expect(afterMonth.find((item) => item.month === 1)?.topic).toBe("");

    const skills = await ports.skills.listByPlan(plan.id);
    await expect(
      saveSkillBudgets(
        ports,
        skills.map((skill, index) => ({
          skillId: skill.id,
          hours: index === 0 ? 35 : Math.floor(skill.budgetMinutes / 60),
          minutes: index === 0 ? 0 : skill.budgetMinutes % 60,
        })),
      ),
    ).rejects.toBeInstanceOf(ValidationError);

    const unchanged = await ports.skills.listByPlan(plan.id);
    expect(unchanged[0]?.budgetMinutes).toBe(skills[0]?.budgetMinutes);
  });

  it("две проверки одного навыка: текущий балл равен последней", async () => {
    const ports = createMemoryPorts();
    const plan = await ensurePlanStructure(ports);
    const skill = (await ports.skills.listByPlan(plan.id)).find(
      (item) => item.name === "PostgreSQL",
    );
    expect(skill).toBeDefined();
    if (!skill) {
      return;
    }

    await recordAssessment(ports, {
      assessedOn: "2027-01-30",
      kind: "question",
      cadence: "monthly",
      prompt: "Первая проверка PostgreSQL",
      results: [{ skillId: skill.id, score: 4 }],
    });
    await recordAssessment(ports, {
      assessedOn: "2027-02-27",
      kind: "experiment",
      cadence: "monthly",
      prompt: "Вторая проверка PostgreSQL",
      results: [{ skillId: skill.id, score: 5 }],
    });

    const assessments = await ports.assessments.list();
    const results = await ports.assessments.listAllResults();
    expect(currentSkillScore(skill, assessments, results)).toBe(5);
  });

  it("грейд меняется только вручную", async () => {
    const ports = createMemoryPorts();
    const plan = await ensurePlanStructure(ports);
    const skill = (await ports.skills.listByPlan(plan.id)).find(
      (item) => item.name === "PostgreSQL",
    );
    expect(skill).toBeDefined();
    if (!skill) {
      return;
    }

    const task = await createTask(ports, {
      title: "Разобрать границы модулей",
      plannedOn: "2027-01-04",
      estimateMinutes: 90,
      primarySkillId: skill.id,
    });
    await createWorklog(ports, {
      taskId: task.id,
      workedOn: "2027-01-04",
      hours: 2,
      minutes: 0,
    });
    await changeTaskStatus(ports, task.id, "done");
    await ports.pullRequests.create({
      taskId: task.id,
      owner: "ascent",
      repo: "tracker",
      number: 24,
    });

    const afterWork = await ports.plans.findById(plan.id);
    expect(afterWork?.startGrade).toBe("middle");
    expect(afterWork?.targetGrade).toBe("middle_plus");
    const assessments = await ports.assessments.list();
    const results = await ports.assessments.listAllResults();
    expect(currentSkillScore(skill, assessments, results)).toBe(skill.startScore);

    const updated = await changePlanGrade(ports, {
      startGrade: "middle_plus",
      targetGrade: "senior",
    });
    expect(updated.startGrade).toBe("middle_plus");
    expect(updated.targetGrade).toBe("senior");
    expect(currentSkillScore(skill, assessments, results)).toBe(skill.startScore);
  });

  it("достраивает месяцы и навыки, не трогая существующие задачи", async () => {
    const ports = createMemoryPorts();
    const task = await createTask(ports, {
      title: "Разобрать границы модулей",
      plannedOn: "2027-01-04",
      estimateMinutes: 45,
    });
    await ensurePlanStructure(ports);
    await ensurePlanStructure(ports);

    const plan = await ports.plans.findFirst();
    expect(plan).not.toBeNull();
    if (!plan) {
      return;
    }
    expect(await ports.plans.listMonthBudgets(plan.id)).toHaveLength(8);
    expect(await ports.skills.listByPlan(plan.id)).toHaveLength(8);
    expect(ports.snapshot().tasks).toHaveLength(1);
    expect(ports.snapshot().tasks[0]?.key).toBe(task.key);
    expect(await ports.assessments.list()).toHaveLength(0);
  });
});
