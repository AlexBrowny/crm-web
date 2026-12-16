import { headers } from "next/headers";
import { getPlanImage } from "@/features/office/service";
import { auth } from "@/lib/auth";

/**
 * Картинка плана офиса. Отдаём только вошедшим пользователям: proxy на /api
 * не срабатывает, поэтому сессию проверяем здесь.
 */
export async function GET(): Promise<Response> {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session || !session.user.isActive) {
    return new Response("Unauthorized", { status: 401 });
  }

  const stored = await getPlanImage();
  if (!stored) return new Response("Not found", { status: 404 });

  return new Response(new Uint8Array(stored.bytes), {
    headers: {
      "Content-Type": stored.mimeType,
      // Браузер не должен «угадывать» тип и выполнять файл как что-то другое
      "X-Content-Type-Options": "nosniff",
      // Адрес содержит ?v=версия, поэтому можно кэшировать надолго, но только у пользователя
      "Cache-Control": "private, max-age=86400",
    },
  });
}
