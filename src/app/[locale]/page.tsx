import { getTranslations } from "next-intl/server";
import { AppShell } from "@/components/AppShell";
import { getEmployee } from "@/features/employees/service";
import { Link } from "@/i18n/navigation";
import { requireUser } from "@/lib/session";

export default async function HomePage() {
  const user = await requireUser();
  const [t, tRoles, employee] = await Promise.all([
    getTranslations("home"),
    getTranslations("roles"),
    getEmployee(user.id),
  ]);

  const facts = [
    { label: t("position"), value: user.position || "—" },
    { label: t("desk"), value: employee?.deskCode ?? t("noDesk") },
    { label: t("role"), value: tRoles(user.role) },
  ];

  return (
    <AppShell user={user}>
      <section className="rounded-3xl bg-white p-8 shadow-sm ring-1 ring-slate-200">
        <h1 className="text-2xl font-bold tracking-tight">
          {t("greeting", { name: user.name })}
        </h1>
        <dl className="mt-6 grid gap-4 sm:grid-cols-3">
          {facts.map(({ label, value }) => (
            <div key={label} className="rounded-2xl bg-slate-50 p-4">
              <dt className="text-xs font-medium tracking-wide text-slate-500 uppercase">
                {label}
              </dt>
              <dd className="mt-1 font-semibold">{value}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-6 text-sm text-slate-600">
          {user.role === "admin" ? t("adminHint") : t("employeeHint")}
        </p>
        {user.role === "admin" ? (
          <Link
            href="/employees"
            className="mt-4 inline-flex rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-indigo-700"
          >
            {t("goEmployees")}
          </Link>
        ) : null}
      </section>
    </AppShell>
  );
}
