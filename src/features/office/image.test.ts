import { describe, expect, it } from "vitest";
import { inspectImage, MAX_IMAGE_BYTES } from "./image";

/** Заголовок PNG нужного размера: image-size читает размеры из блока IHDR. */
function pngHeader(width: number, height: number): Uint8Array {
  const bytes = new Uint8Array(33);
  bytes.set([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a], 0); // сигнатура PNG
  const view = new DataView(bytes.buffer);
  view.setUint32(8, 13); // длина IHDR
  bytes.set([0x49, 0x48, 0x44, 0x52], 12); // «IHDR»
  view.setUint32(16, width);
  view.setUint32(20, height);
  bytes[24] = 8; // глубина цвета
  bytes[25] = 6; // RGBA
  return bytes;
}

describe("inspectImage", () => {
  it("принимает PNG и читает его размеры из файла", () => {
    expect(inspectImage(pngHeader(1600, 900))).toEqual({
      ok: true,
      mimeType: "image/png",
      width: 1600,
      height: 900,
    });
  });

  it("отклоняет SVG: внутри может быть скрипт", () => {
    const svg = new TextEncoder().encode(
      '<svg xmlns="http://www.w3.org/2000/svg" width="500" height="500"><script>alert(1)</script></svg>',
    );
    expect(inspectImage(svg)).toEqual({ ok: false, error: "imageInvalid" });
  });

  it("отклоняет обычный текст, переименованный в картинку", () => {
    expect(inspectImage(new TextEncoder().encode("это не картинка"))).toEqual({
      ok: false,
      error: "imageInvalid",
    });
  });

  it("отклоняет слишком маленькую картинку", () => {
    expect(inspectImage(pngHeader(50, 50))).toEqual({ ok: false, error: "imageInvalid" });
  });

  it("отклоняет слишком тяжёлый файл", () => {
    expect(inspectImage(new Uint8Array(MAX_IMAGE_BYTES + 1))).toEqual({
      ok: false,
      error: "imageTooLarge",
    });
  });
});
