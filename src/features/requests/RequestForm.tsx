"use client";

import { Loader2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { useActionState } from "react";
import { Link } from "@/i18n/navigation";
import { initialFormState } from "@/lib/form-state";
import type { RequestFormState, RequestFormValues } from "./form-state";
import type { RequestError } from "./service";
import { REQUEST_STATUSES } from "./workflow";

interface Option {
  id: string;
  label: string;
}

interface RequestFormProps {
  mode: "create" | "edit";
  action: (previous: RequestFormState, formData: FormData) => Promise<RequestFormState>;
  clients: Option[];
  employees: Option[];
  initialValues: RequestFormValues;
}

const baseField =
  "mt-1.5 w-full rounded-2xl border-0 bg-white/80 px-4 py-2.5 text-sm shadow-sm ring-1 transition focus:ring-2 focus:ring-slate-950 focus:outline-none";

export function RequestForm({
  mode,
  action,
  clients,
  employees,
  initialValues,
}: RequestFormProps) {
  const t = useTranslations("requests");
  const tCommon = useTranslations("common");
  const [state, formAction, isPending] = useActionState(
    action,
    initialFormState<RequestFormValues, RequestError>(),
  );

  const values = state.values ?? initialValues;
  const fieldClass = (name: string) =>
    `${baseField} ${state.invalidFields.includes(name) ? "ring-rose-400" : "ring-slate-200"}`;

  return (
    <form action={formAction} className="space-y-5">
      {state.error ? (
        <p
          role="alert"
          className="rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-700 ring-1 ring-rose-200"
        >
          {t(`errors.${state.error}`)}
        </p>
      ) : null}

      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label htmlFor="clientId" className="text-sm font-medium">
            {t("form.client")}
          </label>
          <select
            id="clientId"
            name="clientId"
            required
            defaultValue={values.clientId}
            className={fieldClass("clientId")}
          >
            <option value="" disabled>
              {t("form.chooseClient")}
            </option>
            {clients.map((client) => (
              <option key={client.id} value={client.id}>
                {client.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="assigneeId" className="text-sm font-medium">
            {t("form.assignee")}
          </label>
          <select
            id="assigneeId"
            name="assigneeId"
            defaultValue={values.assigneeId}
            className={fieldClass("assigneeId")}
          >
            <option value="">{t("unassigned")}</option>
            {employees.map((employee) => (
              <option key={employee.id} value={employee.id}>
                {employee.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div>
        <label htmlFor="description" className="text-sm font-medium">
          {t("form.description")}
        </label>
        <textarea
          id="description"
          name="description"
          required
          rows={4}
          maxLength={1000}
          defaultValue={values.description}
          className={fieldClass("description")}
        />
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label htmlFor="dueDate" className="text-sm font-medium">
            {t("form.due")}{" "}
            <span className="font-normal text-slate-400">({t("form.optional")})</span>
          </label>
          <input
            id="dueDate"
            name="dueDate"
            type="date"
            defaultValue={values.dueDate}
            className={fieldClass("dueDate")}
          />
        </div>

        {mode === "edit" ? (
          <div>
            <label htmlFor="status" className="text-sm font-medium">
              {t("form.status")}
            </label>
            <select
              id="status"
              name="status"
              defaultValue={values.status}
              className={fieldClass("status")}
            >
              {REQUEST_STATUSES.map((status) => (
                <option key={status} value={status}>
                  {t(`status.${status}`)}
                </option>
              ))}
            </select>
            <p className="mt-1 text-xs text-slate-500">{t("form.statusHint")}</p>
          </div>
        ) : null}
      </div>

      <div className="flex gap-3 pt-2">
        <button
          type="submit"
          disabled={isPending}
          className="inline-flex items-center gap-2 rounded-full bg-slate-950 px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-slate-950/20 transition-transform hover:-translate-y-0.5 disabled:opacity-70"
        >
          {isPending ? <Loader2 className="size-4 animate-spin" aria-hidden /> : null}
          {mode === "create" ? t("form.submitNew") : t("form.submitEdit")}
        </button>
        <Link
          href="/requests"
          className="rounded-full bg-white/80 px-6 py-3 text-sm font-medium text-slate-600 ring-1 ring-white transition-colors hover:bg-white"
        >
          {tCommon("cancel")}
        </Link>
      </div>
    </form>
  );
}
