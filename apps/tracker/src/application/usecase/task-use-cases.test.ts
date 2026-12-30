import { describe, expect, it } from "vitest";
import { ValidationError } from "../../domain/errors";
import { changeTaskStatus } from "./change-task-status";
import { createTask } from "./create-task";
import { createWorklog } from "./create-worklog";
import { createMemoryPorts } from "./testing/memory-repos";
import { updateTask } from "./update-task";
import { updateWorklog } from "./update-worklog";

describe("use case задач: минуты и статусы", () => {
  it("отклоняет нулевую и отрицательную оценку", async () => {
    const ports = createMemoryPorts();
    await expect(
      createTask(ports, {
        title: "Нулевая оценка",
        plannedOn: "2027-01-01",
        estimateMinutes: 0,
      }),
    ).rejects.toBeInstanceOf(ValidationError);
    await expect(
      createTask(ports, {
        title: "Отрицательная оценка",
        plannedOn: "2027-01-01",
        estimateMinutes: -15,
      }),
    ).rejects.toBeInstanceOf(ValidationError);
    expect(ports.snapshot().tasks).toHaveLength(0);
  });

  it("отклоняет нулевое и отрицательное время worklog", async () => {
    const ports = createMemoryPorts();
    const task = await createTask(ports, {
      title: "Учёт времени",
      plannedOn: "2027-01-01",
      estimateMinutes: 30,
    });
    await expect(
      createWorklog(ports, {
        taskId: task.id,
        workedOn: "2027-01-02",
        hours: 0,
        minutes: 0,
      }),
    ).rejects.toBeInstanceOf(ValidationError);
    await expect(
      createWorklog(ports, {
        taskId: task.id,
        workedOn: "2027-01-02",
        hours: -1,
        minutes: 10,
      }),
    ).rejects.toBeInstanceOf(ValidationError);
    await expect(
      createWorklog(ports, {
        taskId: task.id,
        workedOn: "2027-01-02",
        hours: 0,
        minutes: -5,
      }),
    ).rejects.toBeInstanceOf(ValidationError);
    expect(ports.snapshot().worklogs).toHaveLength(0);
  });

  it("закрывает задачу без PR и открывает снова", async () => {
    const ports = createMemoryPorts();
    const task = await createTask(ports, {
      title: "Закрытие без PR",
      plannedOn: "2027-01-01",
      estimateMinutes: 45,
    });
    expect(task.status).toBe("planned");

    const inProgress = await changeTaskStatus(ports, task.id, "in_progress");
    expect(inProgress.status).toBe("in_progress");

    const done = await changeTaskStatus(ports, task.id, "done");
    expect(done.status).toBe("done");
    expect(done.key).toBe("DEV-001");

    const reopened = await changeTaskStatus(ports, task.id, "planned");
    expect(reopened.status).toBe("planned");
    expect(reopened.key).toBe("DEV-001");
  });

  it("отклоняет неизвестный статус", async () => {
    const ports = createMemoryPorts();
    const task = await createTask(ports, {
      title: "Статус",
      plannedOn: "2027-01-01",
      estimateMinutes: 20,
    });
    await expect(
      changeTaskStatus(ports, task.id, "archived"),
    ).rejects.toBeInstanceOf(ValidationError);
  });

  it("создание задачи сохраняет тип", async () => {
    const ports = createMemoryPorts();
    const designed = await createTask(ports, {
      title: "Спроектировать границы",
      plannedOn: "2027-01-01",
      estimateMinutes: 40,
      type: "design",
    });
    expect(designed.type).toBe("design");
    expect(designed.estimateMinutes).toBe(40);
    expect(designed.status).toBe("planned");

    const fallback = await createTask(ports, {
      title: "Без явного типа",
      plannedOn: "2027-01-01",
      estimateMinutes: 25,
    });
    expect(fallback.type).toBe("practice");
  });

  it("отклоняет неизвестный тип", async () => {
    const ports = createMemoryPorts();
    await expect(
      createTask(ports, {
        title: "Неизвестный тип",
        plannedOn: "2027-01-01",
        estimateMinutes: 20,
        type: "lecture",
      }),
    ).rejects.toBeInstanceOf(ValidationError);
    expect(ports.snapshot().tasks).toHaveLength(0);
  });

  it("дополнительные навыки не умножают оценку", async () => {
    const ports = createMemoryPorts();
    const task = await createTask(ports, {
      title: "Оценка одна",
      plannedOn: "2027-01-01",
      estimateMinutes: 90,
      extraSkillIds: ["skill-a", "skill-b"],
    });
    const updated = await updateTask(ports, {
      id: task.id,
      title: task.title,
      plannedOn: "2027-01-01",
      estimateMinutes: 90,
      extraSkillIds: ["skill-a", "skill-b", "skill-c"],
    });
    expect(updated.estimateMinutes).toBe(90);
    expect(updated.extraSkillIds).toHaveLength(3);
  });

  it("правка worklog тоже отклоняет нулевое время", async () => {
    const ports = createMemoryPorts();
    const task = await createTask(ports, {
      title: "Правка времени",
      plannedOn: "2027-01-01",
      estimateMinutes: 30,
    });
    const worklog = await createWorklog(ports, {
      taskId: task.id,
      workedOn: "2027-01-03",
      hours: 1,
      minutes: 5,
    });
    await expect(
      updateWorklog(ports, {
        id: worklog.id,
        workedOn: "2027-01-03",
        hours: 0,
        minutes: 0,
      }),
    ).rejects.toBeInstanceOf(ValidationError);
    const stored = await ports.worklogs.findById(worklog.id);
    expect(stored?.minutes).toBe(65);
  });
});
