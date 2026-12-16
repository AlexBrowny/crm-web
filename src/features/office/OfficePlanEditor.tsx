"use client";

import {
  Armchair,
  Dices,
  ImageOff,
  ImagePlus,
  Loader2,
  MousePointer2,
  RectangleHorizontal,
  X,
} from "lucide-react";
import { motion } from "motion/react";
import { useTranslations } from "next-intl";
import { useMemo, useRef, useState, type PointerEvent } from "react";
import {
  assignDeskAction,
  createDeskAction,
  createZoneAction,
  deleteDeskAction,
  deleteZoneAction,
  generateLayoutAction,
  removePlanImageAction,
  updateDeskAction,
  updateZoneAction,
  uploadPlanImageAction,
} from "./actions";
import { nextDeskCodes } from "./codes";
import { DeskPanel } from "./DeskPanel";
import { PlanDesks, PlanZones } from "./PlanLayers";
import { PlanSurface } from "./PlanSurface";
import type { OfficeActionResult, OfficePlanData, PlanDesk, PlanZone } from "./types";
import { ZONE_COLORS, ZONE_KINDS, MIN_ZONE_SIDE, type ZoneKind } from "./zones";
import { ZonePanel } from "./ZonePanel";

type Mode = "select" | "desk" | "zone";
type Selection = { type: "desk" | "zone"; id: string } | null;

interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

/**
 * Что сейчас тащит пользователь. `latest` — последнее положение, чтобы при
 * отпускании сохранить именно его, а не устаревшее значение из state.
 */
type Drag =
  | { kind: "desk"; id: string; offsetX: number; offsetY: number; latest: Point | null; snapshot: OfficePlanData }
  | { kind: "zone-move"; id: string; startX: number; startY: number; orig: Rect; latest: Rect | null; snapshot: OfficePlanData }
  | { kind: "zone-resize"; id: string; orig: Rect; latest: Rect | null; snapshot: OfficePlanData }
  | { kind: "draw"; startX: number; startY: number };

interface Point {
  x: number;
  y: number;
}

const clamp = (value: number, min = 0, max = 1): number => Math.min(max, Math.max(min, value));

function rectBetween(ax: number, ay: number, bx: number, by: number): Rect {
  return { x: Math.min(ax, bx), y: Math.min(ay, by), w: Math.abs(ax - bx), h: Math.abs(ay - by) };
}

const TOOLS = [
  { mode: "select", Icon: MousePointer2 },
  { mode: "desk", Icon: Armchair },
  { mode: "zone", Icon: RectangleHorizontal },
] as const;

interface OfficePlanEditorProps {
  initialPlan: OfficePlanData;
}

