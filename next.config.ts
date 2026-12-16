import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

const withNextIntl = createNextIntlPlugin("./src/i18n/request.ts");

const nextConfig: NextConfig = {
  // PGlite запускает WebAssembly и читает файлы базы, его нельзя собирать в бандл
  serverExternalPackages: ["@electric-sql/pglite"],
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
