import { getTranslations } from "next-intl/server";
import { listClients } from "@/features/clients/service";
import { listEmployees } from "@/features/employees/service";
import { createRequestAction } from "@/features/requests/actions";
import { RequestForm } from "@/features/requests/RequestForm";
import { Link } from "@/i18n/navigation";
import { requireAdmin } from "@/lib/session";

export default async function NewRequestPage() {
  await requireAdmin();
  const [t, clients, employees] = await Promise.all([
    getTranslations("requests"),
    listClients(),
    listEmployees(),
  ]);

  return (
    <>
      <h1 className="text-4xl font-bold tracking-tight">{t("newTitle")}</h1>
      <div className="glass mt-6 max-w-3xl rounded-[1.75rem] p-6">
        {clients.length === 0 ? (
          <p className="text-sm text-slate-600">
            {t("form.noClients")}{" "}
            <Link href="/clients/new" className="font-semibold underline">
              {t("form.addClient")}
            </Link>
          </p>
        ) : (
          <RequestForm
            mode="create"
            action={createRequestAction}
            clients={clients.map((client) => ({ id: client.id, label: client.name }))}
            employees={employees
              .filter((person) => person.isActive)
              .map((person) => ({ id: person.id, label: `${person.name} · ${person.position}` }))}
            initialValues={{
              clientId: "",
              description: "",
              assigneeId: "",
              dueDate: "",
              status: "new",
            }}
          />
        )}
      </div>
    </>
  );
}
