"use client";

import { Save, Trash2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";
import type { PlanZone } from "./types";
import { ZONE_KINDS, type ZoneKind } from "./zones";

interface ZonePanelProps {
  zone: PlanZone;
  busy: boolean;
  onSave: (changes: { kind: ZoneKind; name: string }) => void;
  onDelete: () => void;
}

const field =
  "mt-1.5 w-full rounded-2xl border-0 bg-white/80 px-3 py-2 text-sm shadow-sm ring-1 ring-slate-200 transition focus:ring-2 focus:ring-slate-950 focus:outline-none";

/** Панель выбранной зоны. Родитель задаёт key = id зоны, чтобы поля сбрасывались. */
export function ZonePanel({ zone, busy, onSave, onDelete }: ZonePanelProps) {
  const t = useTranslations("office.zone");
  const tKinds = useTranslations("office.kinds");
  const [kind, setKind] = useState<ZoneKind>(zone.kind);
  const [name, setName] = useState(zone.name);

  const changed = kind !== zone.kind || name.trim() !== zone.name;

  return (
    <div className="space-y-4">
      <h3 className="text-lg font-semibold">{t("title")}</h3>

      <div>
        <label htmlFor="zone-kind" className="text-sm font-medium">
          {t("kind")}
        </label>
        <select
          id="zone-kind"
          value={kind}
          onChange={(event) => setKind(event.target.value as ZoneKind)}
          className={field}
        >
          {ZONE_KINDS.map((item) => (
            <option key={item} value={item}>
              {tKinds(item)}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label htmlFor="zone-name" className="text-sm font-medium">
          {t("name")}
        </label>
        <input
          id="zone-name"
          value={name}
          maxLength={60}
          placeholder={tKinds(kind)}
          onChange={(event) => setName(event.target.value)}
          className={field}
        />
        <p className="mt-1 text-xs text-slate-500">{t("nameHint")}</p>
      </div>

      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          disabled={busy || !changed}
          onClick={() => onSave({ kind, name: name.trim() })}
          className="inline-flex items-center gap-2 rounded-full bg-slate-950 px-4 py-2 text-sm font-semibold text-white shadow-lg shadow-slate-950/20 transition-transform hover:-translate-y-0.5 disabled:opacity-40 disabled:hover:translate-y-0"
        >
          <Save className="size-4" aria-hidden />
          {t("save")}
        </button>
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
    </div>
  );
}
