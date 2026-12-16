import { describe, expect, it } from "vitest";
import { createEmployeeSchema, updateEmployeeSchema } from "./schemas";

const valid = {
  name: "Азиза Каримова",
  position: "Frontend-разработчик",
  department: "",
  username: "Aziza.K",
  deskId: "",
  role: "employee",
  password: "correct-horse-1",
};

describe("createEmployeeSchema", () => {
  it("приводит логин к нижнему регистру, а пустое место к null", () => {
    const parsed = createEmployeeSchema.parse(valid);
    expect(parsed.username).toBe("aziza.k");
    expect(parsed.deskId).toBeNull();
  });

  it("отклоняет короткий пароль", () => {
    expect(createEmployeeSchema.safeParse({ ...valid, password: "short" }).success).toBe(false);
  });

  it.each(["ab", "with space", "кириллица", "a".repeat(33)])(
    "отклоняет неподходящий логин %s",
    (username) => {
      expect(createEmployeeSchema.safeParse({ ...valid, username }).success).toBe(false);
    },
  );

  it("отклоняет неизвестную роль", () => {
    expect(createEmployeeSchema.safeParse({ ...valid, role: "root" }).success).toBe(false);
  });
});

describe("updateEmployeeSchema", () => {
  const base = { ...valid, isActive: true };

  it("пустой пароль означает «не менять»", () => {
    expect(updateEmployeeSchema.parse({ ...base, password: "" }).password).toBeNull();
  });

  it("заполненный пароль короче 8 символов отклоняется", () => {
    expect(updateEmployeeSchema.safeParse({ ...base, password: "short" }).success).toBe(false);
  });
});
