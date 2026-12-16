export const REQUEST_STATUSES = [
  "new",
  "assigned",
  "in_progress",
  "done",
] as const;

export type RequestStatus = (typeof REQUEST_STATUSES)[number];

export type StatusResolution =
  | { ok: true; status: RequestStatus }
  | { ok: false; error: "assigneeRequired" };

/**
 * Определяет итоговый статус заявки по желаемому статусу и исполнителю.
 *
 * - есть исполнитель, статус «новая» или не задан → «назначена»;
 * - нет исполнителя, статус «назначена» → «новая»;
 * - «в работе» и «выполнена» без исполнителя невозможны.
 */
export function resolveStatus(
  requested: RequestStatus | undefined,
  assigneeId: string | null,
): StatusResolution {
  if (assigneeId === null) {
    if (requested === "in_progress" || requested === "done") {
      return { ok: false, error: "assigneeRequired" };
    }
    return { ok: true, status: "new" };
  }

  if (requested === undefined || requested === "new") {
    return { ok: true, status: "assigned" };
  }
  return { ok: true, status: requested };
}

const EMPLOYEE_TRANSITIONS: Readonly<Record<RequestStatus, RequestStatus | null>> = {
  new: null,
  assigned: "in_progress",
  in_progress: "done",
  done: null,
};

/** Сотрудник двигает свою заявку только вперёд: назначена → в работе → выполнена. */
export function nextStatusForEmployee(current: RequestStatus): RequestStatus | null {
  return EMPLOYEE_TRANSITIONS[current];
}

export function isRequestStatus(value: unknown): value is RequestStatus {
  return (
    typeof value === "string" &&
    (REQUEST_STATUSES as readonly string[]).includes(value)
  );
}

/** Заявка просрочена: срок прошёл, а она не выполнена. */
export function isOverdue(
  dueAt: Date | null,
  status: RequestStatus,
  now: Date = new Date(),
): boolean {
  return dueAt !== null && status !== "done" && dueAt.getTime() < now.getTime();
}
