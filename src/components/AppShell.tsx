import { Layers, LogOut } from "lucide-react";
import { getTranslations } from "next-intl/server";
import type { ReactNode } from "react";
import { logoutAction } from "@/features/auth/actions";
import type { CurrentUser } from "@/lib/session";
import { Avatar } from "./Avatar";
import { LanguageSwitcher } from "./LanguageSwitcher";
import { NavLinks } from "./NavLinks";
import { SideRail } from "./SideRail";

interface AppShellProps {
  user: CurrentUser;
  children: ReactNode;
}

const NAV_ITEMS = [
  { href: "/", key: "home" },
  { href: "/office", key: "office" },
  { href: "/requests", key: "requests" },
  { href: "/clients", key: "clients" },
  { href: "/employees", key: "employees" },
] as const;

export async function AppShell({ user, children }: AppShellProps) {
  const t = await getTranslations("common");
  const tRoles = await getTranslations("roles");

  return (
    <div className="mx-auto max-w-[1400px] p-3 sm:p-5">
      <div className="glass min-h-[calc(100vh-2.5rem)] rounded-[2rem] p-4 sm:p-6">
        <header className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <Layers className="size-7 text-slate-950" aria-hidden />
            <span className="text-xl font-bold tracking-tight">
              {t("appName")}
            </span>
          </div>

          <NavLinks items={NAV_ITEMS} />

          <div className="flex items-center gap-3">
            <LanguageSwitcher />
            <div className="hidden text-right leading-tight sm:block">
              <p className="text-sm font-semibold">{user.name}</p>
              <p className="text-xs text-slate-500">{tRoles(user.role)}</p>
            </div>
            <Avatar name={user.name} />
            <form action={logoutAction}>
              <button
                type="submit"
                title={t("logout")}
                aria-label={t("logout")}
                className="icon-btn hover:-translate-y-0.5"
              >
                <LogOut className="size-[18px]" aria-hidden />
              </button>
            </form>
          </div>
        </header>

        <div className="mt-8 grid gap-6 lg:grid-cols-[3rem_1fr]">
          <SideRail />
          <main className="min-w-0">{children}</main>
        </div>
      </div>
    </div>
  );
}
