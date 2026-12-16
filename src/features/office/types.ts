import type { ZoneKind } from "./zones";

/** Всё ниже можно безопасно передавать из сервера в браузер (простые данные). */

export interface PlanDesk {
  id: string;
  code: string;
  pcCode: string;
  /** Центр места, доля ширины картинки (0..1) */
  x: number;
  /** Центр места, доля высоты картинки (0..1) */
  y: number;
  employeeId: string | null;
  employeeName: string | null;
}

export interface PlanZone {
  id: string;
  kind: ZoneKind;
  name: string;
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface PlanImage {
  /** Меняется при замене картинки: нужен, чтобы браузер не показывал старую */
  version: number;
  width: number;
  height: number;
}

export interface PlanEmployee {
  id: string;
  name: string;
  position: string;
  deskId: string | null;
}

export interface OfficePlanData {
  desks: PlanDesk[];
  zones: PlanZone[];
  image: PlanImage | null;
  employees: PlanEmployee[];
}

export type OfficeError =
  | "validation"
  | "codeTaken"
  | "pcTaken"
  | "notFound"
  | "employeeInvalid"
  | "imageInvalid"
  | "imageTooLarge"
  | "unknown";

export type OfficeActionResult =
  | { ok: true; plan: OfficePlanData }
  | { ok: false; error: OfficeError };
