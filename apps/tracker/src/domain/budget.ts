import { ValidationError } from "./errors";
import { sumMinutes } from "./minutes";

export type BudgetShare = {
  spentMinutes: number;
  budgetMinutes: number;
  /** Доля spent/budget. Может быть больше 1. */
  share: number;
  /** Процент. Может быть больше 100. */
  percent: number;
  overrun: boolean;
};

/**
 * Доля бюджета. Перерасход не ограничивается: процент может быть больше 100.
 * Нулевой бюджет: 0 при нулевом факте, иначе бесконечность и перерасход.
 */
export function budgetShare(spentMinutes: number, budgetMinutes: number): BudgetShare {
  if (!Number.isFinite(spentMinutes) || !Number.isFinite(budgetMinutes)) {
    throw new Error("Минуты бюджета должны быть конечными числами");
  }
  if (budgetMinutes < 0 || spentMinutes < 0) {
    throw new Error("Минуты бюджета не могут быть отрицательными");
  }
  if (budgetMinutes === 0) {
    const overrun = spentMinutes > 0;
    return {
      spentMinutes,
      budgetMinutes,
      share: overrun ? Number.POSITIVE_INFINITY : 0,
      percent: overrun ? Number.POSITIVE_INFINITY : 0,
      overrun,
    };
  }
  const share = spentMinutes / budgetMinutes;
  return {
    spentMinutes,
    budgetMinutes,
    share,
    percent: share * 100,
    overrun: spentMinutes > budgetMinutes,
  };
}

export function assertNonNegativeMinutes(value: number, label: string): number {
  if (!Number.isInteger(value) || value < 0) {
    throw new ValidationError(`${label} должна быть целым неотрицательным числом минут`);
  }
  return value;
}

/** Бюджет в часах и минутах. Ноль допустим, отрицательные значения нет. */
export function budgetMinutesFromHoursAndMinutes(
  hours: number,
  minutes: number,
): number {
  if (!Number.isInteger(hours) || !Number.isInteger(minutes)) {
    throw new ValidationError("Часы и минуты должны быть целыми числами");
  }
  if (hours < 0 || minutes < 0) {
    throw new ValidationError("Отрицательное время недопустимо");
  }
  if (minutes > 59) {
    throw new ValidationError("Минуты должны быть от 0 до 59");
  }
  return hours * 60 + minutes;
}

export function assertBudgetSumMatches(
  parts: readonly number[],
  totalMinutes: number,
  label: string,
): void {
  const sum = sumMinutes(parts);
  if (sum !== totalMinutes) {
    throw new ValidationError(
      `${label}: сумма ${sum} мин не совпадает с общим бюджетом ${totalMinutes} мин`,
    );
  }
}
