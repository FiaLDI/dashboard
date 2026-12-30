import { readdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const domainDir = dirname(fileURLToPath(import.meta.url));

describe("domain", () => {
  it("не импортирует Prisma", () => {
    const files = readdirSync(domainDir).filter(
      (name) => name.endsWith(".ts") && !name.endsWith(".test.ts"),
    );
    for (const file of files) {
      const source = readFileSync(join(domainDir, file), "utf8");
      expect(source, file).not.toMatch(/@prisma\//);
      expect(source, file).not.toMatch(/prisma\/db/);
      expect(source, file).not.toMatch(/from ["']next(\/|["'])/);
      expect(source, file).not.toMatch(/from ["']react(\/|["'])/);
    }
  });
});
