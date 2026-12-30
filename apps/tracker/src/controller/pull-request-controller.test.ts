import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const here = dirname(fileURLToPath(import.meta.url));

describe("controller pull requests", () => {
  it("controller вызывает use case без Prisma", () => {
    const source = readFileSync(join(here, "pull-request-controller.ts"), "utf8");
    expect(source).toMatch(/getPullRequestsScreen/);
    expect(source).toMatch(/trackerPorts/);
    expect(source).not.toMatch(/@prisma\//);
    expect(source).not.toMatch(/prisma\/db/);
    expect(source).not.toMatch(/adapter\/prisma/);
  });

  it("экран реестра показывает состояние, ссылку и переход в задачу", () => {
    const source = readFileSync(
      join(here, "../ui/pages/PullRequestsView.tsx"),
      "utf8",
    );
    expect(source).toMatch(/stateLabel/);
    expect(source).toMatch(/pullRequest\.url/);
    expect(source).toMatch(/\/tasks\?task=/);
    expect(source).toMatch(/Перенести на эту задачу|Перенести/);
    expect(source).toMatch(/Синхронизировать/);
    expect(source).not.toMatch(/GITHUB_TOKEN/);
    expect(source).not.toMatch(/adapter\/github/);
  });
});
