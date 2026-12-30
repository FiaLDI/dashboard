import { describe, expect, it } from "vitest";
import { ordinaryInterfaceDate, todayInTimeZone } from "./clock";

describe("стартовая дата интерфейса", () => {
  it("берёт сегодня в поясе плана", () => {
    const today = todayInTimeZone(
      "Europe/Moscow",
      new Date("2027-03-15T10:00:00.000Z"),
    );
    expect(today).toBe("2027-03-15");
    expect(ordinaryInterfaceDate(today, "2027-01-01", "2027-06-30")).toBe(
      "2027-03-15",
    );
  });

  it("до начала периода ставит ближайшую границу", () => {
    const today = todayInTimeZone(
      "Europe/Moscow",
      new Date("2026-12-30T12:00:00.000Z"),
    );
    expect(today).toBe("2026-12-30");
    expect(ordinaryInterfaceDate(today, "2027-01-01", "2027-06-30")).toBe(
      "2027-01-01",
    );
  });

  it("после конца периода ставит ближайшую границу", () => {
    expect(
      ordinaryInterfaceDate("2027-07-02", "2027-01-01", "2027-06-30"),
    ).toBe("2027-06-30");
  });
});
