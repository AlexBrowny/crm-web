import { getTranslations } from "next-intl/server";
import { createEmployeeAction } from "@/features/employees/actions";
import { EmployeeForm } from "@/features/employees/EmployeeForm";
import { listDesks } from "@/features/employees/service";
import { requireAdmin } from "@/lib/session";

export default async function NewEmployeePage() {
  await requireAdmin();
  const [t, desks] = await Promise.all([
    getTranslations("employees"),
    listDesks(),
  ]);

  return (
    <>
      <h1 className="text-4xl font-bold tracking-tight">{t("newTitle")}</h1>
      <div className="glass mt-6 max-w-3xl rounded-[1.75rem] p-6">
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
    </>
  );
}
