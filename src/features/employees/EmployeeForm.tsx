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
  /** РќР°С‡Р°Р»СЊРЅС‹Рµ Р·РЅР°С‡РµРЅРёСЏ (РїСЂРё СЂРµРґР°РєС‚РёСЂРѕРІР°РЅРёРё) */
  initialValues: EmployeeFormValues;
  /** id СЂРµРґР°РєС‚РёСЂСѓРµРјРѕРіРѕ СЃРѕС‚СЂСѓРґРЅРёРєР°: РµРіРѕ РјРµСЃС‚Рѕ РЅРµ СЃС‡РёС‚Р°РµС‚СЃСЏ Р·Р°РЅСЏС‚С‹Рј */
  employeeId?: string;
  /** РђРґРјРёРЅ СЂРµРґР°РєС‚РёСЂСѓРµС‚ СЃР°РјРѕРіРѕ СЃРµР±СЏ: СЂРѕР»СЊ Рё РґРѕСЃС‚СѓРї РјРµРЅСЏС‚СЊ РЅРµР»СЊР·СЏ */
  isSelf?: boolean;
}

const baseField =
  "mt-1.5 w-full rounded-2xl border-0 bg-white/80 px-4 py-2.5 text-sm shadow-sm ring-1 transition focus:ring-2 focus:ring-slate-950 focus:outline-none";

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

  // РџРѕСЃР»Рµ РѕС€РёР±РєРё РїРѕРєР°Р·С‹РІР°РµРј С‚Рѕ, С‡С‚Рѕ С‡РµР»РѕРІРµРє РІРІС‘Р», Р° РЅРµ РёСЃС…РѕРґРЅС‹Рµ Р·РЅР°С‡РµРЅРёСЏ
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
                  {desk.pcCode ? ` · ${desk.pcCode}` : ""}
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
          {/* disabled-РїРѕР»Рµ РЅРµ РѕС‚РїСЂР°РІР»СЏРµС‚СЃСЏ, РїРѕСЌС‚РѕРјСѓ РґСѓР±Р»РёСЂСѓРµРј СЃРєСЂС‹С‚С‹Рј */}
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
                className="size-4 rounded border-slate-300 text-slate-950"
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
          className="inline-flex items-center gap-2 rounded-full bg-slate-950 px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-slate-950/20 transition-transform hover:-translate-y-0.5 disabled:opacity-70"
        >
          {isPending ? <Loader2 className="size-4 animate-spin" aria-hidden /> : null}
          {mode === "create" ? t("form.submitNew") : t("form.submitEdit")}
        </button>
        <Link
          href="/employees"
          className="rounded-full bg-white/80 px-6 py-3 text-sm font-medium text-slate-600 ring-1 ring-white transition-colors hover:bg-white"
        >
          {tCommon("cancel")}
        </Link>
      </div>
    </form>
  );
}

