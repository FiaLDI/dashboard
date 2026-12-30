export function readString(form: FormData, name: string): string {
  const value = form.get(name);
  return typeof value === "string" ? value : "";
}

export function readOptionalString(form: FormData, name: string): string | undefined {
  if (!form.has(name)) {
    return undefined;
  }
  return readString(form, name);
}

export function readInteger(form: FormData, name: string): number {
  const raw = readString(form, name).trim();
  if (raw === "") {
    return Number.NaN;
  }
  return Number(raw);
}

export function readSkillId(form: FormData, name: string): string | null {
  const value = readString(form, name).trim();
  return value === "" ? null : value;
}

export function readSkillIds(form: FormData, name: string): string[] {
  return form
    .getAll(name)
    .filter((value): value is string => typeof value === "string")
    .map((value) => value.trim())
    .filter((value) => value !== "");
}
