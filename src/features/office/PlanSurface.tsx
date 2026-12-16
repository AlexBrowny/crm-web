import type { HTMLAttributes, Ref } from "react";
import { DEFAULT_PLAN_SIZE } from "./zones";
import type { PlanImage } from "./types";

interface PlanSurfaceProps extends HTMLAttributes<HTMLDivElement> {
  image: PlanImage | null;
  surfaceRef?: Ref<HTMLDivElement>;
  /** Редактор: не даём браузеру прокручивать страницу пальцем по плану */
  interactive?: boolean;
}

/**
 * Поле плана. Его пропорции берутся из картинки, поэтому всё, что лежит
 * внутри в процентах, остаётся на своих местах при любом размере окна.
 * Размер шрифта подписей считается от ширины поля (единицы cqw).
 */
export function PlanSurface({
  image,
  surfaceRef,
  interactive = false,
  className = "",
  style,
  children,
  ...rest
}: PlanSurfaceProps) {
  const size = image ?? DEFAULT_PLAN_SIZE;

  return (
    <div
      ref={surfaceRef}
      className={`relative w-full overflow-hidden rounded-2xl bg-white shadow-inner ring-2 ring-white select-none ${className}`}
      style={{
        aspectRatio: `${size.width} / ${size.height}`,
        containerType: "inline-size",
        touchAction: interactive ? "none" : undefined,
        ...style,
      }}
      {...rest}
    >
      {image ? (
        // Обычный <img>: картинка лежит в базе и отдаётся защищённым маршрутом
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={`/api/office-plan/image?v=${image.version}`}
          alt=""
          draggable={false}
          className="pointer-events-none absolute inset-0 size-full object-fill"
        />
      ) : (
        <FloorBackdrop />
      )}
      {children}
    </div>
  );
}

/** Схематичный «пол» с сеткой: показывается, пока картинка не загружена. */
function FloorBackdrop() {
  return (
    <svg
      aria-hidden
      className="pointer-events-none absolute inset-0 size-full"
      viewBox={`0 0 ${DEFAULT_PLAN_SIZE.width} ${DEFAULT_PLAN_SIZE.height}`}
      preserveAspectRatio="none"
    >
      <defs>
        <pattern id="plan-grid" width="40" height="40" patternUnits="userSpaceOnUse">
          <path d="M 40 0 L 0 0 0 40" fill="none" stroke="#cbd5e1" strokeWidth="1" opacity="0.6" />
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill="#f8fafc" />
      <rect width="100%" height="100%" fill="url(#plan-grid)" />
      <rect x="6" y="6" width={DEFAULT_PLAN_SIZE.width - 12} height={DEFAULT_PLAN_SIZE.height - 12} rx="14" fill="none" stroke="#94a3b8" strokeWidth="6" />
    </svg>
  );
}
