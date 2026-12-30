import { readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const uiDir = dirname(fileURLToPath(import.meta.url));
const controllerDir = join(uiDir, "../controller");

function walk(dir: string): string[] {
  const entries = readdirSync(dir);
  const files: string[] = [];
  for (const name of entries) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) {
      files.push(...walk(path));
      continue;
    }
    if (/\.(ts|tsx)$/.test(name) && !name.endsWith(".test.ts")) {
      files.push(path);
    }
  }
  return files;
}

describe("границы UI и controller", () => {
  it("UI не импортирует Prisma и адаптеры", () => {
    for (const file of walk(uiDir)) {
      const source = readFileSync(file, "utf8");
      expect(source, file).not.toMatch(/@prisma\//);
      expect(source, file).not.toMatch(/prisma\/db/);
      expect(source, file).not.toMatch(/from ["']@\/adapter/);
      expect(source, file).not.toMatch(/from ["'].*adapter\/prisma/);
      expect(source, file).not.toMatch(/from ["'].*adapter\/github/);
      expect(source, file).not.toMatch(/GITHUB_TOKEN/);
    }
  });

  it("controller не импортирует Prisma", () => {
    for (const file of walk(controllerDir)) {
      const source = readFileSync(file, "utf8");
      expect(source, file).not.toMatch(/@prisma\//);
      expect(source, file).not.toMatch(/prisma\/db/);
      expect(source, file).not.toMatch(/adapter\/prisma/);
    }
  });
});
