import { eq } from "drizzle-orm";
import { beforeAll, describe, expect, it } from "vitest";
import { db, runMigrations } from "@/db";
import { account, desks } from "@/db/schema";
import { auth } from "@/lib/auth";
import {
  createEmployee,
  getEmployee,
  listDesks,
  updateEmployee,
} from "./service";

const PASSWORD = "test-password-123";

function person(username: string, overrides: Partial<Parameters<typeof createEmployee>[0]> = {}) {
  return {
    name: `Тест ${username}`,
    position: "Тестер",
    department: "",
    username,
    deskId: null,
    role: "employee" as const,
    password: PASSWORD,
    ...overrides,
  };
}

async function mustCreate(input: Parameters<typeof createEmployee>[0]): Promise<string> {
  const result = await createEmployee(input);
  if (!result.ok) throw new Error(`не создан: ${result.error}`);
  return result.data.id;
}

async function signIn(username: string, password: string) {
  return auth.api.signInUsername({ body: { username, password } });
}

beforeAll(async () => {
  await runMigrations();
  await db.insert(desks).values([
    { id: "t-desk-1", code: "T-01", pcCode: "ПК-T1", x: 0.1, y: 0.1 },
    { id: "t-desk-2", code: "T-02", pcCode: "ПК-T2", x: 0.2, y: 0.1 },
  ]);
});

describe("создание сотрудника", () => {
  it("хранит пароль только как хеш, не открытым текстом", async () => {
    const id = await mustCreate(person("hash.check"));
    const rows = await db.select().from(account).where(eq(account.userId, id));
    expect(rows).toHaveLength(1);
    expect(rows[0].password).toBeTruthy();
    expect(rows[0].password).not.toContain(PASSWORD);
  });

  it("не даёт создать два аккаунта с одним логином", async () => {
    await mustCreate(person("dup.login"));
    const second = await createEmployee(person("dup.login"));
    expect(second).toEqual({ ok: false, error: "usernameTaken" });
  });

  it("не даёт посадить двоих на одно рабочее место", async () => {
    await mustCreate(person("desk.first", { deskId: "t-desk-1" }));
    const second = await createEmployee(person("desk.second", { deskId: "t-desk-1" }));
    expect(second).toEqual({ ok: false, error: "deskTaken" });
  });

  it("показывает занятое место в списке мест", async () => {
    const list = await listDesks();
    const taken = list.find((desk) => desk.id === "t-desk-1");
    expect(taken?.occupiedBy).not.toBeNull();
  });
});

describe("вход по логину и паролю", () => {
  it("пускает сотрудника с верным паролем", async () => {
    await mustCreate(person("login.employee"));
    const result = await signIn("login.employee", PASSWORD);
    expect(result.user.username).toBe("login.employee");
    expect((await getEmployee(result.user.id))?.role).toBe("employee");
  });

  it("пускает админа и видит его роль", async () => {
    await mustCreate(person("login.admin", { role: "admin" }));
    const result = await signIn("login.admin", PASSWORD);
    expect((await getEmployee(result.user.id))?.role).toBe("admin");
  });

  it("не пускает с неверным паролем", async () => {
    await mustCreate(person("login.wrong"));
    await expect(signIn("login.wrong", "wrong-password-1")).rejects.toThrow();
  });

  it("не пускает отключённого сотрудника", async () => {
    const actor = await mustCreate(person("actor.admin", { role: "admin" }));
    const id = await mustCreate(person("login.disabled"));
    const employee = await getEmployee(id);
    expect(employee).not.toBeNull();

    const updated = await updateEmployee(
      id,
      {
        name: employee!.name,
        position: employee!.position,
        department: "",
        username: "login.disabled",
        deskId: null,
        role: "employee",
        isActive: false,
        password: null,
      },
      actor,
    );
    expect(updated.ok).toBe(true);
    await expect(signIn("login.disabled", PASSWORD)).rejects.toThrow();
  });
});

describe("изменение сотрудника", () => {
  const edit = (overrides: Partial<Parameters<typeof updateEmployee>[1]> = {}) => ({
    name: "Новое Имя",
    position: "Новая должность",
    department: "Отдел",
    username: "edit.target",
    deskId: null,
    role: "employee" as const,
    isActive: true,
    password: null,
    ...overrides,
  });

  it("меняет должность и рабочее место", async () => {
    const actor = await mustCreate(person("edit.actor", { role: "admin" }));
    const id = await mustCreate(person("edit.target"));
    const result = await updateEmployee(id, edit({ deskId: "t-desk-2" }), actor);
    expect(result.ok).toBe(true);
    const saved = await getEmployee(id);
    expect(saved?.position).toBe("Новая должность");
    expect(saved?.deskCode).toBe("T-02");
  });

  it("меняет пароль: новый работает, старый нет", async () => {
    const actor = await mustCreate(person("pw.actor", { role: "admin" }));
    const id = await mustCreate(person("pw.target"));
    const result = await updateEmployee(
      id,
      edit({ username: "pw.target", password: "brand-new-pass-1" }),
      actor,
    );
    expect(result.ok).toBe(true);
    await expect(signIn("pw.target", PASSWORD)).rejects.toThrow();
    const ok = await signIn("pw.target", "brand-new-pass-1");
    expect(ok.user.username).toBe("pw.target");
  });

  it("не даёт админу отключить себя или снять с себя роль", async () => {
    const id = await mustCreate(person("self.admin", { role: "admin" }));
    const demote = await updateEmployee(
      id,
      edit({ username: "self.admin", role: "employee" }),
      id,
    );
    expect(demote).toEqual({ ok: false, error: "selfLockout" });
    const disable = await updateEmployee(
      id,
      edit({ username: "self.admin", role: "admin", isActive: false }),
      id,
    );
    expect(disable).toEqual({ ok: false, error: "selfLockout" });
  });

  it("не даёт занять чужой логин", async () => {
    const actor = await mustCreate(person("taken.actor", { role: "admin" }));
    await mustCreate(person("taken.other"));
    const id = await mustCreate(person("taken.me"));
    const result = await updateEmployee(id, edit({ username: "taken.other" }), actor);
    expect(result).toEqual({ ok: false, error: "usernameTaken" });
  });

  it("возвращает notFound для несуществующего сотрудника", async () => {
    const result = await updateEmployee("no-such-id", edit(), "someone");
    expect(result).toEqual({ ok: false, error: "notFound" });
  });
});
