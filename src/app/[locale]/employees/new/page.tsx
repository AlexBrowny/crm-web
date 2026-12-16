import { getTranslations } from "next-intl/server";
import { AppShell } from "@/components/AppShell";
import { createEmployeeAction } from "@/features/employees/actions";
import { EmployeeForm } from "@/features/employees/EmployeeForm";
import { listDesks } from "@/features/employees/service";
import { requireAdmin } from "@/lib/session";

export default async function NewEmployeePage() {
  const admin = await requireAdmin();
  const [t, desks] = await Promise.all([
    getTranslations("employees"),
    listDesks(),
  ]);

  return (
    <AppShell user={admin}>
      <h1 className="text-2xl font-bold tracking-tight">{t("newTitle")}</h1>
      <div className="mt-6 max-w-3xl rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-200">
        <EmployeeForm
          mode="create"
          action={createEmployeeAction}
          desks={desks}
          initialValues={{
            name: "",
            position: "",
            department: "",
            username: "",
            deskId: "",
            role: "employee",
            isActive: true,
          }}
        />
      </div>
    </AppShell>
  );
}
