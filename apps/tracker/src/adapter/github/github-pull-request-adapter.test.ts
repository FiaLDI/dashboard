import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import {
  GitHubAccessError,
  GitHubNotConfiguredError,
  GitHubRateLimitError,
  GitHubUnavailableError,
} from "../../domain/errors";
import { GitHubPullRequestAdapter } from "./github-pull-request-adapter";

const here = dirname(fileURLToPath(import.meta.url));

type StubResponse = {
  ok: boolean;
  status: number;
  headers: { get(name: string): string | null };
  json(): Promise<unknown>;
};

function jsonResponse(
  status: number,
  body: unknown,
  headers: Record<string, string> = {},
): StubResponse {
  return {
    ok: status >= 200 && status < 300,
    status,
    headers: {
      get(name: string) {
        return headers[name.toLowerCase()] ?? null;
      },
    },
    async json() {
      return body;
    },
  };
}

function readyAdapter(
  fetchFn: (input: string) => Promise<StubResponse>,
): GitHubPullRequestAdapter {
  return new GitHubPullRequestAdapter(
    { token: "stub-token", owner: "acme", repo: "ascent" },
    fetchFn,
  );
}

describe("GitHub adapter на подменённых ответах", () => {
  it("читает pull requests без обращения к сети", async () => {
    const calls: string[] = [];
    const adapter = readyAdapter(async (input) => {
      calls.push(input);
      expect(input.startsWith("https://api.github.com/repos/acme/ascent/pulls")).toBe(
        true,
      );
      return jsonResponse(200, [
        {
          number: 11,
          title: "[DEV-001] очередь",
          html_url: "https://github.com/acme/ascent/pull/11",
          state: "closed",
          merged_at: "2027-01-02T00:00:00Z",
          head: { ref: "feature/DEV-001-queue" },
        },
      ]);
    });

    const pulls = await adapter.listPullRequests();
    expect(calls).toHaveLength(1);
    expect(pulls).toEqual([
      {
        owner: "acme",
        repo: "ascent",
        number: 11,
        title: "[DEV-001] очередь",
        url: "https://github.com/acme/ascent/pull/11",
        state: "merged",
        headRef: "feature/DEV-001-queue",
      },
    ]);
  });

  it("без токена не вызывает fetch", async () => {
    let called = false;
    const adapter = new GitHubPullRequestAdapter(
      { token: null, owner: "acme", repo: "ascent" },
      async () => {
        called = true;
        return jsonResponse(200, []);
      },
    );
    expect(adapter.status().mode).toBe("manual");
    await expect(adapter.listPullRequests()).rejects.toBeInstanceOf(
      GitHubNotConfiguredError,
    );
    expect(called).toBe(false);
  });

  it("переводит 401 и 403 в ошибку доступа", async () => {
    for (const status of [401, 403]) {
      const adapter = readyAdapter(async () => jsonResponse(status, { message: "no" }));
      await expect(adapter.listPullRequests()).rejects.toBeInstanceOf(
        GitHubAccessError,
      );
    }
  });

  it("переводит 429 в ошибку лимита", async () => {
    const adapter = readyAdapter(async () => jsonResponse(429, { message: "slow" }));
    await expect(adapter.listPullRequests()).rejects.toBeInstanceOf(
      GitHubRateLimitError,
    );
  });

  it("переводит сеть и 5xx в недоступность", async () => {
    const network = readyAdapter(async () => {
      throw new TypeError("fetch failed");
    });
    await expect(network.listPullRequests()).rejects.toBeInstanceOf(
      GitHubUnavailableError,
    );

    const server = readyAdapter(async () => jsonResponse(503, { message: "down" }));
    await expect(server.listPullRequests()).rejects.toBeInstanceOf(
      GitHubUnavailableError,
    );
  });

  it("не пишет токен в исходниках UI и в сообщениях ошибок", async () => {
    const adapter = readyAdapter(async () => jsonResponse(401, { message: "bad" }));
    try {
      await adapter.listPullRequests();
      throw new Error("ожидалась ошибка доступа");
    } catch (error) {
      expect(error).toBeInstanceOf(GitHubAccessError);
      expect(String(error)).not.toMatch(/stub-token/);
    }

    const ui = readFileSync(
      join(here, "../../ui/pages/PullRequestsView.tsx"),
      "utf8",
    );
    expect(ui).not.toMatch(/GITHUB_TOKEN/);
    expect(ui).not.toMatch(/adapter\/github/);
    expect(ui).not.toMatch(/Authorization/);
  });
});
