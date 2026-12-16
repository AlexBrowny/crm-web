"use client";

import "maplibre-gl/dist/maplibre-gl.css";
import { useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";

/** Центр Ташкента: сюда смотрит карта, пока точка не выбрана. */
const TASHKENT = { lat: 41.3111, lng: 69.2797 } as const;

/** Бесплатные векторные тайлы на данных OpenStreetMap: без регистрации и ключей. */
const MAP_STYLE_URL = "https://tiles.openfreemap.org/styles/liberty";

interface Point {
  lat: number;
  lng: number;
}

interface LocationMapProps {
  /** Начальная точка (при редактировании или просмотре) */
  initial?: Point | null;
  /** Можно ставить и двигать точку; значения уходят в скрытые поля lat и lng */
  editable?: boolean;
  /** Подсвечивает рамку, если точка обязательна и не выбрана */
  invalid?: boolean;
  className?: string;
}

/**
 * Карта на MapLibre GL. В режиме редактирования клик по карте ставит точку,
 * точку можно перетаскивать; координаты отправляются вместе с формой.
 */
export function LocationMap({
  initial = null,
  editable = false,
  invalid = false,
  className = "h-72",
}: LocationMapProps) {
  const t = useTranslations("map");
  const containerRef = useRef<HTMLDivElement>(null);
  const [point, setPoint] = useState<Point | null>(initial);
  const [loadFailed, setLoadFailed] = useState(false);

  // Карту создаём один раз; дальнейшие изменения точки идут через ссылки
  const pointRef = useRef(point);
  const markerRef = useRef<import("maplibre-gl").Marker | null>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let disposed = false;
    let map: import("maplibre-gl").Map | null = null;

    async function start(target: HTMLDivElement) {
      try {
        const maplibre = await import("maplibre-gl");
        if (disposed) return;
        // Воркер отдаём статическим файлом (см. scripts/copy-map-worker.mjs)
        maplibre.setWorkerUrl("/maplibre/maplibre-gl-worker.mjs");

        const start = pointRef.current;
        map = new maplibre.Map({
          container: target,
          style: MAP_STYLE_URL,
          center: [(start ?? TASHKENT).lng, (start ?? TASHKENT).lat],
          zoom: start ? 15 : 11,
          attributionControl: { compact: true },
        });
        map.addControl(new maplibre.NavigationControl({ showCompass: false }), "top-right");

        const placeMarker = (next: Point) => {
          if (!map) return;
          if (markerRef.current) {
            markerRef.current.setLngLat([next.lng, next.lat]);
            return;
          }
          const marker = new maplibre.Marker({ color: "#0b0b0f", draggable: editable })
            .setLngLat([next.lng, next.lat])
            .addTo(map);
          if (editable) {
            marker.on("dragend", () => {
              const lngLat = marker.getLngLat();
              setPoint({ lat: lngLat.lat, lng: lngLat.lng });
            });
          }
          markerRef.current = marker;
        };

        if (start) placeMarker(start);

        if (editable) {
          map.getCanvas().style.cursor = "crosshair";
          map.on("click", (event) => {
            const next = { lat: event.lngLat.lat, lng: event.lngLat.lng };
            placeMarker(next);
            setPoint(next);
          });
        }
      } catch (error: unknown) {
        process.stderr.write(`Карта не загрузилась: ${String(error)}\n`);
        setLoadFailed(true);
      }
    }

    void start(container);

    return () => {
      disposed = true;
      markerRef.current = null;
      map?.remove();
    };
  }, [editable]);

  useEffect(() => {
    pointRef.current = point;
  }, [point]);

  return (
    <div>
      {/*
        Рамка вынесена в обёртку: MapLibre сам добавляет классы своему контейнеру,
        и React стёр бы их, если бы у контейнера менялся className.
        data-lenis-prevent: колесо мыши приближает карту, а не прокручивает страницу.
      */}
      <div
        className={`overflow-hidden rounded-2xl ring-2 ${
          invalid ? "ring-rose-400" : "ring-white"
        } ${className}`}
      >
        <div ref={containerRef} data-lenis-prevent className="size-full" />
      </div>
      {loadFailed ? (
        <p role="alert" className="mt-2 text-xs text-rose-600">
          {t("loadFailed")}
        </p>
      ) : null}
      {editable ? (
        <>
          <p className="mt-2 text-xs text-slate-500">
            {point
              ? t("picked", { lat: point.lat.toFixed(5), lng: point.lng.toFixed(5) })
              : t("hint")}
          </p>
          <input type="hidden" name="lat" value={point ? String(point.lat) : ""} />
          <input type="hidden" name="lng" value={point ? String(point.lng) : ""} />
        </>
      ) : null}
    </div>
  );
}
