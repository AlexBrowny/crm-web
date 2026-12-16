import { MapPin, Pencil, Phone, Plus } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { StaggerBody, StaggerRow } from "@/components/motion/Stagger";
import { listClients } from "@/features/clients/service";
import { Link } from "@/i18n/navigation";
import { requireUser } from "@/lib/session";

export default async function ClientsPage() {
  const user = await requireUser();
  const isAdmin = user.role === "admin";
  const [t, clients] = await Promise.all([getTranslations("clients"), listClients()]);

  const cell = "px-5 py-3.5 text-sm";
  const head =
    "px-5 py-3.5 text-left text-xs font-semibold tracking-wide text-slate-500 uppercase";

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-4xl font-bold tracking-tight">{t("title")}</h1>
          <p className="mt-2 text-sm text-slate-500">{t("subtitle")}</p>
        </div>
        {isAdmin ? (
          <Link
            href="/clients/new"
            className="inline-flex items-center gap-2 rounded-full bg-slate-950 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-slate-950/20 transition-transform hover:-translate-y-0.5"
          >
            <Plus className="size-4" aria-hidden />
            {t("add")}
          </Link>
        ) : null}
      </div>

      <div className="glass mt-6 overflow-x-auto rounded-[1.75rem]">
        <table className="min-w-full">
          <thead>
            <tr className="border-b border-white/70">
              <th className={head}>{t("columns.name")}</th>
              <th className={head}>{t("columns.phone")}</th>
              <th className={head}>{t("columns.address")}</th>
              <th className={head}>{t("columns.requests")}</th>
              <th className={head} />
            </tr>
          </thead>
          <StaggerBody>
            {clients.length === 0 ? (
              <tr>
                <td colSpan={5} className={`${cell} text-center text-slate-500`}>
                  {t("empty")}
                </td>
              </tr>
            ) : null}
            {clients.map((client) => (
              <StaggerRow
                key={client.id}
                className="border-b border-white/60 transition-colors last:border-0 hover:bg-white/60"
              >
                <td className={`${cell} font-semibold`}>{client.name}</td>
                <td className={cell}>
                  <a
                    href={`tel:${client.phone.replace(/[^\d+]/g, "")}`}
                    className="inline-flex items-center gap-1.5 hover:underline"
                  >
                    <Phone className="size-3.5 text-slate-400" aria-hidden />
                    {client.phone}
                  </a>
                </td>
                <td className={cell}>
                  <span className="inline-flex items-center gap-1.5">
                    <MapPin className="size-3.5 shrink-0 text-slate-400" aria-hidden />
                    {client.address}
                  </span>
                </td>
                <td className={cell}>{client.requestCount}</td>
                <td className={`${cell} text-right`}>
                  <Link
                    href={`/clients/${client.id}`}
                    title={isAdmin ? t("edit") : t("open")}
                    aria-label={`${isAdmin ? t("edit") : t("open")}: ${client.name}`}
                    className="icon-btn size-9 hover:-translate-y-0.5"
                  >
                    {isAdmin ? (
                      <Pencil className="size-4" aria-hidden />
                    ) : (
                      <MapPin className="size-4" aria-hidden />
                    )}
                  </Link>
                </td>
              </StaggerRow>
            ))}
          </StaggerBody>
        </table>
      </div>
    </>
  );
}
