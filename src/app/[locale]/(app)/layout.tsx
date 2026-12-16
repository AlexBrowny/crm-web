import type { ReactNode } from "react";
import { AppShell } from "@/components/AppShell";
import { CheckInGate } from "@/features/attendance/CheckInGate";
import { getTodayWorkday, getUserDesk } from "@/features/attendance/service";
import { requireUser } from "@/lib/session";

/**
 * Общий каркас всех внутренних страниц. Он не пересоздаётся при переходах,
 * поэтому чёрная вкладка может плавно «переезжать» с места на место.
 *
 * Сотрудник, который сегодня ещё не нажал «Я пришёл», видит только экран отметки:
 * остальные разделы откроются после неё. Админ отмечаться не обязан.
 */
export default async function AppLayout({ children }: { children: ReactNode }) {
  const user = await requireUser();

  if (user.role === "employee" && !(await getTodayWorkday(user.id))) {
    const desk = await getUserDesk(user.id);
    return (
      <AppShell user={user}>
        <CheckInGate name={user.name} desk={desk} />
      </AppShell>
    );
  }

  return <AppShell user={user}>{children}</AppShell>;
}
