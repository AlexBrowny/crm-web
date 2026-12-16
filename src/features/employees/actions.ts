"use server";

import { getLocale } from "next-intl/server";
import { z } from "zod";
import { redirect } from "@/i18n/navigation";
import { requireAdmin } from "@/lib/session";
import type { EmployeeFormState, EmployeeFormValues } from "./form-state";
import {
  createEmployeeSchema,
  readField,
  updateEmployeeSchema,
} from "./schemas";
import { createEmployee, updateEmployee } from "./service";

function readValues(formData: FormData, isActiveFallback: boolean): EmployeeFormValues {
  const role = readField(formData, "role") === "admin" ? "admin" : "employee";
  return {
    name: readField(formData, "name"),
    position: readField(formData, "position"),
    department: readField(formData, "department"),
    username: readField(formData, "username"),
    deskId: readField(formData, "deskId"),
    role,
    isActive: formData.has("isActive") ? true : isActiveFallback,
  };
}

function invalidState(
  error: z.ZodError,
  values: EmployeeFormValues,
): EmployeeFormState {
  return {
    error: "validation",
    invalidFields: Object.keys(z.flattenError(error).fieldErrors),
    values,
  };
}

export async function createEmployeeAction(
  _previous: EmployeeFormState,
  formData: FormData,
): Promise<EmployeeFormState> {
  await requireAdmin();

  const values = readValues(formData, true);
  const parsed = createEmployeeSchema.safeParse({
    ...values,
    password: readField(formData, "password"),
  });
  if (!parsed.success) return invalidState(parsed.error, values);

  const result = await createEmployee(parsed.data);
  if (!result.ok) return { error: result.error, invalidFields: [], values };

  redirect({ href: "/employees", locale: await getLocale() });
  return { error: null, invalidFields: [], values };
}

export async function updateEmployeeAction(
  employeeId: string,
  _previous: EmployeeFormState,
  formData: FormData,
): Promise<EmployeeFormState> {
  const admin = await requireAdmin();

  // Для флажка: его нет в форме, когда он снят
  const values = { ...readValues(formData, false), isActive: formData.has("isActive") };
  const parsed = updateEmployeeSchema.safeParse({
    ...values,
    password: readField(formData, "password"),
  });
  if (!parsed.success) return invalidState(parsed.error, values);

  const result = await updateEmployee(employeeId, parsed.data, admin.id);
  if (!result.ok) return { error: result.error, invalidFields: [], values };

  redirect({ href: "/employees", locale: await getLocale() });
  return { error: null, invalidFields: [], values };
}
