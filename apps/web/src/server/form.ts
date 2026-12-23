import "server-only";
import { AuthError } from "@monorise-team/auth";
import { CoreApiError, CoreApiUnavailableError } from "@monorise-team/sdk";
import type { CoreAdminClient } from "@monorise-team/sdk/admin";
import { formatCoreErrorDetail, type OkCode } from "@/lib/messages";
import { returnPath } from "@/lib/paths";
import { getAuth } from "./auth";
import { config } from "./config";
import { coreFor } from "./core";

export interface FormContext {
  core: CoreAdminClient;
  form: FormData;
}

/** Wynik akcji: klucz komunikatu na stronie powrotu albo gotowa odpowiedź (np. strona wejścia w tryb wsparcia). */
export type FormResult = { ok: OkCode } | Response;

/** Ciasteczko z powodem odmowy podanym przez Core; strona pokazuje go razem z `?error=` (30 s). */
export const ERROR_DETAIL_COOKIE = "admin-error-detail";

const back = (path: string, params: Record<string, string>, detail?: string) => {
  const url = new URL(path, config.appUrl);
  for (const [key, value] of Object.entries(params)) url.searchParams.set(key, value);
  const headers = new Headers({ Location: url.toString(), "Cache-Control": "no-store" });
  // Zawsze nadpisujemy powód: nowy z Core albo pusty, żeby nie został stary z poprzedniej akcji
  const secure = url.protocol === "https:" ? "; Secure" : "";
  const value = detail ? encodeURIComponent(detail.slice(0, 300)) : "";
  headers.append(
    "Set-Cookie",
    `${ERROR_DETAIL_COOKIE}=${value}; Path=/; Max-Age=${detail ? 30 : 0}; HttpOnly; SameSite=Lax${secure}`,
  );
  return new Response(null, { status: 303, headers });
};

/** Brak albo błędne pole formularza (bez pytania Core): powrót z `?error=VALIDATION_FAILED`. */
export class InvalidForm extends Error {
  readonly detail: string | undefined;

  constructor(field: string, detail?: string) {
    super(`Pole ${field} jest wymagane albo ma błędną wartość`);
    this.name = "InvalidForm";
    this.detail = detail;
  }
}

/** Tekst z pola formularza (przycięty) albo `undefined`, gdy pusty. */
export const field = (form: FormData, name: string): string | undefined => {
  const value = form.get(name);
  return typeof value === "string" && value.trim() ? value.trim() : undefined;
};

/** Wymagany tekst z pola formularza. */
export const required = (form: FormData, name: string): string => {
  const value = field(form, name);
  if (!value) throw new InvalidForm(name);
  return value;
};

/**
 * Formularz HTML wysłany metodą `POST` z panelu: sesję i pochodzenie żądania sprawdza `withAuth`, zmianę robi Core,
 * a operator wraca na stronę, z której wysłał formularz, z `?ok=` albo `?error=` (303, bez JavaScriptu).
 */
export function formAction(fallbackPath: string, action: (context: FormContext) => Promise<FormResult>) {
  return (request: Request) =>
    getAuth().withAuth(
      request,
      async (session) => {
        const form = await request.formData();
        const path = returnPath(form.get("returnTo")) ?? fallbackPath;
        try {
          const result = await action({ core: coreFor(session), form });
          return result instanceof Response ? result : back(path, { ok: result.ok });
        } catch (error) {
          if (error instanceof InvalidForm) return back(path, { error: "VALIDATION_FAILED" }, error.detail);
          if (error instanceof CoreApiError) {
            if (error.code === "UNAUTHENTICATED") return back("/api/auth/sign-in", { returnTo: path });
            // Powód z Core jest już zwykłym zdaniem po polsku
            return back(path, { error: error.code }, formatCoreErrorDetail(error));
          }
          if (error instanceof CoreApiUnavailableError) return back(path, { error: "UNAVAILABLE" });
          throw error;
        }
      },
      {
        onError: (error) => {
          // Wygasła sesja przy wysyłaniu formularza: logowanie i powrót na stronę zamiast odpowiedzi JSON
          if (error instanceof AuthError && error.code === "UNAUTHENTICATED") {
            return back("/api/auth/sign-in", { returnTo: fallbackPath });
          }
          if (error instanceof AuthError) return new Response("Żądanie spoza panelu", { status: error.statusCode });
          return back(fallbackPath, { error: "UNAVAILABLE" });
        },
      },
    );
}
