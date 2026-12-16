import {
  boolean,
  customType,
  doublePrecision,
  index,
  integer,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
} from "drizzle-orm/pg-core";

/**
 * Рабочие места на плане офиса (SPEC: таблица `desks`).
 * `x` и `y` — центр места в ДОЛЯХ картинки (0..1), а не в пикселях:
 * так место остаётся на своей точке при любом размере изображения.
 */
export const desks = pgTable("desks", {
  id: text("id").primaryKey(),
  code: text("code").notNull().unique(),
  /** Номер компьютера, например ПК-01 */
  pcCode: text("pc_code").unique(),
  x: doublePrecision("x").notNull(),
  y: doublePrecision("y").notNull(),
});

/** Прямоугольные зоны плана: кухня, переговорная и т.д. Размеры в долях картинки (0..1). */
export const officeZones = pgTable("office_zones", {
  id: text("id").primaryKey(),
  kind: text("kind", {
    enum: [
      "reception",
      "kitchen",
      "meeting_room",
      "restroom",
      "open_space",
      "lounge",
      "server_room",
      "storage",
      "phone_booth",
    ],
  }).notNull(),
  /** Своё название зоны; пусто = подпись по виду зоны */
  name: text("name").notNull().default(""),
  x: doublePrecision("x").notNull(),
  y: doublePrecision("y").notNull(),
  w: doublePrecision("w").notNull(),
  h: doublePrecision("h").notNull(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

/** Картинка файла как есть (bytea). */
const bytea = customType<{ data: Buffer; driverData: Uint8Array }>({
  dataType: () => "bytea",
  fromDriver: (value) => Buffer.from(value),
  toDriver: (value) => value,
});

/**
 * Картинка плана офиса. Всегда одна строка с id = 'main'.
 * Если картинки нет (`image` пуст), на сайте рисуется схематичный пол.
 */
export const officePlan = pgTable("office_plan", {
  id: text("id").primaryKey(),
  image: bytea("image"),
  mimeType: text("mime_type"),
  /** Натуральный размер картинки в пикселях: нужен для пропорций */
  width: integer("width"),
  height: integer("height"),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

/**
 * Сотрудники и админы (SPEC: таблица `users`).
 * Имя таблицы и ключевые колонки (`user`, `session`, `account`, `verification`)
 * задаёт Better Auth, поэтому они называются так.
 * Пароль здесь не хранится: только хеш в `account.password`.
 */
export const user = pgTable(
  "user",
  {
    id: text("id").primaryKey(),
    name: text("name").notNull(),
    email: text("email").notNull().unique(),
    emailVerified: boolean("email_verified").notNull().default(false),
    image: text("image"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
    // Better Auth: плагин username
    username: text("username").unique(),
    displayUsername: text("display_username"),
    // Поля Офис-CRM
    role: text("role", { enum: ["admin", "employee"] })
      .notNull()
      .default("employee"),
    position: text("position").notNull().default(""),
    department: text("department").notNull().default(""),
    locale: text("locale", { enum: ["ru", "uz"] })
      .notNull()
      .default("ru"),
    deskId: text("desk_id").references(() => desks.id, {
      onDelete: "set null",
    }),
    isActive: boolean("is_active").notNull().default(true),
  },
  (table) => [
    // За одним местом может сидеть только один сотрудник
    uniqueIndex("user_desk_id_unique").on(table.deskId),
  ],
);

export const session = pgTable("session", {
  id: text("id").primaryKey(),
  expiresAt: timestamp("expires_at").notNull(),
  token: text("token").notNull().unique(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
  ipAddress: text("ip_address"),
  userAgent: text("user_agent"),
  userId: text("user_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
});

export const account = pgTable("account", {
  id: text("id").primaryKey(),
  accountId: text("account_id").notNull(),
  providerId: text("provider_id").notNull(),
  userId: text("user_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
  accessToken: text("access_token"),
  refreshToken: text("refresh_token"),
  idToken: text("id_token"),
  accessTokenExpiresAt: timestamp("access_token_expires_at"),
  refreshTokenExpiresAt: timestamp("refresh_token_expires_at"),
  scope: text("scope"),
  password: text("password"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const verification = pgTable("verification", {
  id: text("id").primaryKey(),
  identifier: text("identifier").notNull(),
  value: text("value").notNull(),
  expiresAt: timestamp("expires_at").notNull(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

/** Клиенты студии: адрес и точка на карте (SPEC: таблица `clients`). */
export const clients = pgTable("clients", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  phone: text("phone").notNull(),
  address: text("address").notNull(),
  lat: doublePrecision("lat").notNull(),
  lng: doublePrecision("lng").notNull(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

/** Заявки клиентов (SPEC: таблица `requests`). */
export const requests = pgTable(
  "requests",
  {
    id: text("id").primaryKey(),
    // Клиента с заявками удалить нельзя: история важнее
    clientId: text("client_id")
      .notNull()
      .references(() => clients.id, { onDelete: "restrict" }),
    description: text("description").notNull(),
    status: text("status", {
      enum: ["new", "assigned", "in_progress", "done"],
    })
      .notNull()
      .default("new"),
    // Если сотрудника удалят, заявка останется без исполнителя
    assigneeId: text("assignee_id").references(() => user.id, {
      onDelete: "set null",
    }),
    dueAt: timestamp("due_at"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (table) => [
    index("requests_status_idx").on(table.status),
    index("requests_assignee_idx").on(table.assigneeId),
  ],
);

/**
 * Журнал отметок: записи только добавляются (SPEC: `attendance_events`).
 * Сейчас используются приход (`check_in`) и уход в конце дня (`leave` + `end_of_day`).
 */
export const attendanceEvents = pgTable(
  "attendance_events",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    type: text("type", { enum: ["check_in", "leave"] }).notNull(),
    reason: text("reason", {
      enum: ["lunch", "field_visit", "personal", "end_of_day"],
    }),
    at: timestamp("at").notNull(),
    /** Отметку поставил админ вместо сотрудника */
    manual: boolean("manual").notNull().default(false),
    createdBy: text("created_by"),
  },
  (table) => [index("attendance_events_user_at_idx").on(table.userId, table.at)],
);

/**
 * Итог рабочего дня сотрудника: одна строка на сотрудника и дату (SPEC: `workdays`).
 * `date` — дата по Ташкенту, ГГГГ-ММ-ДД.
 */
export const workdays = pgTable(
  "workdays",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    date: text("date").notNull(),
    checkInAt: timestamp("check_in_at").notNull(),
    /** Пусто, пока сотрудник не нажал «Закончить работу» */
    checkOutAt: timestamp("check_out_at"),
    lateMinutes: integer("late_minutes").notNull().default(0),
  },
  (table) => [uniqueIndex("workdays_user_date_unique").on(table.userId, table.date)],
);

export type UserRow = typeof user.$inferSelect;
export type DeskRow = typeof desks.$inferSelect;
