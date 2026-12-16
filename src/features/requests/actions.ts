"use server";

import { revalidatePath } from "next/cache";
import { getLocale } from "next-intl/server";
import { z } from "zod";
import { readField } from "@/features/employees/schemas";
import { redirect } from "@/i18n/navigation";
import { requireAdmin, requireUser } from "@/lib/session";
import type {
  AssignState,
  RequestFormState,
  RequestFormValues,
} from "./form-state";
import { createRequestSchema, updateRequestSchema } from "./schemas";
import {
  advanceRequestAsEmployee,
  assignRequest,
  createRequest,
  updateRequest,
} from "./service";
import { isRequestStatus } from "./workflow";

function readValues(formData: FormData): RequestFormValues {
  const status = readField(formData, "status");
  return {
    clientId: readField(formData, "clientId"),
    description: readField(formData, "description"),
    assigneeId: readField(formData, "assigneeId"),
    dueDate: readField(formData, "dueDate"),
    status: isRequestStatus(status) ? status : "new",
  };
}

function invalid(error: z.ZodError, values: RequestFormValues): RequestFormState {
  return {
    error: "validation",
    invalidFields: Object.keys(z.flattenError(error).fieldErrors),
    values,
  };
}

export async function createRequestAction(
  _previous: RequestFormState,
  formData: FormData,
): Promise<RequestFormState> {
  await requireAdmin();

  const values = readValues(formData);
  const parsed = createRequestSchema.safeParse(values);
  if (!parsed.success) return invalid(parsed.error, values);

  const result = await createRequest(parsed.data);
  if (!result.ok) return { error: result.error, invalidFields: [], values };

  redirect({ href: "/requests", locale: await getLocale() });
  return { error: null, invalidFields: [], values };
}

export async function updateRequestAction(
  requestId: string,
  _previous: RequestFormState,
  formData: FormData,
): Promise<RequestFormState> {
  await requireAdmin();

  const values = readValues(formData);
  const parsed = updateRequestSchema.safeParse(values);
  if (!parsed.success) return invalid(parsed.error, values);

  const result = await updateRequest(requestId, parsed.data);
  if (!result.ok) return { error: result.error, invalidFields: [], values };

  redirect({ href: "/requests", locale: await getLocale() });
  return { error: null, invalidFields: [], values };
}

/** Быстрое назначение исполнителя из списка заявок. */
export async function assignRequestAction(
  requestId: string,
  _previous: AssignState,
  formData: FormData,
): Promise<AssignState> {
  await requireAdmin();

  const assigneeId = readField(formData, "assigneeId").trim();
  const result = await assignRequest(requestId, assigneeId === "" ? null : assigneeId);
  if (!result.ok) return { error: result.error };

  revalidatePath("/", "layout");
  return { error: null };
}

/** Сотрудник переводит свою заявку на следующий шаг. */
export async function advanceRequestAction(requestId: string): Promise<void> {
  const user = await requireUser();
  const result = await advanceRequestAsEmployee(requestId, user.id);
  if (!result.ok) {
    process.stderr.write(`Не удалось сменить статус заявки: ${result.error}\n`);
  }
  revalidatePath("/", "layout");
}
