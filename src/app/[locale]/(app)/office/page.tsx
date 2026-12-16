import { getTranslations } from "next-intl/server";
import { OfficePlanEditor } from "@/features/office/OfficePlanEditor";
import { OfficePlanReadOnly } from "@/features/office/OfficePlanReadOnly";
import { getOfficePlan } from "@/features/office/service";
import { requireUser } from "@/lib/session";

export default async function OfficePage() {
  const user = await requireUser();
  const isAdmin = user.role === "admin";
  const [t, plan] = await Promise.all([getTranslations("office"), getOfficePlan()]);

  return (
    <>
      <h1 className="text-4xl font-bold tracking-tight">{t("title")}</h1>
      <p className="mt-2 mb-6 text-sm text-slate-500">
        {isAdmin ? t("subtitle") : t("subtitleReadOnly")}
      </p>
      {isAdmin ? (
        <OfficePlanEditor initialPlan={plan} />
      ) : (
        <OfficePlanReadOnly plan={plan} currentUserId={user.id} />
      )}
    </>
  );
}
