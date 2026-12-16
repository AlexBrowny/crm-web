import { getTranslations } from "next-intl/server";
import { createClientAction } from "@/features/clients/actions";
import { ClientForm } from "@/features/clients/ClientForm";
import { requireAdmin } from "@/lib/session";

export default async function NewClientPage() {
  await requireAdmin();
  const t = await getTranslations("clients");

  return (
    <>
      <h1 className="text-4xl font-bold tracking-tight">{t("newTitle")}</h1>
      <div className="glass mt-6 max-w-3xl rounded-[1.75rem] p-6">
        <ClientForm
          mode="create"
          action={createClientAction}
          initialValues={{ name: "", phone: "", address: "", lat: "", lng: "" }}
        />
      </div>
    </>
  );
}
