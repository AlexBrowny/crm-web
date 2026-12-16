import type { FormState } from "@/lib/form-state";
import type { RequestError } from "./service";
import type { RequestStatus } from "./workflow";

export interface RequestFormValues {
  clientId: string;
  description: string;
  assigneeId: string;
  /** ГГГГ-ММ-ДД для поля даты или пустая строка */
  dueDate: string;
  status: RequestStatus;
}

export type RequestFormState = FormState<RequestFormValues, RequestError>;

export interface AssignState {
  error: RequestError | null;
}
