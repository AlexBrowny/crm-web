"use client";

import { Loader2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { useActionState } from "react";
import { LocationMap } from "@/components/map/LocationMap";
import { Link } from "@/i18n/navigation";
import { initialFormState } from "@/lib/form-state";
import type { ClientFormState, ClientFormValues } from "./form-state";

interface ClientFormProps {
  mode: "create" | "edit";
  action: (previous: ClientFormState, formData: FormData) => Promise<ClientFormState>;
  initialValues: ClientFormValues;
}

const baseField =
  "mt-1.5 w-full rounded-2xl border-0 bg-white/80 px-4 py-2.5 text-sm shadow-sm ring-1 transition focus:ring-2 focus:ring-slate-950 focus:outline-none";

export function ClientForm({ mode, action, initialValues }: ClientFormProps) {
  const t = useTranslations("clients");
  const tCommon = useTranslations("common");
  const [state, formAction, isPending] = useActionState(
    action,
    initialFormState<ClientFormValues, "notFound" | "unknown">(),
  );

  const values = state.values ?? initialValues;
  const fieldClass = (name: string) =>
    `${baseField} ${state.invalidFields.includes(name) ? "ring-rose-400" : "ring-slate-200"}`;

  const hasPoint = values.lat !== "" && values.lng !== "";
  const initialPoint = hasPoint
    ? { lat: Number(values.lat), lng: Number(values.lng) }
    : null;

  return (
    <form action={formAction} className="space-y-5">
      {state.error ? (
        <p
          role="alert"
          className="rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-700 ring-1 ring-rose-200"
        >
          {t(`errors.${state.error}`)}
        </p>
      ) : null}

      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label htmlFor="name" className="text-sm font-medium">
            {t("form.name")}
          </label>
          <input
            id="name"
            name="name"
            required
            maxLength={120}
            defaultValue={values.name}
            className={fieldClass("name")}
          />
        </div>
        <div>
          <label htmlFor="phone" className="text-sm font-medium">
            {t("form.phone")}
          </label>
          <input
            id="phone"
            name="phone"
            type="tel"
            required
            maxLength={20}
            placeholder="+998 90 000-00-00"
            defaultValue={values.phone}
            className={fieldClass("phone")}
          />
        </div>
      </div>

      <div>
        <label htmlFor="address" className="text-sm font-medium">
          {t("form.address")}
        </label>
        <input
          id="address"
          name="address"
          required
          maxLength={200}
          defaultValue={values.address}
          className={fieldClass("address")}
        />
      </div>

      <div>
        <p className="text-sm font-medium">{t("form.location")}</p>
        <div className="mt-1.5">
          <LocationMap
            editable
            initial={initialPoint}
            invalid={state.invalidFields.includes("location")}
          />
        </div>
        {state.invalidFields.includes("location") ? (
          <p className="mt-1 text-xs text-rose-600">{t("form.locationRequired")}</p>
        ) : null}
      </div>

      <div className="flex gap-3 pt-2">
        <button
          type="submit"
          disabled={isPending}
          className="inline-flex items-center gap-2 rounded-full bg-slate-950 px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-slate-950/20 transition-transform hover:-translate-y-0.5 disabled:opacity-70"
        >
          {isPending ? <Loader2 className="size-4 animate-spin" aria-hidden /> : null}
          {mode === "create" ? t("form.submitNew") : t("form.submitEdit")}
        </button>
        <Link
          href="/clients"
          className="rounded-full bg-white/80 px-6 py-3 text-sm font-medium text-slate-600 ring-1 ring-white transition-colors hover:bg-white"
        >
          {tCommon("cancel")}
        </Link>
      </div>
    </form>
  );
}
