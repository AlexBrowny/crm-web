import { MapPin, Phone } from "lucide-react";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { LocationMap } from "@/components/map/LocationMap";
import { updateClientAction } from "@/features/clients/actions";
import { ClientForm } from "@/features/clients/ClientForm";
import { getClient } from "@/features/clients/service";
import { requireUser } from "@/lib/session";

interface ClientPageProps {
  params: Promise<{ id: string }>;
}

export default async function ClientPage({ params }: ClientPageProps) {
  const user = await requireUser();
  const { id } = await params;
  const [t, client] = await Promise.all([getTranslations("clients"), getClient(id)]);
  if (!client) notFound();

  // Админ редактирует, сотрудник только смотрит
  if (user.role === "admin") {
    return (
      <>
        <h1 className="text-4xl font-bold tracking-tight">{t("editTitle")}</h1>
        <div className="glass mt-6 max-w-3xl rounded-[1.75rem] p-6">
          <ClientForm
            mode="edit"
            action={updateClientAction.bind(null, client.id)}
            initialValues={{
              name: client.name,
              phone: client.phone,
              address: client.address,
              lat: String(client.lat),
              lng: String(client.lng),
            }}
          />
        </div>
      </>
    );
  }

  return (
    <>
      <h1 className="text-4xl font-bold tracking-tight">{client.name}</h1>
      <div className="glass mt-6 max-w-3xl space-y-4 rounded-[1.75rem] p-6">
        <p className="flex items-center gap-2 text-sm">
          <Phone className="size-4 text-slate-400" aria-hidden />
          {client.phone}
        </p>
        <p className="flex items-center gap-2 text-sm">
          <MapPin className="size-4 text-slate-400" aria-hidden />
          {client.address}
        </p>
        <LocationMap initial={{ lat: client.lat, lng: client.lng }} />
      </div>
    </>
  );
}
