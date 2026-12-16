/**
 * Выполняется один раз при старте сервера: применяет миграции базы,
 * чтобы после `npm run dev` не нужно было запускать их вручную.
 */
export async function register(): Promise<void> {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  const { runMigrations } = await import("@/db");
  await runMigrations();
}
