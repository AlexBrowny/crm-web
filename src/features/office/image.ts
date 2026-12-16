import { imageSize } from "image-size";

export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

const MIN_SIDE = 100;
const MAX_SIDE = 10_000;

/** Принимаем только растровые форматы. SVG нельзя: внутри может быть скрипт. */
const MIME_BY_TYPE: Readonly<Record<string, string>> = {
  png: "image/png",
  jpg: "image/jpeg",
  webp: "image/webp",
};

export type ImageCheck =
  | { ok: true; mimeType: string; width: number; height: number }
  | { ok: false; error: "imageInvalid" | "imageTooLarge" };

/**
 * Проверяет загруженный файл по его СОДЕРЖИМОМУ (расширению и типу от
 * браузера верить нельзя) и читает натуральный размер картинки.
 */
export function inspectImage(bytes: Uint8Array): ImageCheck {
  if (bytes.byteLength > MAX_IMAGE_BYTES) {
    return { ok: false, error: "imageTooLarge" };
  }

  try {
    const { type, width, height } = imageSize(bytes);
    const mimeType = type ? MIME_BY_TYPE[type] : undefined;
    const sidesOk =
      width >= MIN_SIDE && height >= MIN_SIDE && width <= MAX_SIDE && height <= MAX_SIDE;
    if (!mimeType || !sidesOk) return { ok: false, error: "imageInvalid" };
    return { ok: true, mimeType, width, height };
  } catch {
    // image-size бросает исключение, если формат не распознан
    return { ok: false, error: "imageInvalid" };
  }
}
