import { ValidationError } from "./errors";

/** Оценка и факт — целые положительные минуты. Ноль и отрицательные значения отклоняются. */
export function assertPositiveMinutes(value: number, label: string): number {
  if (!Number.isInteger(value) || value <= 0) {
    throw new ValidationError(
      `${label} должна быть целым положительным числом минут`,
    );
  }
  return value;
}

/** Ввод факта в часах и минутах. Отрицательные и нулевая сумма отклоняются. */
export function minutesFromHoursAndMinutes(hours: number, minutes: number): number {
  if (!Number.isInteger(hours) || !Number.isInteger(minutes)) {
    throw new ValidationError("Часы и минуты должны быть целыми числами");
  }
  if (hours < 0 || minutes < 0) {
    throw new ValidationError("Отрицательное время недопустимо");
  }
  if (minutes > 59) {
    throw new ValidationError("Минуты должны быть от 0 до 59");
  }
  const total = hours * 60 + minutes;
  if (total <= 0) {
    throw new ValidationError("Нулевое время недопустимо");
  }
  return total;
}

export function splitHoursMinutes(totalMinutes: number): {
  hours: number;
  minutes: number;
} {
  const total = assertPositiveMinutes(totalMinutes, "Время");
  return {
    hours: Math.floor(total / 60),
    minutes: total % 60,
  };
}

/** Сумма минут. */
export function sumMinutes(values: readonly number[]): number {
  let total = 0;
  for (const value of values) {
    if (!Number.isFinite(value)) {
      throw new Error(`Некорректное число минут: ${value}`);
    }
    total += value;
  }
  return total;
}

/**
 * Формат часов и минут, как в макете: `0 ч`, `35 мин`, `1 ч`, `1 ч 30 мин`.
 */
export function formatHoursMinutes(totalMinutes: number): string {
  if (!Number.isFinite(totalMinutes) || !Number.isInteger(totalMinutes)) {
    throw new Error(`Минуты должны быть целым числом: ${totalMinutes}`);
  }
  const sign = totalMinutes < 0 ? "-" : "";
  const absolute = Math.abs(totalMinutes);
  const hours = Math.floor(absolute / 60);
  const minutes = absolute % 60;
  const parts: string[] = [];
  if (hours > 0) {
    parts.push(`${hours} ч`);
  }
  if (minutes > 0) {
    parts.push(`${minutes} мин`);
  }
  if (parts.length === 0) {
    return "0 ч";
  }
  return `${sign}${parts.join(" ")}`;
}
