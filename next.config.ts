import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

const withNextIntl = createNextIntlPlugin("./src/i18n/request.ts");

const nextConfig: NextConfig = {
  // PGlite запускает WebAssembly и читает файлы базы, его нельзя собирать в бандл
  serverExternalPackages: ["@electric-sql/pglite"],
  // Загрузка картинки плана идёт через серверное действие: по умолчанию лимит тела 1 МБ,
  // а нам нужно до 5 МБ (см. MAX_IMAGE_BYTES в src/features/office/image.ts)
  experimental: {
    serverActions: { bodySizeLimit: "6mb" },
  },
  // Tailwind CSS v4 подключается как загрузчик Turbopack
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default withNextIntl(nextConfig);
