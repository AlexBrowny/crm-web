"use client";

import { Loader2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { useActionState } from "react";
import { Link } from "@/i18n/navigation";
import type { EmployeeFormState, EmployeeFormValues } from "./form-state";
import { INITIAL_EMPLOYEE_FORM_STATE } from "./form-state";
import type { DeskOption } from "./service";

interface EmployeeFormProps {
  mode: "create" | "edit";
  action: (
    previous: EmployeeFormState,
    formData: FormData,
  ) => Promise<EmployeeFormState>;
  desks: DeskOption[];
  /** Начальные значения (при редактировании) */
  initialValues: EmployeeFormValues;
  /** id редактируемого сотрудника: его место не считается занятым */
  employeeId?: string;
  /** Админ редактирует самого себя: роль и доступ менять нельзя */
  isSelf?: boolean;
}

const baseField =
  "mt-1.5 w-full rounded-xl border-0 bg-white px-4 py-2.5 text-sm shadow-sm ring-1 transition focus:ring-2 focus:ring-indigo-500 focus:outline-none";

export function EmployeeForm({
  mode,
  action,
  desks,
  initialValues,
  employeeId,
  isSelf = false,
}: EmployeeFormProps) {
  const t = useTranslations("employees");
  const tRoles = useTranslations("roles");
  const tCommon = useTranslations("common");
  const [state, formAction, isPending] = useActionState(
    action,
    INITIAL_EMPLOYEE_FORM_STATE,
  );

  // После ошибки показываем то, что человек ввёл, а не исходные значения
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
          <label htmlFor="name" className="text-sm font-medium">
            {t("form.name")}
          </label>
          <input
            id="name"
            name="name"
            required
            maxLength={100}
            defaultValue={values.name}
            className={fieldClass("name")}
          />
        </div>

        <div>
          <label htmlFor="position" className="text-sm font-medium">
            {t("form.position")}
          </label>
          <input
            id="position"
            name="position"
            required
            maxLength={100}
            defaultValue={values.position}
            className={fieldClass("position")}
          />
        </div>

        <div>
          <label htmlFor="department" className="text-sm font-medium">
            {t("form.department")}{" "}
            <span className="font-normal text-slate-400">
              ({t("form.departmentOptional")})
            </span>
          </label>
          <input
            id="department"
            name="department"
            maxLength={100}
            defaultValue={values.department}
            className={fieldClass("department")}
          />
        </div>

        <div>
          <label htmlFor="deskId" className="text-sm font-medium">
            {t("form.desk")}
          </label>
          <select
            id="deskId"
            name="deskId"
            defaultValue={values.deskId}
            className={fieldClass("deskId")}
          >
            <option value="">{t("form.noDesk")}</option>
            {desks.map((desk) => {
              const isTaken =
                desk.occupiedBy !== null && desk.occupiedBy !== employeeId;
              return (
                <option key={desk.id} value={desk.id} disabled={isTaken}>
                  {desk.code}
                  {isTaken ? ` (${t("form.deskTaken")})` : ""}
                </option>
              );
            })}
          </select>
        </div>

        <div>
          <label htmlFor="username" className="text-sm font-medium">
            {t("form.username")}
          </label>
          <input
            id="username"
            name="username"
            required
            autoCapitalize="none"
            spellCheck={false}
            autoComplete="off"
            maxLength={32}
            defaultValue={values.username}
            className={fieldClass("username")}
          />
          <p className="mt-1 text-xs text-slate-500">{t("form.usernameHint")}</p>
        </div>

        <div>
          <label htmlFor="password" className="text-sm font-medium">
            {t("form.password")}
          </label>
          <input
            id="password"
            name="password"
            type="password"
            autoComplete="new-password"
            required={mode === "create"}
            minLength={mode === "create" ? 8 : undefined}
            maxLength={128}
            className={fieldClass("password")}
          />
          <p className="mt-1 text-xs text-slate-500">
            {mode === "create"
              ? t("form.passwordHintNew")
              : t("form.passwordHintEdit")}
          </p>
        </div>

        <div>
          <label htmlFor="role" className="text-sm font-medium">
            {t("form.role")}
          </label>
          <select
            id="role"
            name="role"
            defaultValue={values.role}
            disabled={isSelf}
            className={fieldClass("role")}
          >
            <option value="employee">{tRoles("employee")}</option>
            <option value="admin">{tRoles("admin")}</option>
          </select>
          {/* disabled-поле не отправляется, поэтому дублируем скрытым */}
          {isSelf ? <input type="hidden" name="role" value={values.role} /> : null}
        </div>

        {mode === "edit" ? (
          <div className="flex items-end pb-2">
            <label className="flex items-center gap-2 text-sm font-medium">
              <input
                type="checkbox"
                name="isActive"
                defaultChecked={values.isActive}
                disabled={isSelf}
                className="size-4 rounded border-slate-300 text-indigo-600"
              />
              {t("form.isActive")}
            </label>
            {isSelf && values.isActive ? (
              <input type="hidden" name="isActive" value="on" />
            ) : null}
          </div>
        ) : null}
      </div>

      {isSelf ? (
        <p className="text-xs text-slate-500">{t("form.selfHint")}</p>
      ) : null}

      <div className="flex gap-3 pt-2">
        <button
          type="submit"
          disabled={isPending}
          className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-indigo-600/20 transition-colors hover:bg-indigo-700 disabled:opacity-70"
        >
          {isPending ? <Loader2 className="size-4 animate-spin" aria-hidden /> : null}
          {mode === "create" ? t("form.submitNew") : t("form.submitEdit")}
        </button>
        <Link
          href="/employees"
          className="rounded-xl px-5 py-2.5 text-sm font-medium text-slate-600 ring-1 ring-slate-200 transition-colors hover:bg-slate-100"
        >
          {tCommon("cancel")}
        </Link>
      </div>
    </form>
  );
}
