"use client";

import { Save, Trash2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";
import type { PlanDesk, PlanEmployee } from "./types";

interface DeskPanelProps {
  desk: PlanDesk;
  employees: PlanEmployee[];
  /** Номера мест по id: подсказка, где сейчас сидит другой сотрудник */
  deskCodeById: ReadonlyMap<string, string>;
  busy: boolean;
  onSaveCodes: (codes: { code: string; pcCode: string }) => void;
  onAssign: (userId: string | null) => void;
  onDelete: () => void;
}

const field =
  "mt-1.5 w-full rounded-2xl border-0 bg-white/80 px-3 py-2 text-sm shadow-sm ring-1 ring-slate-200 transition focus:ring-2 focus:ring-slate-950 focus:outline-none";

/** Панель выбранного рабочего места. Родитель задаёт key = id места, чтобы поля сбрасывались. */
export function DeskPanel({
  desk,
  employees,
  deskCodeById,
  busy,
  onSaveCodes,
  onAssign,
  onDelete,
}: DeskPanelProps) {
  const t = useTranslations("office.desk");
  const [code, setCode] = useState(desk.code);
  const [pcCode, setPcCode] = useState(desk.pcCode);

  const codesChanged = code.trim() !== desk.code || pcCode.trim() !== desk.pcCode;
  const codesValid = code.trim() !== "" && pcCode.trim() !== "";

  return (
    <div className="space-y-4">
      <h3 className="text-lg font-semibold">{t("title")}</h3>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label htmlFor="desk-code" className="text-sm font-medium">
            {t("code")}
          </label>
          <input
            id="desk-code"
            value={code}
            maxLength={20}
            onChange={(event) => setCode(event.target.value)}
            className={field}
          />
        </div>
        <div>
          <label htmlFor="desk-pc" className="text-sm font-medium">
            {t("pc")}
          </label>
          <input
            id="desk-pc"
            value={pcCode}
            maxLength={20}
            onChange={(event) => setPcCode(event.target.value)}
            className={field}
          />
        </div>
      </div>

      <button
        type="button"
        disabled={busy || !codesChanged || !codesValid}
        onClick={() => onSaveCodes({ code: code.trim(), pcCode: pcCode.trim() })}
        className="inline-flex items-center gap-2 rounded-full bg-slate-950 px-4 py-2 text-sm font-semibold text-white shadow-lg shadow-slate-950/20 transition-transform hover:-translate-y-0.5 disabled:opacity-40 disabled:hover:translate-y-0"
      >
        <Save className="size-4" aria-hidden />
        {t("save")}
      </button>

      <div>
        <label htmlFor="desk-employee" className="text-sm font-medium">
          {t("employee")}
        </label>
        <select
          id="desk-employee"
          value={desk.employeeId ?? ""}
          disabled={busy}
          onChange={(event) => onAssign(event.target.value === "" ? null : event.target.value)}
          className={field}
        >
          <option value="">{t("nobody")}</option>
          {employees.map((employee) => {
            const elsewhere =
              employee.deskId !== null && employee.deskId !== desk.id
                ? deskCodeById.get(employee.deskId)
                : null;
            return (
              <option key={employee.id} value={employee.id}>
                {employee.name}
                {elsewhere ? ` (${elsewhere})` : ""}
              </option>
            );
          })}
        </select>
        <p className="mt-1 text-xs text-slate-500">{t("moveHint")}</p>
      </div>

      <button
        type="button"
        disabled={busy}
        onClick={onDelete}
        className="inline-flex items-center gap-2 rounded-full bg-rose-50 px-4 py-2 text-sm font-semibold text-rose-600 ring-1 ring-rose-200 transition-colors hover:bg-rose-100 disabled:opacity-40"
      >
        <Trash2 className="size-4" aria-hidden />
        {t("delete")}
      </button>
    </div>
  );
}
