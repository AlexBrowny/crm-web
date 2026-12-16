"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/session";
import { checkIn, checkOut, type AttendanceError } from "./service";

export interface AttendanceState {
  error: AttendanceError | null;
}

/**
 * «Я пришёл». Время берётся на сервере. Если отметка уже есть (двойное нажатие,
 * вторая вкладка), это не ошибка: просто обновляем экран.
 */
export async function checkInAction(): Promise<AttendanceState> {
  const user = await requireUser();
  const result = await checkIn(user.id);

  if (!result.ok && result.error !== "alreadyCheckedIn") {
    return { error: result.error };
  }
  revalidatePath("/", "layout");
  return { error: null };
}

/** «Закончить работу»: запоминает время ухода. Повторное нажатие тоже не ошибка. */
export async function checkOutAction(): Promise<AttendanceState> {
  const user = await requireUser();
  const result = await checkOut(user.id);

  if (!result.ok && result.error !== "alreadyEnded") {
    return { error: result.error };
  }
  revalidatePath("/", "layout");
  return { error: null };
}
