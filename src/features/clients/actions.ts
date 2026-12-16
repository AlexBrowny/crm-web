"use server";

import { getLocale } from "next-intl/server";
import { z } from "zod";
import { readField } from "@/features/employees/schemas";
import { redirect } from "@/i18n/navigation";
import { requireAdmin } from "@/lib/session";
import type { ClientFormState, ClientFormValues } from "./form-state";
import { clientSchema } from "./schemas";
import { createClient, updateClient } from "./service";

function readValues(formData: FormData): ClientFormValues {
  return {
    name: readField(formData, "name"),
    phone: readField(formData, "phone"),
    address: readField(formData, "address"),
    lat: readField(formData, "lat"),
    lng: readField(formData, "lng"),
  };
}

function invalid(error: z.ZodError, values: ClientFormValues): ClientFormState {
  const fields = Object.keys(z.flattenError(error).fieldErrors);
  // Одна точка на карте = две координаты: подсвечиваем её как одно поле
  const invalidFields = fields.includes("lat") || fields.includes("lng")
    ? [...fields.filter((field) => field !== "lat" && field !== "lng"), "location"]
    : fields;
  return { error: "validation", invalidFields, values };
}

export async function createClientAction(
  _previous: ClientFormState,
  formData: FormData,
): Promise<ClientFormState> {
  await requireAdmin();

  const values = readValues(formData);
  const parsed = clientSchema.safeParse(values);
  if (!parsed.success) return invalid(parsed.error, values);

  const result = await createClient(parsed.data);
  if (!result.ok) return { error: result.error, invalidFields: [], values };

  redirect({ href: "/clients", locale: await getLocale() });
  return { error: null, invalidFields: [], values };
}

export async function updateClientAction(
  clientId: string,
  _previous: ClientFormState,
  formData: FormData,
): Promise<ClientFormState> {
  await requireAdmin();

  const values = readValues(formData);
  const parsed = clientSchema.safeParse(values);
  if (!parsed.success) return invalid(parsed.error, values);

  const result = await updateClient(clientId, parsed.data);
  if (!result.ok) return { error: result.error, invalidFields: [], values };

  redirect({ href: "/clients", locale: await getLocale() });
  return { error: null, invalidFields: [], values };
}
