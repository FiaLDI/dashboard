/** Исходящий порт системных часов. */
export interface Clock {
  now(): Date;
}
