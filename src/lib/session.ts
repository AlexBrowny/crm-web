import { headers } from "next/headers";
import { getLocale } from "next-intl/server";
import { cache } from "react";
import { redirect } from "@/i18n/navigation";
import { auth } from "@/lib/auth";
import type { Role } from "@/features/employees/schemas";

export interface CurrentUser {
  id: string;
  name: string;
  username: string;
  role: Role;
  position: string;
}

/**
 * Текущий пользователь по cookie сессии или null.
 * Отключённый сотрудник считается не вошедшим.
 */
export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  const session = await auth.api.getSession({ headers: await headers() });
  const found = session?.user;
  if (!found || !found.isActive) return null;

  return {
    id: found.id,
    name: found.name,
    username: found.username ?? "",
    role: found.role === "admin" ? "admin" : "employee",
    position: found.position ?? "",
  };
});

export async function requireUser(): Promise<CurrentUser> {
  const current = await getCurrentUser();
  if (!current) {
    redirect({ href: "/login", locale: await getLocale() });
  }
  return current as CurrentUser;
}

/** Только для админа. Сотрудника возвращает на главную. */
export async function requireAdmin(): Promise<CurrentUser> {
  const current = await requireUser();
  if (current.role !== "admin") {
    redirect({ href: "/", locale: await getLocale() });
  }
  return current;
}
