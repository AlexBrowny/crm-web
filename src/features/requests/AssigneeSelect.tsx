"use client";

import { Loader2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { useActionState } from "react";
import { assignRequestAction } from "./actions";
import type { AssignState } from "./form-state";

export interface AssigneeOption {
  id: string;
  name: string;
}

interface AssigneeSelectProps {
  requestId: string;
  currentId: string | null;
  employees: AssigneeOption[];
}

/** Выпадающий список: выбрал сотрудника, назначение сохраняется сразу. */
export function AssigneeSelect({ requestId, currentId, employees }: AssigneeSelectProps) {
  const t = useTranslations("requests");
  const [state, formAction, isPending] = useActionState<AssignState, FormData>(
    assignRequestAction.bind(null, requestId),
    { error: null },
  );

  return (
    <form action={formAction} className="min-w-44">
      <div className="relative">
        <select
          name="assigneeId"
          aria-label={t("columns.assignee")}
          defaultValue={currentId ?? ""}
          disabled={isPending}
          onChange={(event) => event.currentTarget.form?.requestSubmit()}
          className="w-full rounded-full border-0 bg-white/85 py-2 pr-8 pl-4 text-sm font-medium shadow-sm ring-1 ring-white transition focus:ring-2 focus:ring-slate-950 focus:outline-none disabled:opacity-60"
        >
          <option value="">{t("unassigned")}</option>
          {employees.map((employee) => (
            <option key={employee.id} value={employee.id}>
              {employee.name}
            </option>
          ))}
        </select>
        {isPending ? (
          <Loader2
            className="absolute top-1/2 right-3 size-4 -translate-y-1/2 animate-spin text-slate-500"
            aria-hidden
          />
        ) : null}
      </div>
      {state.error ? (
        <p role="alert" className="mt-1 text-xs text-rose-600">
          {t(`errors.${state.error}`)}
        </p>
      ) : null}
    </form>
  );
}
