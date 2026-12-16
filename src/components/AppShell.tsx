import { LogOut } from "lucide-react";
import { getTranslations } from "next-intl/server";
import type { ReactNode } from "react";
import { logoutAction } from "@/features/auth/actions";
import type { CurrentUser } from "@/lib/session";
import { LanguageSwitcher } from "./LanguageSwitcher";
import { NavLinks } from "./NavLinks";

interface AppShellProps {
  user: CurrentUser;
  children: ReactNode;
}

const NAV_ITEMS = [
  { href: "/", key: "home" },
  { href: "/employees", key: "employees" },
] as const;

export async function AppShell({ user, children }: AppShellProps) {
  const t = await getTranslations("common");
  const tRoles = await getTranslations("roles");

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-10 border-b border-slate-200 bg-white/80 backdrop-blur">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3">
          <div className="flex items-center gap-6">
            <span className="text-base font-bold tracking-tight text-indigo-700">
              {t("appName")}
            </span>
            <NavLinks items={NAV_ITEMS} />
          </div>
          <div className="flex items-center gap-3">
            <LanguageSwitcher />
            <div className="hidden text-right leading-tight sm:block">
              <p className="text-sm font-semibold">{user.name}</p>
              <p className="text-xs text-slate-500">{tRoles(user.role)}</p>
            </div>
            <form action={logoutAction}>
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium text-slate-600 ring-1 ring-slate-200 transition-colors hover:bg-slate-100"
              >
                <LogOut className="size-4" aria-hidden />
                {t("logout")}
              </button>
            </form>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-8">{children}</main>
    </div>
  );
}
