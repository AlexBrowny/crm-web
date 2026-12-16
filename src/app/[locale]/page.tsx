import { ArrowRight } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { AppShell } from "@/components/AppShell";
import { Avatar } from "@/components/Avatar";
import { getEmployee, listEmployees } from "@/features/employees/service";
import { Link } from "@/i18n/navigation";
import { requireUser } from "@/lib/session";

const STRIP_LIMIT = 8;

export default async function HomePage() {
  const user = await requireUser();
  const [t, tRoles, tEmployees, employee, everyone] = await Promise.all([
    getTranslations("home"),
    getTranslations("roles"),
    getTranslations("employees"),
    getEmployee(user.id),
    listEmployees(),
  ]);

  const colleagues = everyone.filter((person) => person.isActive);

  const facts = [
    { label: t("position"), value: user.position || "—" },
    { label: t("desk"), value: employee?.deskCode ?? t("noDesk") },
    { label: t("role"), value: tRoles(user.role) },
  ];

  return (
    <AppShell user={user}>
      <h1 className="text-4xl font-bold tracking-tight">
        {t("greeting", { name: user.name })}
      </h1>

      <div className="mt-8 grid gap-6 xl:grid-cols-[2fr_1fr]">
        <section className="glass rounded-[1.75rem] p-6">
          <dl className="grid gap-4 sm:grid-cols-3">
            {facts.map(({ label, value }) => (
              <div key={label} className="rounded-2xl bg-white/70 p-4">
                <dt className="text-xs font-medium tracking-wide text-slate-500 uppercase">
                  {label}
                </dt>
                <dd className="mt-1 text-lg font-semibold">{value}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-6 text-sm text-slate-600">
            {user.role === "admin" ? t("adminHint") : t("employeeHint")}
          </p>
          {user.role === "admin" ? (
            <Link
              href="/employees"
              className="mt-5 inline-flex items-center gap-2 rounded-full bg-slate-950 px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-slate-950/20 transition-transform hover:-translate-y-0.5"
            >
              {t("goEmployees")}
              <ArrowRight className="size-4" aria-hidden />
            </Link>
          ) : null}
        </section>

        <section className="glass rounded-[1.75rem] p-6">
          <h2 className="text-lg font-semibold">{tEmployees("title")}</h2>
          <div className="mt-4 flex -space-x-2">
            {colleagues.slice(0, STRIP_LIMIT).map((person) => (
              <Avatar key={person.id} name={person.name} />
            ))}
          </div>
          <p className="mt-3 text-sm text-slate-500">
            {colleagues.length} · {tEmployees("subtitle")}
          </p>
        </section>
      </div>
    </AppShell>
  );
}