export function OfficePlanEditor({ initialPlan }: OfficePlanEditorProps) {
  const t = useTranslations("office");
  const tKinds = useTranslations("office.kinds");

  const [plan, setPlan] = useState(initialPlan);
  const [mode, setMode] = useState<Mode>("select");
  const [selection, setSelection] = useState<Selection>(null);
  const [draft, setDraft] = useState<Rect | null>(null);
  const [pending, setPending] = useState<Rect | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmRandom, setConfirmRandom] = useState(false);

  const surfaceRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<Drag | null>(null);
  const kindLabels = useMemo(
    () => Object.fromEntries(ZONE_KINDS.map((kind) => [kind, tKinds(kind)])) as Record<ZoneKind, string>,
    [tKinds],
  );
  const deskCodeById = useMemo(
    () => new Map(plan.desks.map((desk) => [desk.id, desk.code])),
    [plan.desks],
  );

  const selectedDesk = selection?.type === "desk" ? plan.desks.find((d) => d.id === selection.id) : undefined;
  const selectedZone = selection?.type === "zone" ? plan.zones.find((z) => z.id === selection.id) : undefined;

  /* ---------- Обращения к серверу ---------- */

  /** Выполняет действие; при успехе заменяет план свежим с сервера. */
  async function apply(run: () => Promise<OfficeActionResult>): Promise<OfficeActionResult> {
    setBusy(true);
    try {
      const result = await run();
      if (result.ok) {
        setPlan(result.plan);
        setError(null);
      } else {
        setError(result.error);
      }
      return result;
    } catch (caught: unknown) {
      process.stderr.write(`Ошибка плана: ${String(caught)}\n`);
      setError("unknown");
      return { ok: false, error: "unknown" };
    } finally {
      setBusy(false);
    }
  }

  /** Сохраняет перетащенное; если сервер отказал, возвращает план как был. */
  async function persistMove(run: () => Promise<OfficeActionResult>, snapshot: OfficePlanData) {
    const result = await apply(run);
    if (!result.ok) setPlan(snapshot);
  }

  /* ---------- Мышь и палец на плане ---------- */

  function toFraction(event: PointerEvent<HTMLDivElement>): { x: number; y: number } {
    const box = surfaceRef.current?.getBoundingClientRect();
    if (!box || box.width === 0 || box.height === 0) return { x: 0, y: 0 };
    return {
      x: clamp((event.clientX - box.left) / box.width),
      y: clamp((event.clientY - box.top) / box.height),
    };
  }

  async function placeDesk(x: number, y: number) {
    const codes = nextDeskCodes(plan.desks);
    const result = await apply(() => createDeskAction({ ...codes, x, y }));
    if (result.ok) {
      const created = result.plan.desks.find((desk) => desk.code === codes.code);
      if (created) setSelection({ type: "desk", id: created.id });
    }
  }

  function handlePointerDown(event: PointerEvent<HTMLDivElement>) {
    if (event.button !== 0 || busy) return;
    const point = toFraction(event);
    const target = event.target as HTMLElement;

    if (mode === "desk") {
      void placeDesk(point.x, point.y);
      return;
    }

    if (mode === "zone") {
      event.currentTarget.setPointerCapture(event.pointerId);
      dragRef.current = { kind: "draw", startX: point.x, startY: point.y };
      setPending(null);
      setDraft({ x: point.x, y: point.y, w: 0, h: 0 });
      return;
    }

    const snapshot = plan;
    const deskId = target.closest<HTMLElement>("[data-desk-id]")?.dataset.deskId;
    const resizeId = target.closest<HTMLElement>("[data-resize-id]")?.dataset.resizeId;
    const zoneId = target.closest<HTMLElement>("[data-zone-id]")?.dataset.zoneId;

    const desk = deskId ? snapshot.desks.find((item) => item.id === deskId) : undefined;
    const resizeZone = resizeId ? snapshot.zones.find((item) => item.id === resizeId) : undefined;
    const zone = zoneId ? snapshot.zones.find((item) => item.id === zoneId) : undefined;

    if (desk) {
      event.currentTarget.setPointerCapture(event.pointerId);
      dragRef.current = { kind: "desk", id: desk.id, offsetX: desk.x - point.x, offsetY: desk.y - point.y, latest: null, snapshot };
      setSelection({ type: "desk", id: desk.id });
    } else if (resizeZone) {
      event.currentTarget.setPointerCapture(event.pointerId);
      const { x, y, w, h } = resizeZone;
      dragRef.current = { kind: "zone-resize", id: resizeZone.id, orig: { x, y, w, h }, latest: null, snapshot };
    } else if (zone) {
      event.currentTarget.setPointerCapture(event.pointerId);
      const { x, y, w, h } = zone;
      dragRef.current = { kind: "zone-move", id: zone.id, startX: point.x, startY: point.y, orig: { x, y, w, h }, latest: null, snapshot };
      setSelection({ type: "zone", id: zone.id });
    } else {
      setSelection(null);
    }
  }

  function handlePointerMove(event: PointerEvent<HTMLDivElement>) {
    const drag = dragRef.current;
    if (!drag) return;
    const point = toFraction(event);

    if (drag.kind === "draw") {
      setDraft(rectBetween(drag.startX, drag.startY, point.x, point.y));
      return;
    }

    if (drag.kind === "desk") {
      const x = clamp(point.x + drag.offsetX);
      const y = clamp(point.y + drag.offsetY);
      dragRef.current = { ...drag, latest: { x, y } };
      setPlan((prev) => ({ ...prev, desks: prev.desks.map((d) => (d.id === drag.id ? { ...d, x, y } : d)) }));
    } else if (drag.kind === "zone-move") {
      const x = clamp(drag.orig.x + point.x - drag.startX, 0, 1 - drag.orig.w);
      const y = clamp(drag.orig.y + point.y - drag.startY, 0, 1 - drag.orig.h);
      dragRef.current = { ...drag, latest: { ...drag.orig, x, y } };
      setPlan((prev) => ({ ...prev, zones: prev.zones.map((z) => (z.id === drag.id ? { ...z, x, y } : z)) }));
    } else {
      const w = clamp(point.x - drag.orig.x, MIN_ZONE_SIDE, 1 - drag.orig.x);
      const h = clamp(point.y - drag.orig.y, MIN_ZONE_SIDE, 1 - drag.orig.y);
      dragRef.current = { ...drag, latest: { ...drag.orig, w, h } };
      setPlan((prev) => ({ ...prev, zones: prev.zones.map((z) => (z.id === drag.id ? { ...z, w, h } : z)) }));
    }
  }

  function handlePointerUp(event: PointerEvent<HTMLDivElement>) {
    const drag = dragRef.current;
    dragRef.current = null;
    if (!drag) return;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }

    if (drag.kind === "draw") {
      const rect = draft;
      setDraft(null);
      if (rect && rect.w >= MIN_ZONE_SIDE && rect.h >= MIN_ZONE_SIDE) setPending(rect);
      return;
    }
    // Не двигали (просто клик): сохранять нечего
    if (drag.latest === null) return;

    if (drag.kind === "desk") {
      const desk = drag.snapshot.desks.find((item) => item.id === drag.id);
      const position = drag.latest as Point;
      if (!desk) return;
      void persistMove(
        () => updateDeskAction(desk.id, { code: desk.code, pcCode: desk.pcCode, x: position.x, y: position.y }),
        drag.snapshot,
      );
    } else {
      const zone = drag.snapshot.zones.find((item) => item.id === drag.id);
      const rect = drag.latest as Rect;
      if (!zone) return;
      void persistMove(
        () => updateZoneAction(zone.id, { kind: zone.kind, name: zone.name, ...rect }),
        drag.snapshot,
      );
    }
  }

  /* ---------- Кнопки ---------- */

  function chooseMode(next: Mode) {
    setMode(next);
    setPending(null);
    setDraft(null);
    setConfirmRandom(false);
  }

  async function createZoneOfKind(kind: ZoneKind) {
    if (!pending) return;
    const rect = pending;
    setPending(null);
    const result = await apply(() => createZoneAction({ kind, name: "", ...rect }));
    if (result.ok) {
      const created = result.plan.zones.at(-1);
      if (created) setSelection({ type: "zone", id: created.id });
      setMode("select");
    }
  }

  async function upload(file: File | undefined) {
    if (!file) return;
    const form = new FormData();
    form.set("image", file);
    await apply(() => uploadPlanImageAction(form));
  }

  async function generate() {
    setConfirmRandom(false);
    setSelection(null);
    await apply(() => generateLayoutAction());
  }

  function saveDeskCodes(desk: PlanDesk, codes: { code: string; pcCode: string }) {
    void apply(() => updateDeskAction(desk.id, { ...codes, x: desk.x, y: desk.y }));
  }

  async function removeDesk(desk: PlanDesk) {
    const result = await apply(() => deleteDeskAction(desk.id));
    if (result.ok) setSelection(null);
  }

  function saveZone(zone: PlanZone, changes: { kind: ZoneKind; name: string }) {
    void apply(() =>
      updateZoneAction(zone.id, { ...changes, x: zone.x, y: zone.y, w: zone.w, h: zone.h }),
    );
  }

  async function removeZone(zone: PlanZone) {
    const result = await apply(() => deleteZoneAction(zone.id));
    if (result.ok) setSelection(null);
  }

  /* ---------- Вид ---------- */

  const sideCard = "glass rounded-[1.75rem] p-5";

  return (
    <div className="grid gap-6 xl:grid-cols-[1fr_20rem]">
      <div className="min-w-0 space-y-4">
        <div className="flex flex-wrap items-center gap-3">
          <div role="toolbar" aria-label={t("tools.label")} className="flex gap-1 rounded-full bg-white/60 p-1 ring-1 ring-white">
            {TOOLS.map(({ mode: toolMode, Icon }) => {
              const isActive = mode === toolMode;
              return (
                <button
                  key={toolMode}
                  type="button"
                  aria-pressed={isActive}
                  onClick={() => chooseMode(toolMode)}
                  className={`relative inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-medium transition-colors ${
                    isActive ? "text-white" : "text-slate-600 hover:text-slate-950"
                  }`}
                >
                  {isActive ? (
                    <motion.span
                      layoutId="office-tool"
                      transition={{ type: "spring", stiffness: 420, damping: 34 }}
                      className="absolute inset-0 rounded-full bg-slate-950 shadow-lg shadow-slate-950/20"
                    />
                  ) : null}
                  <Icon className="relative z-10 size-4" aria-hidden />
                  <span className="relative z-10">{t(`tools.${toolMode}`)}</span>
                </button>
              );
            })}
          </div>

          <label className="icon-btn !w-auto cursor-pointer gap-2 px-4 text-sm font-medium hover:-translate-y-0.5">
            <ImagePlus className="size-4" aria-hidden />
            {plan.image ? t("image.replace") : t("image.upload")}
            <input
              type="file"
              accept="image/png,image/jpeg,image/webp"
              className="sr-only"
              disabled={busy}
              onChange={(event) => {
                void upload(event.target.files?.[0]);
                event.target.value = "";
              }}
            />
          </label>

          {plan.image ? (
            <button
              type="button"
              disabled={busy}
              onClick={() => void apply(() => removePlanImageAction())}
              className="icon-btn !w-auto gap-2 px-4 text-sm font-medium hover:-translate-y-0.5 disabled:opacity-50"
            >
              <ImageOff className="size-4" aria-hidden />
              {t("image.remove")}
            </button>
          ) : null}

          {confirmRandom ? (
            <span className="inline-flex items-center gap-2 rounded-full bg-amber-50 px-4 py-2 text-sm ring-1 ring-amber-200">
              {t("random.confirm")}
              <button type="button" onClick={() => void generate()} className="font-semibold text-amber-700 underline">
                {t("random.yes")}
              </button>
              <button type="button" onClick={() => setConfirmRandom(false)} className="text-slate-500 underline">
                {t("random.no")}
              </button>
            </span>
          ) : (
            <button
              type="button"
              disabled={busy}
              onClick={() => setConfirmRandom(true)}
              className="icon-btn !w-auto gap-2 px-4 text-sm font-medium hover:-translate-y-0.5 disabled:opacity-50"
            >
              <Dices className="size-4" aria-hidden />
              {t("random.button")}
            </button>
          )}

          {busy ? <Loader2 className="size-5 animate-spin text-slate-500" aria-label={t("busy")} /> : null}
        </div>

        {error ? (
          <p role="alert" className="rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-700 ring-1 ring-rose-200">
            {t(`errors.${error}`)}
          </p>
        ) : null}

        <PlanSurface
          image={plan.image}
          surfaceRef={surfaceRef}
          interactive
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          className={mode === "select" ? "cursor-default" : "cursor-crosshair"}
        >
          <PlanZones
            zones={plan.zones}
            kindLabels={kindLabels}
            selectedId={selection?.type === "zone" ? selection.id : null}
            showResizeHandle={mode === "select"}
          />
          <PlanDesks desks={plan.desks} selectedId={selection?.type === "desk" ? selection.id : null} />
          {draft ? (
            <div
              className="pointer-events-none absolute z-30 rounded-lg border-2 border-dashed border-slate-950 bg-slate-950/10"
              style={{ left: `${draft.x * 100}%`, top: `${draft.y * 100}%`, width: `${draft.w * 100}%`, height: `${draft.h * 100}%` }}
            />
          ) : null}
          {pending ? (
            <div
              className="pointer-events-none absolute z-30 rounded-lg border-2 border-solid border-slate-950 bg-slate-950/10"
              style={{ left: `${pending.x * 100}%`, top: `${pending.y * 100}%`, width: `${pending.w * 100}%`, height: `${pending.h * 100}%` }}
            />
          ) : null}
        </PlanSurface>

        <p className="text-xs text-slate-500">{t(`hints.${mode}`)}</p>
      </div>

      <aside className="space-y-4">
        {pending ? (
          <div className={sideCard}>
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold">{t("zone.pickKind")}</h3>
              <button type="button" onClick={() => setPending(null)} aria-label={t("zone.cancel")} className="icon-btn size-8">
                <X className="size-4" aria-hidden />
              </button>
            </div>
            <div className="mt-3 grid grid-cols-2 gap-2">
              {ZONE_KINDS.map((kind) => (
                <button
                  key={kind}
                  type="button"
                  disabled={busy}
                  onClick={() => void createZoneOfKind(kind)}
                  className="flex items-center gap-2 rounded-2xl bg-white/80 px-3 py-2 text-left text-sm font-medium shadow-sm ring-1 ring-white transition hover:-translate-y-0.5 hover:bg-white"
                >
                  <span className="size-3 shrink-0 rounded-sm" style={{ background: ZONE_COLORS[kind] }} aria-hidden />
                  {tKinds(kind)}
                </button>
              ))}
            </div>
          </div>
        ) : selectedDesk ? (
          <div className={sideCard}>
            <DeskPanel
              key={selectedDesk.id}
              desk={selectedDesk}
              employees={plan.employees}
              deskCodeById={deskCodeById}
              busy={busy}
              onSaveCodes={(codes) => saveDeskCodes(selectedDesk, codes)}
              onAssign={(userId) => void apply(() => assignDeskAction({ deskId: selectedDesk.id, userId }))}
              onDelete={() => void removeDesk(selectedDesk)}
            />
          </div>
        ) : selectedZone ? (
          <div className={sideCard}>
            <ZonePanel
              key={selectedZone.id}
              zone={selectedZone}
              busy={busy}
              onSave={(changes) => saveZone(selectedZone, changes)}
              onDelete={() => void removeZone(selectedZone)}
            />
          </div>
        ) : null}

        <div className={sideCard}>
          <h3 className="text-lg font-semibold">{t("list.title", { count: plan.desks.length })}</h3>
          {plan.desks.length === 0 ? (
            <p className="mt-2 text-sm text-slate-500">{t("list.empty")}</p>
          ) : (
            <ul className="mt-3 max-h-80 space-y-1 overflow-y-auto" data-lenis-prevent>
              {plan.desks.map((desk) => (
                <li key={desk.id}>
                  <button
                    type="button"
                    onClick={() => {
                      setMode("select");
                      setPending(null);
                      setSelection({ type: "desk", id: desk.id });
                    }}
                    className={`flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-left text-sm transition-colors hover:bg-white/80 ${
                      selection?.type === "desk" && selection.id === desk.id ? "bg-white shadow-sm" : ""
                    }`}
                  >
                    <span className="font-semibold">
                      {desk.code} <span className="font-normal text-slate-500">· {desk.pcCode}</span>
                    </span>
                    <span className="truncate text-slate-600">{desk.employeeName ?? t("list.free")}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </aside>
    </div>
  );
}
