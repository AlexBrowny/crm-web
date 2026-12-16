import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import { username } from "better-auth/plugins";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import * as schema from "@/db/schema";

const secret = process.env.BETTER_AUTH_SECRET;
if (!secret) {
  throw new Error(
    "Не задан BETTER_AUTH_SECRET. Скопируйте .env.example в .env.local и заполните.",
  );
}

/**
 * Вход по логину и паролю. Пароли хранятся только как хеш (scrypt, это делает
 * Better Auth). Регистрации на сайте нет: аккаунты создаёт админ.
 */
export const auth = betterAuth({
  secret,
  database: drizzleAdapter(db, { provider: "pg", schema }),
  emailAndPassword: {
    enabled: true,
    disableSignUp: true,
    minPasswordLength: 8,
    maxPasswordLength: 128,
  },
  rateLimit: { enabled: true, window: 60, max: 30 },
  user: {
    additionalFields: {
      // input: false — клиент не может сам задать роль и другие служебные поля
      role: { type: "string", required: false, defaultValue: "employee", input: false },
      position: { type: "string", required: false, defaultValue: "", input: false },
      department: { type: "string", required: false, defaultValue: "", input: false },
      locale: { type: "string", required: false, defaultValue: "ru", input: false },
      deskId: { type: "string", required: false, input: false },
      isActive: { type: "boolean", required: false, defaultValue: true, input: false },
    },
  },
  databaseHooks: {
    session: {
      create: {
        // Отключённый сотрудник не может войти
        before: async (newSession) => {
          const rows = await db
            .select({ isActive: schema.user.isActive })
            .from(schema.user)
            .where(eq(schema.user.id, newSession.userId))
            .limit(1);
          return rows[0]?.isActive === true ? { data: newSession } : false;
        },
      },
    },
  },
  // nextCookies должен стоять последним
  plugins: [username(), nextCookies()],
});
