import { z } from "zod";
import { MIN_ZONE_SIDE, ZONE_KINDS } from "./zones";

/** Допуск на ошибки округления дробей у края картинки. */
const EDGE_TOLERANCE = 1e-6;

/** Доля картинки: число от 0 до 1. */
const fraction = z.number().min(0).max(1);

const code = z.string().trim().min(1).max(20);

export const deskInputSchema = z.object({
  code,
  pcCode: code,
  x: fraction,
  y: fraction,
});

export const zoneInputSchema = z
  .object({
    kind: z.enum(ZONE_KINDS),
    name: z.string().trim().max(60),
    x: fraction,
    y: fraction,
    w: fraction,
    h: fraction,
  })
  .refine((zone) => zone.w >= MIN_ZONE_SIDE && zone.h >= MIN_ZONE_SIDE)
  .refine(
    (zone) =>
      zone.x + zone.w <= 1 + EDGE_TOLERANCE &&
      zone.y + zone.h <= 1 + EDGE_TOLERANCE,
  );

export const assignDeskSchema = z.object({
  deskId: z.string().trim().min(1),
  userId: z.string().trim().min(1).nullable(),
});

export type DeskInput = z.infer<typeof deskInputSchema>;
export type ZoneInput = z.infer<typeof zoneInputSchema>;
