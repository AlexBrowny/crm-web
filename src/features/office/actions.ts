"use server";

import { requireAdmin } from "@/lib/session";
import { generateOfficeLayout } from "./generate";
import { inspectImage, MAX_IMAGE_BYTES } from "./image";
import { assignDeskSchema, deskInputSchema, zoneInputSchema } from "./schemas";
import {
  applyGeneratedLayout,
  assignDesk,
  createDesk,
  createZone,
  deleteDesk,
  deleteZone,
  getOfficePlan,
  removePlanImage,
  savePlanImage,
  updateDesk,
  updateZone,
  type OfficeResult,
} from "./service";
import type { OfficeActionResult, OfficeError } from "./types";

/** Все действия редактора: только админ, на выходе всегда свежий план. */

async function finish<T>(result: OfficeResult<T>): Promise<OfficeActionResult> {
  if (!result.ok) return { ok: false, error: result.error };
  return { ok: true, plan: await getOfficePlan() };
}

function fail(error: OfficeError): OfficeActionResult {
  return { ok: false, error };
}

export async function createDeskAction(input: unknown): Promise<OfficeActionResult> {
  await requireAdmin();
  const parsed = deskInputSchema.safeParse(input);
  if (!parsed.success) return fail("validation");
  return finish(await createDesk(parsed.data));
}

export async function updateDeskAction(deskId: string, input: unknown): Promise<OfficeActionResult> {
  await requireAdmin();
  const parsed = deskInputSchema.safeParse(input);
  if (!parsed.success) return fail("validation");
  return finish(await updateDesk(deskId, parsed.data));
}

export async function deleteDeskAction(deskId: string): Promise<OfficeActionResult> {
  await requireAdmin();
  return finish(await deleteDesk(deskId));
}

export async function assignDeskAction(input: unknown): Promise<OfficeActionResult> {
  await requireAdmin();
  const parsed = assignDeskSchema.safeParse(input);
  if (!parsed.success) return fail("validation");
  return finish(await assignDesk(parsed.data.deskId, parsed.data.userId));
}

export async function createZoneAction(input: unknown): Promise<OfficeActionResult> {
  await requireAdmin();
  const parsed = zoneInputSchema.safeParse(input);
  if (!parsed.success) return fail("validation");
  return finish(await createZone(parsed.data));
}

export async function updateZoneAction(zoneId: string, input: unknown): Promise<OfficeActionResult> {
  await requireAdmin();
  const parsed = zoneInputSchema.safeParse(input);
  if (!parsed.success) return fail("validation");
  return finish(await updateZone(zoneId, parsed.data));
}

export async function deleteZoneAction(zoneId: string): Promise<OfficeActionResult> {
  await requireAdmin();
  return finish(await deleteZone(zoneId));
}

/** Загрузка картинки плана. Тип и размеры проверяются по самому файлу. */
export async function uploadPlanImageAction(formData: FormData): Promise<OfficeActionResult> {
  await requireAdmin();

  const file = formData.get("image");
  if (!(file instanceof File) || file.size === 0) return fail("imageInvalid");
  // Дёшево отсекаем гигантский файл, не читая его в память
  if (file.size > MAX_IMAGE_BYTES) return fail("imageTooLarge");

  const bytes = new Uint8Array(await file.arrayBuffer());
  const checked = inspectImage(bytes);
  if (!checked.ok) return fail(checked.error);

  await savePlanImage({
    bytes,
    mimeType: checked.mimeType,
    width: checked.width,
    height: checked.height,
  });
  return { ok: true, plan: await getOfficePlan() };
}

export async function removePlanImageAction(): Promise<OfficeActionResult> {
  await requireAdmin();
  await removePlanImage();
  return { ok: true, plan: await getOfficePlan() };
}

/** Случайный план: 11 мест и несколько зон. Старый план заменяется целиком. */
export async function generateLayoutAction(): Promise<OfficeActionResult> {
  await requireAdmin();
  const seed = Math.floor(Math.random() * 2 ** 31);
  await applyGeneratedLayout(generateOfficeLayout(seed));
  return { ok: true, plan: await getOfficePlan() };
}
