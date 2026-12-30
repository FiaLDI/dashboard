"use server";

import { revalidatePath } from "next/cache";
import { updateSkill } from "../application/usecase/update-skill";
import { trackerPorts } from "../composition/tracker";
import { readInteger, readString } from "./parse-form";
import type { ControllerResult } from "./result";

function fail(error: unknown, fallback: string): ControllerResult<never> {
  const message =
    error instanceof Error && error.message.trim() !== ""
      ? error.message
      : fallback;
  return { ok: false, message };
}

export async function submitUpdateSkill(
  form: FormData,
): Promise<ControllerResult<{ id: string }>> {
  try {
    const skill = await updateSkill(trackerPorts(), {
      id: readString(form, "id"),
      startScore: readInteger(form, "startScore"),
      targetScore: readInteger(form, "targetScore"),
    });
    revalidatePath("/");
    revalidatePath("/skills");
    revalidatePath("/plan");
    return { ok: true, data: { id: skill.id } };
  } catch (error) {
    return fail(error, "Не удалось сохранить навык");
  }
}
