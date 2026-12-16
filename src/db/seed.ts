/**
 * Тестовые данные: 6 рабочих мест, 1 админ и 5 ВЫМЫШЛЕННЫХ сотрудников.
 * Пароли берутся из .env.local (SEED_ADMIN_PASSWORD, SEED_EMPLOYEE_PASSWORD).
 *
 * Запуск: npm run db:seed (сервер `npm run dev` перед этим остановить:
 * локальную базу одновременно открывает только один процесс).
 */
import { closeDb, db, runMigrations } from "@/db";
import { desks } from "@/db/schema";
import { createEmployee } from "@/features/employees/service";
import type { Role } from "@/features/employees/schemas";

interface SeedPerson {
  name: string;
  username: string;
  position: string;
  department: string;
  role: Role;
  deskId: string | null;
}

const SEED_DESKS = [
  { id: "desk-01", code: "A-01", x: 1, y: 1, zone: "main" },
  { id: "desk-02", code: "A-02", x: 2, y: 1, zone: "main" },
  { id: "desk-03", code: "A-03", x: 3, y: 1, zone: "main" },
  { id: "desk-04", code: "B-01", x: 1, y: 3, zone: "main" },
  { id: "desk-05", code: "B-02", x: 2, y: 3, zone: "main" },
  { id: "desk-06", code: "B-03", x: 3, y: 3, zone: "main" },
  { id: "desk-07", code: "C-01", x: 5, y: 1, zone: "quiet" },
  { id: "desk-08", code: "C-02", x: 5, y: 3, zone: "quiet" },
];

const SEED_PEOPLE: SeedPerson[] = [
  {
    name: "Администратор Офиса",
    username: "admin",
    position: "Офис-менеджер",
    department: "Администрация",
    role: "admin",
    deskId: "desk-07",
  },
  {
    name: "Азиза Каримова",
    username: "aziza",
    position: "Frontend-разработчик",
    department: "Разработка",
    role: "employee",
    deskId: "desk-01",
  },
  {
    name: "Дилшод Рахимов",
    username: "dilshod",
    position: "Backend-разработчик",
    department: "Разработка",
    role: "employee",
    deskId: "desk-02",
  },
  {
    name: "Мария Соколова",
    username: "maria",
    position: "UI/UX-дизайнер",
    department: "Дизайн",
    role: "employee",
    deskId: "desk-04",
  },
  {
    name: "Бекзод Юсупов",
    username: "bekzod",
    position: "Проект-менеджер",
    department: "Проекты",
    role: "employee",
    deskId: "desk-05",
  },
  {
    name: "Нилуфар Абдуллаева",
    username: "nilufar",
    position: "QA-инженер",
    department: "Разработка",
    role: "employee",
    deskId: "desk-03",
  },
];

function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value || value.length < 8) {
    throw new Error(
      `В .env.local не задан ${name} (минимум 8 символов). См. .env.example.`,
    );
  }
  return value;
}

function log(message: string): void {
  process.stdout.write(`${message}\n`);
}

async function main(): Promise<void> {
  const adminPassword = requireEnv("SEED_ADMIN_PASSWORD");
  const employeePassword = requireEnv("SEED_EMPLOYEE_PASSWORD");

  await runMigrations();
  await db.insert(desks).values(SEED_DESKS).onConflictDoNothing();

  for (const person of SEED_PEOPLE) {
    const result = await createEmployee({
      ...person,
      password: person.role === "admin" ? adminPassword : employeePassword,
    });
    if (result.ok) {
      log(`создан: ${person.username} (${person.role})`);
    } else if (result.error === "usernameTaken") {
      log(`уже есть: ${person.username}`);
    } else {
      throw new Error(`Не удалось создать ${person.username}: ${result.error}`);
    }
  }
}

main()
  .catch((error: unknown) => {
    process.stderr.write(`Ошибка seed: ${String(error)}\n`);
    process.exitCode = 1;
  })
  .finally(() => closeDb());
