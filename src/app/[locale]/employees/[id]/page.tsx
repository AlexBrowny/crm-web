import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { AppShell } from "@/components/AppShell";
import { updateEmployeeAction } from "@/features/employees/actions";
import { EmployeeForm } from "@/features/employees/EmployeeForm";
import { getEmployee, listDesks } from "@/features/employees/service";
import { requireAdmin } from "@/lib/session";

interface EditEmployeePageProps {
  params: Promise<{ id: string }>;
}

export default async function EditEmployeePage({
  params,
}: EditEmployeePageProps) {
  const admin = await requireAdmin();
  const { id } = await params;
  const [t, employee, desks] = await Promise.all([
    getTranslations("employees"),
    getEmployee(id),
    listDesks(),
  ]);
  if (!employee) notFound();

  return (
    <AppShell user={admin}>
      <h1 className="text-2xl font-bold tracking-tight">{t("editTitle")}</h1>
      <div className="mt-6 max-w-3xl rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-200">
        <EmployeeForm
          mode="edit"
          action={updateEmployeeAction.bind(null, employee.id)}
          desks={desks}
          employeeId={employee.id}
          isSelf={employee.id === admin.id}
          initialValues={{
            name: employee.name,
            position: employee.position,
            department: employee.department,
            username: employee.username,
            deskId: employee.deskId ?? "",
            role: employee.role,
            isActive: employee.isActive,
          }}
        />
      </div>
    </AppShell>
  );
}
