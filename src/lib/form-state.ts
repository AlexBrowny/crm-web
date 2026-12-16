/**
 * Общий вид состояния формы с серверным действием (useActionState).
 * `values` хранит введённое (без паролей), чтобы форма не очищалась при ошибке.
 */
export interface FormState<TValues, TError extends string = string> {
  error: TError | "validation" | null;
  /** Имена полей, не прошедших проверку */
  invalidFields: string[];
  values: TValues | null;
}

export function initialFormState<TValues, TError extends string = string>(): FormState<TValues, TError> {
  return { error: null, invalidFields: [], values: null };
}
