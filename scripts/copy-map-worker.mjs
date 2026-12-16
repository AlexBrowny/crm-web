/**
 * Копирует файлы воркера MapLibre в public/maplibre/.
 * Бандлер Next.js ломает путь к воркеру, поэтому отдаём его как обычный статический файл.
 * Запускается автоматически перед `npm run dev` и `npm run build`.
 */
import { copyFileSync, existsSync, mkdirSync } from "node:fs";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "..");
const source = path.join(root, "node_modules", "maplibre-gl", "dist");
const target = path.join(root, "public", "maplibre");

const FILES = ["maplibre-gl-worker.mjs"];

if (!existsSync(source)) {
  process.stderr.write("maplibre-gl не установлен: выполните npm install\n");
  process.exit(1);
}

mkdirSync(target, { recursive: true });
for (const file of FILES) {
  copyFileSync(path.join(source, file), path.join(target, file));
}
