import type { PlanDesk, PlanZone } from "./types";
import { ZONE_COLORS, type ZoneKind } from "./zones";

const percent = (fraction: number): string => `${(fraction * 100).toFixed(4)}%`;

interface PlanZonesProps {
  zones: PlanZone[];
  kindLabels: Readonly<Record<ZoneKind, string>>;
  selectedId?: string | null;
  /** Показывать ручку изменения размера у выбранной зоны */
  showResizeHandle?: boolean;
}

/** Зоны: полупрозрачные цветные прямоугольники с подписью. Всё в процентах поля. */
export function PlanZones({ zones, kindLabels, selectedId, showResizeHandle = false }: PlanZonesProps) {
  return (
    <>
      {zones.map((zone) => {
        const color = ZONE_COLORS[zone.kind];
        const isSelected = zone.id === selectedId;
        return (
          <div
            key={zone.id}
            data-zone-id={zone.id}
            className="plan-zone absolute z-10 rounded-lg"
            style={{
              left: percent(zone.x),
              top: percent(zone.y),
              width: percent(zone.w),
              height: percent(zone.h),
              background: `${color}${zone.kind === "open_space" ? "14" : "2e"}`,
              border: `2px ${isSelected ? "solid" : "dashed"} ${color}${isSelected ? "" : "aa"}`,
              boxShadow: isSelected ? `0 0 0 3px ${color}55` : undefined,
            }}
          >
            <span
              className="absolute top-1 left-1.5 rounded-md bg-white/85 px-1.5 py-0.5 leading-tight font-semibold shadow-sm"
              style={{ color, fontSize: "clamp(8px, 1cqw, 13px)" }}
            >
              {zone.name || kindLabels[zone.kind]}
            </span>
            {isSelected && showResizeHandle ? (
              <span
                data-resize-id={zone.id}
                className="absolute -right-2 -bottom-2 size-4 cursor-nwse-resize rounded-sm bg-white shadow ring-2 ring-slate-950"
              />
            ) : null}
          </div>
        );
      })}
    </>
  );
}

interface PlanDesksProps {
  desks: PlanDesk[];
  selectedId?: string | null;
  /** Место этого сотрудника подсвечивается (для просмотра сотрудником) */
  highlightUserId?: string;
}

/** Рабочие места: метка с номером места, номером компьютера и именем сотрудника. */
export function PlanDesks({ desks, selectedId, highlightUserId }: PlanDesksProps) {
  return (
    <>
      {desks.map((desk) => {
        const isSelected = desk.id === selectedId;
        const isMine = highlightUserId !== undefined && desk.employeeId === highlightUserId;
        const isOccupied = desk.employeeId !== null;
        const firstName = desk.employeeName?.split(" ")[0];

        let tone = "bg-white text-slate-700 ring-slate-300";
        if (isOccupied) tone = "bg-slate-950 text-white ring-white";
        if (isMine) tone = "bg-indigo-600 text-white ring-indigo-200";

        return (
          <div
            key={desk.id}
            data-desk-id={desk.id}
            title={[desk.code, desk.pcCode, desk.employeeName].filter(Boolean).join(" · ")}
            className="plan-marker absolute z-20 flex cursor-pointer flex-col items-center"
            style={{ left: percent(desk.x), top: percent(desk.y) }}
          >
            <span
              className={`rounded-full px-2 py-1 leading-none font-bold shadow-md ring-2 transition-shadow ${tone} ${
                isSelected ? "shadow-[0_0_0_4px_rgb(99_102_241/0.55)]" : ""
              }`}
              style={{ fontSize: "clamp(8px, 1.05cqw, 13px)" }}
            >
              {desk.code}
            </span>
            <span
              className="mt-0.5 rounded bg-white/90 px-1 leading-tight text-slate-600 shadow-sm"
              style={{ fontSize: "clamp(7px, 0.85cqw, 11px)" }}
            >
              {desk.pcCode}
            </span>
            {firstName ? (
              <span
                className="mt-0.5 max-w-[8cqw] truncate rounded bg-slate-950/80 px-1 leading-tight text-white"
                style={{ fontSize: "clamp(7px, 0.85cqw, 11px)" }}
              >
                {firstName}
              </span>
            ) : null}
          </div>
        );
      })}
    </>
  );
}
