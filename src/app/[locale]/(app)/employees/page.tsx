import { Pencil, Plus } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { Avatar } from "@/components/Avatar";
import { StaggerBody, StaggerRow } from "@/components/motion/Stagger";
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

  const cell = "px-5 py-3.5 text-sm";
  const head =
    "px-5 py-3.5 text-left text-xs font-semibold tracking-wide text-slate-500 uppercase";

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-4xl font-bold tracking-tight">{t("title")}</h1>
          <p className="mt-2 text-sm text-slate-500">{t("subtitle")}</p>
        </div>
        {isAdmin ? (
          <Link
            href="/employees/new"
            className="inline-flex items-center gap-2 rounded-full bg-slate-950 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-slate-950/20 transition-transform hover:-translate-y-0.5"
          >
            <Plus className="size-4" aria-hidden />
            {t("add")}
          </Link>
        ) : null}
      </div>

      <div className="glass mt-6 overflow-x-auto rounded-[1.75rem]">
        <table className="min-w-full">
          <thead>
            <tr className="border-b border-white/70">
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
          <StaggerBody>
            {visible.length === 0 ? (
              <tr>
                <td colSpan={8} className={`${cell} text-center text-slate-500`}>
                  {t("empty")}
                </td>
              </tr>
            ) : null}
            {visible.map((employee) => (
              <StaggerRow
                key={employee.id}
                className="border-b border-white/60 transition-colors last:border-0 hover:bg-white/60"
              >
                <td className={cell}>
                  <div className="flex items-center gap-3">
                    <Avatar name={employee.name} size="sm" />
                    <span className="font-semibold">{employee.name}</span>
                  </div>
                </td>
                <td className={cell}>{employee.position}</td>
                <td className={cell}>{employee.department || "—"}</td>
                <td className={cell}>{employee.deskCode ?? "—"}</td>
                {isAdmin ? (
                  <>
                    <td className={`${cell} font-mono text-xs`}>
                      {employee.username}
                    </td>
                    <td className={cell}>{tRoles(employee.role)}</td>
                    <td className={cell}>
                      <span
                        className={`rounded-full px-3 py-1 text-xs font-semibold ${
                          employee.isActive
                            ? "bg-blue-100 text-blue-700"
                            : "bg-rose-100 text-rose-600"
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
                        title={t("edit")}
                        aria-label={`${t("edit")}: ${employee.name}`}
                        className="icon-btn size-9 hover:-translate-y-0.5"
                      >
                        <Pencil className="size-4" aria-hidden />
                      </Link>
                    </td>
                  </>
                ) : null}
              </StaggerRow>
            ))}
          </StaggerBody>
        </table>
      </div>
    </>
  );
}
