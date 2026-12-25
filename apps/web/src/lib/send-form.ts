import { errorMessage, type FormActionResponse } from "./messages";

type Failed = Extract<FormActionResponse, { ok: false }>;

/**
 * Wysyła formularz przez `fetch`, żeby przy błędzie zostały wpisane wartości i wybrane pliki. Po wygaśnięciu sesji
 * przechodzi do logowania i zwraca `null`.
 */
export async function sendForm<T extends { readonly ok: true }>(
  action: string,
  body: FormData,
): Promise<T | Failed | null> {
  const failure = (code: string): Failed => ({ ok: false, error: code, message: errorMessage(code)! });
  let response: Response;
  try {
    response = await fetch(action, { method: "POST", headers: { Accept: "application/json" }, body });
  } catch {
    return failure("UNAVAILABLE");
  }
  const result = (await response.json().catch(() => null)) as T | Failed | null;
  if (result === null) return failure("INTERNAL");
  if (!result.ok && result.location) {
    window.location.assign(result.location);
    return null;
  }
  return result;
}
