import { describe, expect, it } from "vitest";
import {
  boardDateHref,
  chartMaxMinutes,
  keyboardMoveTarget,
  planFactBarHeights,
  selectBoardDate,
} from "./board-navigation";

describe("выбор дня и перенос с клавиатуры", () => {
  it("выбирает день внутри периода и отсекает дату вне плана", () => {
    expect(selectBoardDate("2027-03-10", "2027-01-01", "2027-06-30")).toBe(
      "2027-03-10",
    );
    expect(selectBoardDate("2026-12-31", "2027-01-01", "2027-06-30")).toBe(
      "2027-01-01",
    );
    expect(selectBoardDate("не дата", "2027-01-01", "2027-06-30")).toBeNull();
    expect(boardDateHref("/", "2027-03-11")).toBe("/?date=2027-03-11");
    expect(boardDateHref("/calendar", "2027-03-11")).toBe(
      "/calendar?date=2027-03-11",
    );
  });

  it("переносит задачу стрелками и не выходит за период", () => {
    expect(
      keyboardMoveTarget("2027-03-10", "ArrowRight", "2027-01-01", "2027-06-30"),
    ).toBe("2027-03-11");
    expect(
      keyboardMoveTarget("2027-03-10", "ArrowLeft", "2027-01-01", "2027-06-30"),
    ).toBe("2027-03-09");
    expect(
      keyboardMoveTarget("2027-01-01", "ArrowLeft", "2027-01-01", "2027-06-30"),
    ).toBeNull();
    expect(
      keyboardMoveTarget("2027-03-10", "Enter", "2027-01-01", "2027-06-30"),
    ).toBeNull();
  });

  it("при факте выше плана отметка плана остаётся на своей высоте", () => {
    const heights = planFactBarHeights(30, 90, 90);
    expect(heights.fact).toBe(100);
    expect(heights.plan).toBeCloseTo(33.333, 2);
    expect(heights.planMark).toBe(heights.plan);
    expect(
      chartMaxMinutes([
        { planMinutes: 30, factMinutes: 90 },
        { planMinutes: 45, factMinutes: 10 },
      ]),
    ).toBe(90);
  });
});
