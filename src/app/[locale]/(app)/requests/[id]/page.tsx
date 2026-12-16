import { CalendarClock, MapPin, Phone, User } from "lucide-react";
import { notFound } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import { LocationMap } from "@/components/map/LocationMap";
import { getClient, listClients } from "@/features/clients/service";
import { listEmployees } from "@/features/employees/service";
import { advanceRequestAction, updateRequestAction } from "@/features/requests/actions";
import { RequestForm } from "@/features/requests/RequestForm";
import { getRequest } from "@/features/requests/service";
import { StatusBadge } from "@/features/requests/StatusBadge";
import { nextStatusForEmployee } from "@/features/requests/workflow";
import { redirect } from "@/i18n/navigation";
import { formatDate, toDateInputValue } from "@/lib/dates";
import { requireUser } from "@/lib/session";

interface RequestPageProps {
  params: Promise<{ id: string }>;
}

export default async function RequestPage({ params }: RequestPageProps) {
  const user = await requireUser();
  const { id } = await params;
  const [t, locale, request] = await Promise.all([
    getTranslations("requests"),
    getLocale(),
    getRequest(id),
  ]);
  if (!request) notFound();

  if (user.role === "admin") {
    const [clients, employees] = await Promise.all([listClients(), listEmployees()]);
    return (
      <>
        <h1 className="text-4xl font-bold tracking-tight">{t("editTitle")}</h1>
        <div className="glass mt-6 max-w-3xl rounded-[1.75rem] p-6">
          <RequestForm
            mode="edit"
            action={updateRequestAction.bind(null, request.id)}
            clients={clients.map((client) => ({ id: client.id, label: client.name }))}
            employees={employees
              .filter((person) => person.isActive || person.id === request.assigneeId)
              .map((person) => ({ id: person.id, label: `${person.name} · ${person.position}` }))}
            initialValues={{
              clientId: request.clientId,
              description: request.description,
              assigneeId: request.assigneeId ?? "",
              dueDate: toDateInputValue(request.dueAt),
              status: request.status,
            }}
          />
        </div>
        <div className="glass mt-6 max-w-3xl rounded-[1.75rem] p-6">
          <p className="mb-3 flex items-center gap-2 text-sm font-semibold">
            <MapPin className="size-4" aria-hidden />
            {request.clientName} · {request.clientAddress}
          </p>
          <LocationMap initial={{ lat: request.clientLat, lng: request.clientLng }} className="h-60" />
        </div>
      </>
    );
  }

  // Сотрудник видит только свои заявки
  if (request.assigneeId !== user.id) {
    redirect({ href: "/requests", locale });
  }

  const client = await getClient(request.clientId);
  const next = nextStatusForEmployee(request.status);

  return (
    <>
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-4xl font-bold tracking-tight">{request.clientName}</h1>
        <StatusBadge status={request.status} label={t(`status.${request.status}`)} />
      </div>

      <div className="glass mt-6 max-w-3xl space-y-4 rounded-[1.75rem] p-6">
        <p className="text-slate-800">{request.description}</p>
        <ul className="space-y-2 text-sm text-slate-600">
          {client ? (
            <li className="flex items-center gap-2">
              <Phone className="size-4 text-slate-400" aria-hidden />
              {client.phone}
            </li>
          ) : null}
          <li className="flex items-center gap-2">
            <MapPin className="size-4 text-slate-400" aria-hidden />
            {request.clientAddress}
          </li>
          <li className="flex items-center gap-2">
            <User className="size-4 text-slate-400" aria-hidden />
            {request.assigneeName}
          </li>
          <li className="flex items-center gap-2">
            <CalendarClock className="size-4 text-slate-400" aria-hidden />
            {request.dueAt ? formatDate(request.dueAt, locale) : t("noDue")}
          </li>
        </ul>

        {next ? (
          <form action={advanceRequestAction.bind(null, request.id)}>
            <button
              type="submit"
              className="rounded-full bg-slate-950 px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-slate-950/20 transition-transform hover:-translate-y-0.5"
            >
              {t(`actions.${next}`)}
            </button>
          </form>
        ) : null}

        <LocationMap initial={{ lat: request.clientLat, lng: request.clientLng }} className="h-60" />
      </div>
    </>
  );
}
