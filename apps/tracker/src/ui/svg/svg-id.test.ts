import { describe, expect, it } from "vitest";
import { svgSafeId } from "./svg-id";

describe("svg id", () => {
  it("убирает символы React useId и сохраняет уникальный префикс", () => {
    expect(svgSafeId(":r1:", "ascent-mist")).toBe("ascent-mist-r1");
    expect(svgSafeId(":r2:", "ascent-mist")).not.toBe(
      svgSafeId(":r1:", "ascent-mist"),
    );
  });
});
