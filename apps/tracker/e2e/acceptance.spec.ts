import { join } from "node:path";
import { expect, test } from "@playwright/test";
import {
  countTestRows,
  importYamlIntoTestDb,
  resetAndSeedOrdinary,
} from "./db";
import {
  createTask,
  linkPullRequest,
  logTime,
  moveTask,
  openCalendar,
  openTaskByTitle,
} from "./helpers";

const repeatYaml = join(process.cwd(), "e2e/fixtures/repeat-import.yaml");
const TASK_TITLE = "Задача на 10 марта";

test.describe.configure({ mode: "serial" });

test.beforeEach(async () => {
  await resetAndSeedOrdinary();
});

test("пустая база открывается без демо-активности", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Мой прогресс" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Демо · 10 мар" })).toHaveCount(0);
  await expect(page.getByText("Задач нет")).toBeVisible();
  await expect(page.getByText("DEV-001")).toHaveCount(0);
});

test("сценарий 10–11 марта: время, перенос, PR и повторный импорт", async ({
  page,
  context,
}) => {
  await openCalendar(page, "2027-03-10");
  await createTask(page, {
    title: TASK_TITLE,
    plannedOn: "2027-03-10",
    estimateMinutes: "90",
    skill: "PostgreSQL",
  });
  await expect(page.getByText(TASK_TITLE)).toBeVisible();
  await expect(page.getByText("DEV-001")).toBeVisible();

  await logTime(page, "DEV-001", {
    workedOn: "2027-03-10",
    hours: "0",
    minutes: "35",
  });
  await expect(page.getByText("факт 35 мин")).toBeVisible();

  await moveTask(page, "DEV-001", "2027-03-11");
  await openCalendar(page, "2027-03-10");
  await expect(page.getByText(TASK_TITLE)).toHaveCount(0);
  await expect(page.getByText("факт 35 мин")).toBeVisible();

  await openCalendar(page, "2027-03-11");
  await expect(page.getByText(TASK_TITLE)).toBeVisible();
  await expect(page.getByText("план 1 ч 30 мин")).toBeVisible();
  await logTime(page, "DEV-001", {
    workedOn: "2027-03-11",
    hours: "0",
    minutes: "55",
  });
  await expect(page.getByText("факт 55 мин")).toBeVisible();

  await page.getByRole("button", { name: "Изменить статус DEV-001" }).click();
  await expect(page.getByRole("button", { name: "Изменить статус DEV-001" })).toHaveClass(
    /done/,
  );
  await expect(page.getByText("Связанных pull requests пока нет")).toHaveCount(0);

  await openTaskByTitle(page, TASK_TITLE);
  await expect(
    page.getByText("Связанных pull requests пока нет. Закрыть задачу можно без PR."),
  ).toBeVisible();
  await linkPullRequest(page, {
    numberOrUrl: "11",
    owner: "e2e-owner",
    repo: "e2e-repo",
  });
  await linkPullRequest(page, {
    numberOrUrl: "12",
    owner: "e2e-owner",
    repo: "e2e-repo",
  });
  await page.getByRole("button", { name: "Закрыть" }).click();

  await page.reload();
  await openCalendar(page, "2027-03-11");
  await expect(page.getByText(TASK_TITLE)).toBeVisible();
  await expect(page.getByText("#11")).toBeVisible();
  await expect(page.getByText("+1")).toBeVisible();
  await openTaskByTitle(page, TASK_TITLE);
  await expect(page.getByText("2027-03-10 · 35 мин")).toBeVisible();
  await expect(page.getByText("2027-03-11 · 55 мин")).toBeVisible();
  await expect(page.getByText("e2e-owner/e2e-repo")).toHaveCount(2);
  await page.getByRole("button", { name: "Закрыть" }).click();

  const restarted = await context.newPage();
  await openCalendar(restarted, "2027-03-11");
  await expect(restarted.getByText(TASK_TITLE)).toBeVisible();
  await expect(restarted.getByText("план 1 ч 30 мин")).toBeVisible();
  await expect(restarted.getByText("факт 55 мин")).toBeVisible();
  await restarted.close();

  const beforeImport = await countTestRows();
  importYamlIntoTestDb(repeatYaml);
  const afterFirst = await countTestRows();
  importYamlIntoTestDb(repeatYaml);
  const afterSecond = await countTestRows();
  expect(afterFirst.tasks).toBe(beforeImport.tasks + 1);
  expect(afterSecond).toEqual(afterFirst);

  await page.goto("/tasks");
  await expect(page.getByText("Импорт без дублей")).toHaveCount(1);
});

test("переход месяца на календаре", async ({ page }) => {
  await createTask(page, {
    title: "Последний день января",
    plannedOn: "2027-01-31",
    estimateMinutes: "30",
  });
  await openCalendar(page, "2027-01-31");
  await expect(page.getByRole("heading", { name: "Январь 2027" })).toBeVisible();
  await expect(page.getByText("Последний день января")).toBeVisible();
  await page.getByRole("button", { name: "Следующий месяц" }).click();
  await expect(page.getByRole("heading", { name: "Февраль 2027" })).toBeVisible();
  await page.goto("/calendar?date=2027-02-01");
  await expect(page.getByRole("heading", { name: "Февраль 2027" })).toBeVisible();
});

