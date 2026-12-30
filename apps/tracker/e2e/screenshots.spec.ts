import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "@playwright/test";
import { resetAndSeedOrdinary, seedDemoIntoTestDb } from "./db";

const OUT_DIR = join(
  process.cwd(),
  "../../docs/plan/2026-12-30-1725-ascent-tracker/screenshots",
);

const APP_SCREENS = [
  { path: "/?date=2027-03-10", name: "overview" },
  { path: "/plan", name: "plan" },
  { path: "/calendar?date=2027-03-10", name: "calendar" },
  { path: "/tasks", name: "tasks" },
  { path: "/skills", name: "skills" },
  { path: "/assessments", name: "assessments" },
  { path: "/analytics", name: "analytics" },
  { path: "/pull-requests", name: "pull-requests" },
] as const;

const MOCK_PAGES = [
  { index: 0, name: "overview" },
  { index: 1, name: "plan" },
  { index: 2, name: "calendar" },
  { index: 3, name: "tasks" },
  { index: 4, name: "skills" },
  { index: 5, name: "assessments" },
  { index: 6, name: "analytics" },
  { index: 7, name: "pull-requests" },
] as const;

const WIDTHS = [390, 1024, 1360] as const;

test.describe.configure({ mode: "serial" });

test.beforeAll(async () => {
  mkdirSync(OUT_DIR, { recursive: true });
  await resetAndSeedOrdinary();
  seedDemoIntoTestDb();
});

for (const width of WIDTHS) {
  test(`скриншоты приложения ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: width === 390 ? 844 : 900 });
    for (const screen of APP_SCREENS) {
      await page.goto(screen.path);
      await expect(page.locator("h1")).toBeVisible();
      const overflow = await page.evaluate(() => {
        const root = document.documentElement;
        return {
          scrollWidth: root.scrollWidth,
          clientWidth: root.clientWidth,
        };
      });
      expect(
        overflow.scrollWidth,
        `${screen.name} overflow at ${width}px`,
      ).toBeLessThanOrEqual(overflow.clientWidth + 1);
      if (width === 390) {
        await expect(page.getByRole("button", { name: "Меню" })).toBeVisible();
      } else {
        await expect(page.getByRole("navigation", { name: "Разделы трекера" })).toBeVisible();
      }
      await page.screenshot({
        path: join(OUT_DIR, `app-${screen.name}-${width}.png`),
        fullPage: true,
      });
    }
  });
}

for (const width of WIDTHS) {
  test(`скриншоты макета ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: width === 390 ? 844 : 900 });
    await page.goto("http://127.0.0.1:8765/Ascent.html");
    await expect(page.locator("h1")).toBeVisible();
    for (const screen of MOCK_PAGES) {
      await page.evaluate((index) => {
        const go = (window as unknown as { go?: (page: number) => void }).go;
        if (typeof go === "function") {
          go(index);
        }
      }, screen.index);
      await expect(page.locator("h1")).toBeVisible();
      await page.screenshot({
        path: join(OUT_DIR, `html-${screen.name}-${width}.png`),
        fullPage: true,
      });
    }
  });
}

test("узкое окно: меню, поиск и карточка дня", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/calendar?date=2027-03-10");
  await page.getByRole("button", { name: "Меню" }).click();
  await expect(page.getByRole("navigation", { name: "Разделы трекера" })).toBeVisible();
  await page.getByRole("link", { name: "Задачи" }).click();
  await expect(page.getByRole("heading", { name: "Задачи" })).toBeVisible();
  await page.keyboard.press("/");
  await expect(page.locator("#task-search")).toBeFocused();
  await page.goto("/calendar?date=2027-03-10");
  const title = page.locator(".day-slot .task .grow b").first();
  await expect(title).toBeVisible();
  const box = await title.boundingBox();
  expect(box?.width ?? 0).toBeGreaterThan(80);
});
