import { ArrowRight } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { AvatarStrip } from "@/components/AvatarStrip";
import { CountUp } from "@/components/motion/CountUp";
import { Stagger, StaggerItem } from "@/components/motion/Stagger";
import { AdminAttendanceCard } from "@/features/attendance/AdminAttendanceCard";
import { getTodaySummary, getTodayWorkday } from "@/features/attendance/service";
import { TodayCard } from "@/features/attendance/TodayCard";
import { getEmployee, listEmployees } from "@/features/employees/service";
import { Link } from "@/i18n/navigation";
import { requireUser } from "@/lib/session";

const STRIP_LIMIT = 8;

export default async function HomePage() {
  const user = await requireUser();
  const [t, tRoles, tEmployees, employee, everyone, workday, summary] = await Promise.all([
    getTranslations("home"),
    getTranslations("roles"),
    getTranslations("employees"),
    getEmployee(user.id),
    listEmployees(),
    getTodayWorkday(user.id),
    // Сводку «кто не отметился» видит только админ
    user.role === "admin" ? getTodaySummary() : Promise.resolve(null),
  ]);

  const colleagues = everyone.filter((person) => person.isActive);

  const facts = [
    { label: t("position"), value: user.position || "—" },
    { label: t("desk"), value: employee?.deskCode ?? t("noDesk") },
    { label: t("role"), value: tRoles(user.role) },
  ];

  return (
    <Stagger>
      <StaggerItem>
        <h1 className="text-4xl font-bold tracking-tight">
          {t("greeting", { name: user.name })}
        </h1>
      </StaggerItem>

      <div className={summary ? "mt-8 grid gap-6 xl:grid-cols-[1fr_2fr]" : "mt-8"}>
        <StaggerItem>
          <TodayCard workday={workday} />
        </StaggerItem>
        {summary ? (
          <StaggerItem>
            <AdminAttendanceCard summary={summary} />
          </StaggerItem>
        ) : null}
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-[2fr_1fr]">
        <StaggerItem>
          <section className="glass lift h-full rounded-[1.75rem] p-6">
            <dl className="grid gap-4 sm:grid-cols-3">
              {facts.map(({ label, value }) => (
                <div
                  key={label}
                  className="rounded-2xl bg-white/70 p-4 transition-colors hover:bg-white"
                >
                  <dt className="text-xs font-medium tracking-wide text-slate-500 uppercase">
                    {label}
                  </dt>
                  <dd className="mt-1 text-lg font-semibold">{value}</dd>
                </div>
              ))}
            </dl>
            <p className="mt-6 text-sm text-slate-600">
              {user.role === "admin" ? t("adminHint") : t("employeeHint")}
            </p>
            {user.role === "admin" ? (
              <Link
                href="/employees"
                className="group mt-5 inline-flex items-center gap-2 rounded-full bg-slate-950 px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-slate-950/20 transition-transform hover:-translate-y-0.5"
              >
                {t("goEmployees")}
                <ArrowRight
                  className="size-4 transition-transform group-hover:translate-x-1"
                  aria-hidden
                />
              </Link>
            ) : null}
          </section>
        </StaggerItem>

        <StaggerItem>
          <section className="glass lift h-full rounded-[1.75rem] p-6">
            <h2 className="text-lg font-semibold">{tEmployees("title")}</h2>
            <div className="mt-4">
              <AvatarStrip
                names={colleagues.slice(0, STRIP_LIMIT).map((person) => person.name)}
              />
            </div>
            <p className="mt-3 text-sm text-slate-500">
              <span className="text-2xl font-bold text-slate-950">
                <CountUp value={colleagues.length} />
              </span>{" "}
              · {tEmployees("subtitle")}
            </p>
          </section>
        </StaggerItem>
      </div>
    </Stagger>
  );
}
