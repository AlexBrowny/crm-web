import { AlertCircle, ArrowRight, Pencil, Plus } from "lucide-react";
import { getLocale, getTranslations } from "next-intl/server";
import { StaggerBody, StaggerRow } from "@/components/motion/Stagger";
import { listEmployees } from "@/features/employees/service";
import { AssigneeSelect } from "@/features/requests/AssigneeSelect";
import {
  countRequestsByStatus,
  listRequests,
  type StatusFilter,
} from "@/features/requests/service";
import { StatusBadge } from "@/features/requests/StatusBadge";
import { StatusTabs } from "@/features/requests/StatusTabs";
import { isOverdue, isRequestStatus, REQUEST_STATUSES } from "@/features/requests/workflow";
import { Link } from "@/i18n/navigation";
import { formatDate } from "@/lib/dates";
import { requireUser } from "@/lib/session";

interface RequestsPageProps {
  searchParams: Promise<{ status?: string }>;
}

function parseFilter(value: string | undefined): StatusFilter {
  return isRequestStatus(value) ? value : "all";
}

export default async function RequestsPage({ searchParams }: RequestsPageProps) {
  const user = await requireUser();
  const isAdmin = user.role === "admin";
  const filter = parseFilter((await searchParams).status);
  // Сотрудник видит только свои заявки
  const scope = isAdmin ? undefined : user.id;

  const [t, locale, rows, counts, everyone] = await Promise.all([
    getTranslations("requests"),
    getLocale(),
    listRequests({ status: filter, assigneeId: scope }),
    countRequestsByStatus(scope),
    isAdmin ? listEmployees() : Promise.resolve([]),
  ]);

  const assignable = everyone
    .filter((person) => person.isActive)
    .map((person) => ({ id: person.id, name: person.name }));

  const tabs = (["all", ...REQUEST_STATUSES] as const).map((key) => ({
    key,
    label: t(`status.${key}`),
    count: counts[key],
  }));

  const cell = "px-5 py-3.5 text-sm align-top";
  const head =
    "px-5 py-3.5 text-left text-xs font-semibold tracking-wide text-slate-500 uppercase";

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-4xl font-bold tracking-tight">{t("title")}</h1>
          <p className="mt-2 text-sm text-slate-500">
            {isAdmin ? t("subtitle") : t("subtitleMine")}
          </p>
        </div>
        {isAdmin ? (
          <Link
            href="/requests/new"
            className="inline-flex items-center gap-2 rounded-full bg-slate-950 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-slate-950/20 transition-transform hover:-translate-y-0.5"
          >
            <Plus className="size-4" aria-hidden />
            {t("add")}
          </Link>
        ) : null}
      </div>

      <div className="mt-6">
        <StatusTabs tabs={tabs} current={filter} />
      </div>

      <div className="glass mt-4 overflow-x-auto rounded-[1.75rem]">
        <table className="min-w-full">
          <thead>
            <tr className="border-b border-white/70">
              <th className={head}>{t("columns.client")}</th>
              <th className={head}>{t("columns.description")}</th>
              <th className={head}>{t("columns.status")}</th>
              <th className={head}>{t("columns.assignee")}</th>
              <th className={head}>{t("columns.due")}</th>
              <th className={head} />
            </tr>
          </thead>
          {/* key меняется вместе с фильтром, чтобы строки появлялись заново */}
          <StaggerBody key={filter}>
            {rows.length === 0 ? (
              <tr>
                <td colSpan={6} className={`${cell} text-center text-slate-500`}>
                  {t("empty")}
                </td>
              </tr>
            ) : null}
            {rows.map((row) => {
              const overdue = isOverdue(row.dueAt, row.status);
              return (
                <StaggerRow
                  key={row.id}
                  className="border-b border-white/60 transition-colors last:border-0 hover:bg-white/60"
                >
                  <td className={`${cell} font-semibold`}>{row.clientName}</td>
                  <td className={`${cell} max-w-xs text-slate-700`}>
                    <p className="line-clamp-2">{row.description}</p>
                  </td>
                  <td className={cell}>
                    <StatusBadge status={row.status} label={t(`status.${row.status}`)} />
                  </td>
                  <td className={cell}>
                    {isAdmin ? (
                      <AssigneeSelect
                        // key: при смене исполнителя через форму выбор обновляется
                        key={`${row.id}-${row.assigneeId ?? "none"}`}
                        requestId={row.id}
                        currentId={row.assigneeId}
                        employees={assignable}
                      />
                    ) : (
                      (row.assigneeName ?? "—")
                    )}
                  </td>
                  <td className={cell}>
                    {row.dueAt ? (
                      <span
                        className={`inline-flex items-center gap-1.5 whitespace-nowrap ${
                          overdue ? "font-semibold text-rose-600" : ""
                        }`}
                      >
                        {overdue ? (
                          <AlertCircle className="size-4" aria-label={t("overdue")} />
                        ) : null}
                        {formatDate(row.dueAt, locale)}
                      </span>
                    ) : (
                      "—"
                    )}
                  </td>
                  <td className={`${cell} text-right`}>
                    <Link
                      href={`/requests/${row.id}`}
                      title={isAdmin ? t("edit") : t("open")}
                      aria-label={`${isAdmin ? t("edit") : t("open")}: ${row.clientName}`}
                      className="icon-btn size-9 hover:-translate-y-0.5"
                    >
                      {isAdmin ? (
                        <Pencil className="size-4" aria-hidden />
                      ) : (
                        <ArrowRight className="size-4" aria-hidden />
                      )}
                    </Link>
                  </td>
                </StaggerRow>
              );
            })}
          </StaggerBody>
        </table>
      </div>
    </>
  );
}
