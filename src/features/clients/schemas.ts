import { z } from "zod";

/** Телефон: необязательный «+», цифры, пробелы, скобки и дефисы; 7–20 символов. */
export const PHONE_PATTERN = /^\+?[0-9][0-9\s()-]{5,18}[0-9]$/;

/** Координаты приходят из скрытых полей формы строками; пустая строка = точка не выбрана. */
const coordinate = (min: number, max: number) =>
  z
    .string()
    .trim()
    .min(1)
    .transform(Number)
    // z.number() отвергает NaN, то есть не-число
    .pipe(z.number().min(min).max(max));

export const clientSchema = z.object({
  name: z.string().trim().min(2).max(120),
  phone: z.string().trim().regex(PHONE_PATTERN),
  address: z.string().trim().min(3).max(200),
  lat: coordinate(-90, 90),
  lng: coordinate(-180, 180),
});

export type ClientInput = z.infer<typeof clientSchema>;