test("несколько проверок одного навыка", async ({ page }) => {
  await page.goto("/assessments");
  await page.getByRole("button", { name: "Проверка" }).click();
  let dialog = page.getByRole("dialog", { name: "Записать результат" });
  await dialog.getByLabel("Вопрос или эксперимент").fill("Первая проверка PostgreSQL");
  await dialog.getByLabel("Навык").selectOption({ label: "PostgreSQL" });
  await dialog.getByLabel("Уровень").selectOption("4");
  await dialog.getByRole("button", { name: "Сохранить" }).click();
  await expect(dialog).toBeHidden();

  await page.getByRole("button", { name: "Проверка" }).click();
  dialog = page.getByRole("dialog", { name: "Записать результат" });
  await dialog.getByLabel("Дата").fill("2027-02-15");
  await dialog.getByLabel("Вопрос или эксперимент").fill("Вторая проверка PostgreSQL");
  await dialog.getByLabel("Навык").selectOption({ label: "PostgreSQL" });
  await dialog.getByLabel("Уровень").selectOption("6");
  await dialog.getByRole("button", { name: "Сохранить" }).click();
  await expect(dialog).toBeHidden();

  await page.goto("/skills");
  await page.getByRole("button", { name: /PostgreSQL/ }).click();
  await expect(page.getByText("Сейчас 6")).toBeVisible();
  await expect(page.getByText("Первая проверка PostgreSQL")).toBeVisible();
  await expect(page.getByText("Вторая проверка PostgreSQL")).toBeVisible();
});

test("перерасход бюджета виден в аналитике", async ({ page }) => {
  await page.goto("/tasks");
  await createTask(page, {
    title: "Долгая работа по PostgreSQL",
    plannedOn: "2027-01-04",
    estimateMinutes: "60",
    skill: "PostgreSQL",
  });
  await page.getByRole("button", { name: "Записать время DEV-001" }).click();
  const dialog = page.getByRole("dialog", { name: "Записать время" });
  await dialog.getByLabel("Часы").fill("26");
  await dialog.getByLabel("Минуты").fill("0");
  await dialog.getByRole("button", { name: "Сохранить" }).click();
  await expect(dialog).toBeHidden();

  await page.goto("/analytics");
  await expect(page.getByText("перерасход").first()).toBeVisible();
});

test("отрицательное время отклоняется и форма сохраняется", async ({ page }) => {
  await page.goto("/tasks");
  await createTask(page, {
    title: "Проверка отрицательного времени",
    plannedOn: "2027-01-05",
    estimateMinutes: "45",
  });
  await page.getByRole("button", { name: "Записать время DEV-001" }).click();
  const dialog = page.getByRole("dialog", { name: "Записать время" });
  await dialog.getByLabel("Часы").fill("-1");
  await dialog.getByLabel("Минуты").fill("10");
  await dialog.getByLabel("Комментарий").fill("черновик факта");
  await dialog.getByRole("button", { name: "Сохранить" }).click();
  await expect(dialog.getByRole("alert")).toBeVisible();
  await expect(dialog.getByLabel("Часы")).toHaveValue("-1");
  await expect(dialog.getByLabel("Минуты")).toHaveValue("10");
  await expect(dialog.getByLabel("Комментарий")).toHaveValue("черновик факта");
});

test("несохранённая форма задачи остаётся при ошибке", async ({ page }) => {
  await page.goto("/tasks");
  await page.getByRole("button", { name: "Новая задача" }).click();
  const dialog = page.getByRole("dialog", { name: "Новая задача" });
  await dialog.getByLabel("Название").fill("Черновик с ошибкой");
  await dialog.getByLabel("Дата").fill("2027-01-06");
  await dialog.getByLabel("План, мин").fill("-15");
  await dialog.getByLabel("Описание").fill("текст черновика");
  await dialog.getByRole("button", { name: "Сохранить" }).click();
  await expect(dialog.getByRole("alert")).toBeVisible();
  await expect(dialog.getByLabel("Название")).toHaveValue("Черновик с ошибкой");
  await expect(dialog.getByLabel("План, мин")).toHaveValue("-15");
  await expect(dialog.getByLabel("Описание")).toHaveValue("текст черновика");
});

test("задачу можно закрыть, открыть снова и закрыть ещё раз", async ({
  page,
}) => {
  await page.goto("/tasks");
  await createTask(page, {
    title: "Повторное закрытие",
    plannedOn: "2027-01-07",
    estimateMinutes: "20",
  });
  const toggle = page.getByRole("button", { name: "Изменить статус DEV-001" });
  await toggle.click();
  await expect(toggle).toHaveClass(/done/);
  await toggle.click();
  await expect(toggle).not.toHaveClass(/done/);
  await toggle.click();
  await expect(toggle).toHaveClass(/done/);
});
