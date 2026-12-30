import { describe, expect, it } from "vitest";
import { getShell } from "../application/usecase/get-shell";
import { createMemoryPorts } from "../application/usecase/testing/memory-repos";
import type { Clock } from "../port/clock";

const clock: Clock = {
  now() {
    return new Date("2026-12-30T12:00:00.000Z");
  },
};

describe("оболочка", () => {
  it("на пустой базе открывает ближайшую границу периода без демо", async () => {
    const ports = createMemoryPorts();
    const shell = await getShell(ports, clock);

    expect(shell.interfaceDate).toBe("2027-01-01");
    expect(shell.periodStartsOn).toBe("2027-01-01");
    expect(shell.demoPresent).toBe(false);
  });
});
