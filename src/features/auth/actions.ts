"use server";

import { APIError } from "better-auth/api";
import { headers } from "next/headers";
import { getLocale } from "next-intl/server";
import { redirect } from "@/i18n/navigation";
import { auth } from "@/lib/auth";
import { readField } from "@/features/employees/schemas";
import type { LoginState } from "./types";

export async function loginAction(
  _previous: LoginState,
  formData: FormData,
): Promise<LoginState> {
  const username = readField(formData, "username").trim();
  const password = readField(formData, "password");

  if (!username || !password) {
    return { error: "invalid", username };
  }

  try {
    await auth.api.signInUsername({
      body: { username, password },
      headers: await headers(),
    });
  } catch (error: unknown) {
    if (error instanceof APIError) {
      return {
        error: error.status === "TOO_MANY_REQUESTS" ? "tooMany" : "invalid",
        username,
      };
    }
    process.stderr.write(`Ошибка входа: ${String(error)}\n`);
    return { error: "unknown", username };
  }

  // redirect вне try/catch: он работает через исключение
  redirect({ href: "/", locale: await getLocale() });
  return { error: null, username };
}

export async function logoutAction(): Promise<void> {
  await auth.api.signOut({ headers: await headers() });
  redirect({ href: "/login", locale: await getLocale() });
}
