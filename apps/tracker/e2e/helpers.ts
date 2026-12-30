import { expect, type Page } from "@playwright/test";

export async function openCalendar(page: Page, date: string): Promise<void> {
  await page.goto(`/calendar?date=${date}`);
  await expect(page.getByRole("heading", { name: "Календарь" })).toBeVisible();
}

export async function createTask(
  page: Page,
  input: {
    title: string;
    plannedOn: string;
    estimateMinutes: string;
    skill?: string;
  },
): Promise<void> {
  await page.getByRole("button", { name: "Новая задача" }).click();
  const dialog = page.getByRole("dialog", { name: "Новая задача" });
  await expect(dialog).toBeVisible();
  await dialog.getByLabel("Название").fill(input.title);
  await dialog.getByLabel("Дата").fill(input.plannedOn);
  await dialog.getByLabel("План, мин").fill(input.estimateMinutes);
  if (input.skill) {
    await dialog.getByLabel("Основная компетенция").selectOption({
      label: input.skill,
    });
  }
  await dialog.getByRole("button", { name: "Сохранить" }).click();
  await expect(dialog).toBeHidden();
}

export async function logTime(
  page: Page,
  taskKey: string,
  input: { workedOn: string; hours: string; minutes: string },
): Promise<void> {
  await page.getByRole("button", { name: `Записать время ${taskKey}` }).click();
  const dialog = page.getByRole("dialog", { name: "Записать время" });
  await expect(dialog).toBeVisible();
  await dialog.getByLabel("Дата работы").fill(input.workedOn);
  await dialog.getByLabel("Часы").fill(input.hours);
  await dialog.getByLabel("Минуты").fill(input.minutes);
  await dialog.getByRole("button", { name: "Сохранить" }).click();
  await expect(dialog).toBeHidden();
}

export async function moveTask(
  page: Page,
  taskKey: string,
  plannedOn: string,
): Promise<void> {
  await page.getByRole("button", { name: "Перенести" }).click();
  const dialog = page.getByRole("dialog", { name: `Перенести ${taskKey}` });
  await expect(dialog).toBeVisible();
  await dialog.getByLabel("Новая дата").fill(plannedOn);
  await dialog.getByRole("button", { name: "Перенести" }).click();
  await expect(dialog).toBeHidden();
}

export async function openTaskByTitle(page: Page, title: string): Promise<void> {
  await page.getByRole("button", { name: title }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
}

export async function linkPullRequest(
  page: Page,
  input: { numberOrUrl: string; owner: string; repo: string },
): Promise<void> {
  const dialog = page.getByRole("dialog").filter({ hasText: "Pull requests" });
  await dialog.getByLabel("Номер или URL").fill(input.numberOrUrl);
  await dialog.getByLabel("Owner").fill(input.owner);
  await dialog.getByLabel("Repo").fill(input.repo);
  await dialog.getByRole("button", { name: "Привязать" }).click();
  await expect(dialog.getByText(`#${input.numberOrUrl.replace(/^#/, "")}`)).toBeVisible();
}
