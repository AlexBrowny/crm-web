import { z } from "zod";
import { endOfDayInTashkent } from "@/lib/dates";
import { REQUEST_STATUSES } from "./workflow";

const emptyToNull = (value: string): string | null => (value === "" ? null : value);

const baseFields = {
  clientId: z.string().trim().min(1),
  description: z.string().trim().min(3).max(1000),
  assigneeId: z.string().trim().transform(emptyToNull),
  // Срок: пустой или ГГГГ-ММ-ДД из поля даты
  dueDate: z
    .string()
    .trim()
    .refine((value) => value === "" || /^\d{4}-\d{2}-\d{2}$/.test(value))
    .refine((value) => value === "" || !Number.isNaN(Date.parse(value)))
    .transform((value) => (value === "" ? null : endOfDayInTashkent(value))),
};

export const createRequestSchema = z.object(baseFields);

export const updateRequestSchema = z.object({
  ...baseFields,
  status: z.enum(REQUEST_STATUSES),
});

export type CreateRequestInput = z.infer<typeof createRequestSchema>;
export type UpdateRequestInput = z.infer<typeof updateRequestSchema>;
