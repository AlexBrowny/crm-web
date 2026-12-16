import { describe, expect, it } from "vitest";
import { clientSchema } from "./schemas";

const valid = {
  name: "Кофейня «Утро»",
  phone: "+998 90 000-00-01",
  address: "Чиланзарский р-н, ул. Бунёдкор, 10",
  lat: "41.2760",
  lng: "69.2030",
};

describe("clientSchema", () => {
  it("принимает верные данные и превращает координаты в числа", () => {
    const parsed = clientSchema.parse(valid);
    expect(parsed.lat).toBeCloseTo(41.276);
    expect(parsed.lng).toBeCloseTo(69.203);
  });

  it("не принимает клиента без точки на карте", () => {
    expect(clientSchema.safeParse({ ...valid, lat: "", lng: "" }).success).toBe(false);
  });

  it("не принимает координаты вне допустимых границ", () => {
    expect(clientSchema.safeParse({ ...valid, lat: "123" }).success).toBe(false);
    expect(clientSchema.safeParse({ ...valid, lng: "-200" }).success).toBe(false);
  });

  it.each(["abc", "12", "+99 (90) 123-45-67 x"])(
    "не принимает телефон %s",
    (phone) => {
      expect(clientSchema.safeParse({ ...valid, phone }).success).toBe(false);
    },
  );
});
