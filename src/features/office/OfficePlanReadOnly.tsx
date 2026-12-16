import { getTranslations } from "next-intl/server";
import { PlanDesks, PlanZones } from "./PlanLayers";
import { PlanSurface } from "./PlanSurface";
import type { OfficePlanData } from "./types";
import { ZONE_KINDS, type ZoneKind } from "./zones";

interface OfficePlanReadOnlyProps {
  plan: OfficePlanData;
  /** Своё место подсвечивается синим */
  currentUserId: string;
}

/** План для сотрудника: смотреть можно, менять нельзя. */
export async function OfficePlanReadOnly({ plan, currentUserId }: OfficePlanReadOnlyProps) {
  const t = await getTranslations("office");
  const tKinds = await getTranslations("office.kinds");

  const kindLabels = Object.fromEntries(
    ZONE_KINDS.map((kind) => [kind, tKinds(kind)]),
  ) as Record<ZoneKind, string>;

  const mine = plan.desks.find((desk) => desk.employeeId === currentUserId);

  return (
    <div className="space-y-4">
      <p className="text-sm text-slate-600">
        {mine ? t("readOnly.mine", { code: mine.code, pc: mine.pcCode }) : t("readOnly.noDesk")}
      </p>
      <PlanSurface image={plan.image}>
        <PlanZones zones={plan.zones} kindLabels={kindLabels} />
        <PlanDesks desks={plan.desks} highlightUserId={currentUserId} />
      </PlanSurface>
    </div>
  );
}
