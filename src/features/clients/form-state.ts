import type { FormState } from "@/lib/form-state";
import type { ClientError } from "./service";

export interface ClientFormValues {
  name: string;
  phone: string;
  address: string;
  lat: string;
  lng: string;
}

export type ClientFormState = FormState<ClientFormValues, ClientError>;
