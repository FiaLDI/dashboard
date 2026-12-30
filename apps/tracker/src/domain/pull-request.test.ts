import { describe, expect, it } from "vitest";
import { ValidationError } from "./errors";
import {
  parsePullRequestRef,
  parseTaskKeysFromBranch,
  parseTaskKeysFromTitle,
  resolvePullRequestTaskKey,
} from "./pull-request";

describe("разбор номера или URL pull request", () => {
  it("читает GitHub URL", () => {
    expect(
      parsePullRequestRef({
        numberOrUrl: "https://github.com/Ascent/Tracker/pull/24",
      }),
    ).toEqual({
      owner: "ascent",
      repo: "tracker",
      number: 24,
      url: "https://github.com/ascent/tracker/pull/24",
    });
  });

  it("читает номер вместе с owner и repo", () => {
    expect(
      parsePullRequestRef({
        numberOrUrl: "#17",
        owner: "ascent",
        repo: "tracker",
      }),
    ).toEqual({
      owner: "ascent",
      repo: "tracker",
      number: 17,
      url: "https://github.com/ascent/tracker/pull/17",
    });
  });

  it("отклоняет номер без репозитория", () => {
    expect(() => parsePullRequestRef({ numberOrUrl: "17" })).toThrow(
      ValidationError,
    );
  });
});

describe("ключ задачи в pull request", () => {
  it("читает [DEV-024] в заголовке и feature/DEV-024-... в ветке", () => {
    expect(parseTaskKeysFromTitle("Fix queue [DEV-024]")).toEqual(["DEV-024"]);
    expect(parseTaskKeysFromBranch("feature/DEV-024-retry")).toEqual(["DEV-024"]);
    expect(
      resolvePullRequestTaskKey({
        title: "[DEV-024] очередь",
        headRef: "feature/DEV-024-retry",
      }),
    ).toEqual({ kind: "key", key: "DEV-024" });
  });

  it("требует ручной выбор при расхождении ключей", () => {
    expect(
      resolvePullRequestTaskKey({
        title: "[DEV-024] очередь",
        headRef: "feature/DEV-025-retry",
      }),
    ).toEqual({
      kind: "conflict",
      titleKeys: ["DEV-024"],
      branchKeys: ["DEV-025"],
    });
  });
});
