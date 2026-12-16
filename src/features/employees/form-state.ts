import type { EmployeeError } from "./service";
import type { Role } from "./schemas";

export interface EmployeeFormValues {
  name: string;
  position: string;
  department: string;
  username: string;
  deskId: string;
  role: Role;
  isActive: boolean;
}

export interface EmployeeFormState {
  error: EmployeeError | "validation" | null;
  /** Имена полей, не прошедших проверку */
  invalidFields: string[];
  /** Введённые значения (без пароля), чтобы форма не очищалась при ошибке */
  values: EmployeeFormValues | null;
}

export const INITIAL_EMPLOYEE_FORM_STATE: EmployeeFormState = {
  error: null,
  invalidFields: [],
  values: null,
};
