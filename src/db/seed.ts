/**
 * Тестовые данные: план офиса (11 мест и зоны), 1 админ и 5 ВЫМЫШЛЕННЫХ
 * сотрудников, 5 клиентов и 5 заявок по Ташкенту.
 * Пароли берутся из .env.local (SEED_ADMIN_PASSWORD, SEED_EMPLOYEE_PASSWORD).
 *
 * Запуск: npm run db:seed (сервер `npm run dev` перед этим остановить:
 * локальную базу одновременно открывает только один процесс).
 */
import { closeDb, db, runMigrations } from "@/db";
import { clients, desks, officeZones, requests, user } from "@/db/schema";
import { createEmployee } from "@/features/employees/service";
import { generateOfficeLayout } from "@/features/office/generate";
import type { Role } from "@/features/employees/schemas";

interface SeedPerson {
  name: string;
  username: string;
  position: string;
  department: string;
  role: Role;
  deskId: string | null;
}

/** Зерно случайного плана: один и тот же план при каждом запуске seed. */
const SEED_LAYOUT = 2026;

/**
 * План офиса: 11 мест (desk-01…desk-11) и зоны. Места обновляются по id,
 * поэтому привязки сотрудников не теряются; зоны создаются, только если их ещё нет.
 */
async function seedOfficePlan(): Promise<void> {
  const layout = generateOfficeLayout(SEED_LAYOUT);

  for (const [index, desk] of layout.desks.entries()) {
    const id = `desk-${String(index + 1).padStart(2, "0")}`;
    await db
      .insert(desks)
      .values({ id, ...desk })
      .onConflictDoUpdate({ target: desks.id, set: desk });
  }

  const existingZones = await db.select({ id: officeZones.id }).from(officeZones).limit(1);
  if (existingZones.length === 0) {
    await db.insert(officeZones).values(
      layout.zones.map((zone, index) => ({
        id: `zone-${String(index + 1).padStart(2, "0")}`,
        name: "",
        ...zone,
      })),
    );
  }
  log(`план офиса: мест ${layout.desks.length}, зон ${layout.zones.length}`);
}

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

/** Вымышленные клиенты по Ташкенту. Телефоны с «000» заведомо несуществующие. */
const SEED_CLIENTS = [
  {
    id: "seed-client-1",
    name: "Кофейня «Утро»",
    phone: "+998 90 000-00-01",
    address: "Чиланзарский р-н, ул. Бунёдкор, 10",
    lat: 41.2760,
    lng: 69.2030,
  },
  {
    id: "seed-client-2",
    name: "Школа английского «Билим»",
    phone: "+998 90 000-00-02",
    address: "Юнусабадский р-н, ул. Аминова, 5",
    lat: 41.3650,
    lng: 69.2850,
  },
  {
    id: "seed-client-3",
    name: "Фитнес-клуб «Сила»",
    phone: "+998 90 000-00-03",
    address: "Мирабадский р-н, ул. Нукус, 20",
    lat: 41.2990,
    lng: 69.2740,
  },
  {
    id: "seed-client-4",
    name: "Клиника «Здоровье Плюс»",
    phone: "+998 90 000-00-04",
    address: "Яккасарайский р-н, ул. Шота Руставели, 30",
    lat: 41.2880,
    lng: 69.2570,
  },
  {
    id: "seed-client-5",
    name: "Магазин «Ёрдам»",
    phone: "+998 90 000-00-05",
    address: "Сергелийский р-н, ул. Янги Сергели, 8",
    lat: 41.2260,
    lng: 69.2200,
  },
];

const DAY_MS = 24 * 60 * 60 * 1000;

interface SeedRequest {
  id: string;
  clientId: string;
  description: string;
  status: "new" | "assigned" | "in_progress" | "done";
  /** Логин исполнителя или null */
  assignee: string | null;
  /** Срок в днях от сегодня (отрицательный = просрочен) или null */
  dueInDays: number | null;
}

const SEED_REQUESTS: SeedRequest[] = [
  {
    id: "seed-request-1",
    clientId: "seed-client-1",
    description: "Сайт-визитка для кофейни: меню, адрес, кнопка «Позвонить».",
    status: "new",
    assignee: null,
    dueInDays: 14,
  },
  {
    id: "seed-request-2",
    clientId: "seed-client-2",
    description: "Лендинг для набора на курсы английского с формой записи.",
    status: "assigned",
    assignee: "aziza",
    dueInDays: 7,
  },
  {
    id: "seed-request-3",
    clientId: "seed-client-3",
    description: "Интернет-магазин абонементов и спортивного питания.",
    status: "in_progress",
    assignee: "dilshod",
    dueInDays: -2,
  },
  {
    id: "seed-request-4",
    clientId: "seed-client-4",
    description: "Редизайн сайта клиники и страница записи к врачу.",
    status: "done",
    assignee: "maria",
    dueInDays: -10,
  },
  {
    id: "seed-request-5",
    clientId: "seed-client-5",
    description: "Настройка SEO и аналитики для интернет-магазина.",
    status: "assigned",
    assignee: "nilufar",
    dueInDays: 21,
  },
];

async function seedClientsAndRequests(): Promise<void> {
  await db.insert(clients).values(SEED_CLIENTS).onConflictDoNothing();

  const people = await db.select({ id: user.id, username: user.username }).from(user);
  const idByUsername = new Map(people.map((person) => [person.username, person.id]));

  const rows = SEED_REQUESTS.map((request) => ({
    id: request.id,
    clientId: request.clientId,
    description: request.description,
    status: request.status,
    assigneeId: request.assignee ? (idByUsername.get(request.assignee) ?? null) : null,
    dueAt:
      request.dueInDays === null
        ? null
        : new Date(Date.now() + request.dueInDays * DAY_MS),
  }));
  await db.insert(requests).values(rows).onConflictDoNothing();
  log(`клиентов: ${SEED_CLIENTS.length}, заявок: ${SEED_REQUESTS.length} (уже существующие пропущены)`);
}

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
  await seedOfficePlan();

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

  await seedClientsAndRequests();
}

main()
  .catch((error: unknown) => {
    process.stderr.write(`Ошибка seed: ${String(error)}\n`);
    process.exitCode = 1;
  })
  .finally(() => closeDb());
