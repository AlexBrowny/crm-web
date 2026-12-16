export type LoginError = "invalid" | "tooMany" | "unknown";

export interface LoginState {
  error: LoginError | null;
  username: string;
}

export const INITIAL_LOGIN_STATE: LoginState = { error: null, username: "" };
