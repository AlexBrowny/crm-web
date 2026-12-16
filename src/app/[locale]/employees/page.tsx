import { Pencil, Plus } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { AppShell } from "@/components/AppShell";
import { listEmployees } from "@/features/employees/service";
import { Link } from "@/i18n/navigation";
import { requireUser } from "@/lib/session";

export default async function EmployeesPage() {
  const user = await requireUser();
  const isAdmin = user.role === "admin";
  const [t, tRoles, employees] = await Promise.all([
    getTranslations("employees"),
    getTranslations("roles"),
    listEmployees(),
  ]);

  // Сотруднику показываем только рабочие данные: без логинов и статуса доступа
  const visible = isAdmin ? employees : employees.filter((e) => e.isActive);

  const cell = "px-4 py-3 text-sm";
  const head = "px-4 py-3 text-left text-xs font-semibold tracking-wide text-slate-500 uppercase";

  return (
    <AppShell user={user}>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">{t("title")}</h1>
          <p className="mt-1 text-sm text-slate-500">{t("subtitle")}</p>
        </div>
        {isAdmin ? (
          <Link
            href="/employees/new"
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-indigo-600/20 transition-colors hover:bg-indigo-700"
          >
            <Plus className="size-4" aria-hidden />
            {t("add")}
          </Link>
        ) : null}
      </div>

      <div className="mt-6 overflow-x-auto rounded-2xl bg-white shadow-sm ring-1 ring-slate-200">
        <table className="min-w-full divide-y divide-slate-100">
          <thead className="bg-slate-50">
            <tr>
              <th className={head}>{t("columns.name")}</th>
              <th className={head}>{t("columns.position")}</th>
              <th className={head}>{t("columns.department")}</th>
              <th className={head}>{t("columns.desk")}</th>
              {isAdmin ? (
                <>
                  <th className={head}>{t("columns.username")}</th>
                  <th className={head}>{t("columns.role")}</th>
                  <th className={head}>{t("columns.status")}</th>
                  <th className={head} />
                </>
              ) : null}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {visible.length === 0 ? (
              <tr>
                <td colSpan={8} className={`${cell} text-center text-slate-500`}>
                  {t("empty")}
                </td>
              </tr>
            ) : null}
            {visible.map((employee) => (
              <tr key={employee.id} className="transition-colors hover:bg-slate-50">
                <td className={`${cell} font-semibold`}>{employee.name}</td>
                <td className={cell}>{employee.position}</td>
                <td className={cell}>{employee.department || "—"}</td>
                <td className={cell}>{employee.deskCode ?? "—"}</td>
                {isAdmin ? (
                  <>
                    <td className={`${cell} font-mono text-xs`}>{employee.username}</td>
                    <td className={cell}>{tRoles(employee.role)}</td>
                    <td className={cell}>
                      <span
                        className={`rounded-full px-2.5 py-1 text-xs font-medium ${
                          employee.isActive
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-slate-100 text-slate-500"
                        }`}
                      >
                        {employee.isActive
                          ? t("status.active")
                          : t("status.inactive")}
                      </span>
                    </td>
                    <td className={`${cell} text-right`}>
                      <Link
                        href={`/employees/${employee.id}`}
                        className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold text-indigo-700 ring-1 ring-indigo-200 transition-colors hover:bg-indigo-50"
                      >
                        <Pencil className="size-3.5" aria-hidden />
                        {t("edit")}
                      </Link>
                    </td>
                  </>
                ) : null}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </AppShell>
  );
}
