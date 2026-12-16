import { z } from "zod";

export const ROLES = ["admin", "employee"] as const;
export type Role = (typeof ROLES)[number];

export const MIN_PASSWORD_LENGTH = 8;
export const MAX_PASSWORD_LENGTH = 128;

/** Логин: латинские буквы, цифры, точка, дефис, подчёркивание; 3–32 символа. */
export const USERNAME_PATTERN = /^[a-z0-9._-]{3,32}$/;

const baseFields = {
  name: z.string().trim().min(2).max(100),
  position: z.string().trim().min(2).max(100),
  department: z.string().trim().max(100),
  username: z.string().trim().toLowerCase().regex(USERNAME_PATTERN),
  // Пустое значение формы означает «место не назначено»
  deskId: z
    .string()
    .trim()
    .transform((value) => (value === "" ? null : value)),
  role: z.enum(ROLES),
};

export const createEmployeeSchema = z.object({
  ...baseFields,
  password: z.string().min(MIN_PASSWORD_LENGTH).max(MAX_PASSWORD_LENGTH),
});

export const updateEmployeeSchema = z.object({
  ...baseFields,
  isActive: z.boolean(),
  // Пустой пароль при редактировании = «не менять»
  password: z
    .string()
    .max(MAX_PASSWORD_LENGTH)
    .refine((value) => value === "" || value.length >= MIN_PASSWORD_LENGTH)
    .transform((value) => (value === "" ? null : value)),
});

export type CreateEmployeeInput = z.infer<typeof createEmployeeSchema>;
export type UpdateEmployeeInput = z.infer<typeof updateEmployeeSchema>;

export type EmployeeField = keyof (CreateEmployeeInput & UpdateEmployeeInput);

/** Достаёт текстовое поле из формы (файлы и пустоту превращает в ""). */
export function readField(formData: FormData, key: string): string {
  const value = formData.get(key);
  return typeof value === "string" ? value : "";
}
