import { describe, expect, it } from "vitest";
import {
  factMinutesOnDate,
  plannedMinutesOnDate,
} from "../../domain/plan-fact";
import { createTask } from "./create-task";
import { createWorklog } from "./create-worklog";
import { moveTask } from "./move-task";
import { createMemoryPorts } from "./testing/memory-repos";

describe("перенос задачи", () => {
  it("план 11 марта растёт после переноса, факт 10 марта не уезжает", async () => {
    const ports = createMemoryPorts();
    const task = await createTask(ports, {
      title: "Разобрать гарантии доставки",
      plannedOn: "2027-03-10",
      estimateMinutes: 90,
    });
    await createWorklog(ports, {
      taskId: task.id,
      workedOn: "2027-03-10",
      hours: 0,
      minutes: 35,
    });
    const pullRequest = await ports.pullRequests.create({
      taskId: task.id,
      owner: "ascent",
      repo: "tracker",
      number: 24,
    });

    const before = ports.snapshot();
    expect(
      plannedMinutesOnDate("2027-03-10", before.tasks, before.days),
    ).toBe(90);
    expect(
      plannedMinutesOnDate("2027-03-11", before.tasks, before.days),
    ).toBe(0);
    expect(factMinutesOnDate("2027-03-10", before.worklogs)).toBe(35);

    const moved = await moveTask(ports, {
      id: task.id,
      plannedOn: "2027-03-11",
    });
    const after = ports.snapshot();
    const storedLogs = await ports.worklogs.listByTask(task.id);
    const storedPr = await ports.pullRequests.findById(pullRequest.id);

    expect(moved.key).toBe(task.key);
    expect(moved.id).toBe(task.id);
    expect(
      plannedMinutesOnDate("2027-03-11", after.tasks, after.days),
    ).toBe(90);
    expect(
      plannedMinutesOnDate("2027-03-10", after.tasks, after.days),
    ).toBe(0);
    expect(factMinutesOnDate("2027-03-10", after.worklogs)).toBe(35);
    expect(factMinutesOnDate("2027-03-11", after.worklogs)).toBe(0);
    expect(storedLogs).toHaveLength(1);
    expect(storedLogs[0]?.workedOn).toBe("2027-03-10");
    expect(storedLogs[0]?.minutes).toBe(35);
    expect(storedPr?.taskId).toBe(task.id);
    expect(storedPr?.number).toBe(24);
  });
});
