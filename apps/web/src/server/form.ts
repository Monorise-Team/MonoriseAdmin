import "server-only";
import { AuthError } from "@monorise-team/auth";
import { CoreApiError, CoreApiUnavailableError } from "@monorise-team/sdk";
import type { CoreAdminClient } from "@monorise-team/sdk/admin";
import { errorMessage, formatCoreErrorDetail, type FormActionResponse, type OkCode } from "@/lib/messages";
import { returnPath } from "@/lib/paths";
import { getAuth } from "./auth";
import { config } from "./config";
import { coreFor } from "./core";

export interface FormContext {
  core: CoreAdminClient;
  form: FormData;
}

/**
 * Wynik akcji: klucz komunikatu na stronie powrotu, krótkotrwały adres pliku wydany przez Core albo gotowa odpowiedź
 * (np. strona wejścia w tryb wsparcia).
 */
export type FormResult = { ok: OkCode } | { external: string } | Response;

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

const leave = (url: string) =>
  new Response(null, {
    status: 303,
    headers: { Location: url, "Cache-Control": "no-store", "Referrer-Policy": "no-referrer" },
  });

const wantsJson = (request: Request) => request.headers.get("accept") === "application/json";

/** Odpowiedź dla formularza wysłanego przez `fetch`: wpisane wartości i wybrane pliki zostają na stronie. */
export const json = <T extends { readonly ok: boolean }>(body: T, status = 200) =>
  Response.json(body, { status, headers: { "Cache-Control": "no-store" } });

const succeeded = (request: Request, path: string, ok: OkCode) =>
  wantsJson(request)
    ? json({ ok: true, location: `${path}?ok=${ok}` } satisfies FormActionResponse)
    : back(path, { ok });

const failed = (
  request: Request,
  path: string,
  failure: { status: number; code: string; detail?: string | undefined },
) =>
  wantsJson(request)
    ? json(
        {
          ok: false,
          error: failure.code,
          message: failure.detail ?? errorMessage(failure.code)!,
        } satisfies FormActionResponse,
        failure.status,
      )
    : back(path, { error: failure.code }, failure.detail);

const SIGN_IN_PATH = "/api/auth/sign-in";
const signIn = (request: Request, path: string) =>
  wantsJson(request)
    ? json(
        {
          ok: false,
          error: "UNAUTHENTICATED",
          message: "Sesja wygasła. Zaloguj się ponownie.",
          location: `${SIGN_IN_PATH}?${new URLSearchParams({ returnTo: path })}`,
        } satisfies FormActionResponse,
        401,
      )
    : back(SIGN_IN_PATH, { returnTo: path });

const unavailable = (request: Request, path: string) => failed(request, path, { status: 503, code: "UNAVAILABLE" });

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
 * a operator wraca na stronę, z której wysłał formularz, z `?ok=` albo `?error=` (303, bez JavaScriptu). Formularz
 * wysłany przez `fetch` z `Accept: application/json` dostaje zamiast przekierowania `FormActionResponse`.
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
          if (result instanceof Response) return result;
          return "external" in result ? leave(result.external) : succeeded(request, path, result.ok);
        } catch (error) {
          if (error instanceof InvalidForm) {
            return failed(request, path, { status: 422, code: "VALIDATION_FAILED", detail: error.detail });
          }
          if (error instanceof CoreApiError) {
            if (error.code === "UNAUTHENTICATED") return signIn(request, path);
            // Powód z Core jest już zwykłym zdaniem po polsku
            return failed(request, path, {
              status: error.status,
              code: error.code,
              detail: formatCoreErrorDetail(error),
            });
          }
          if (error instanceof CoreApiUnavailableError) return unavailable(request, path);
          throw error;
        }
      },
      {
        onError: (error) => {
          // Wygasła sesja przy wysyłaniu formularza: logowanie i powrót na stronę zamiast odpowiedzi JSON
          if (error instanceof AuthError && error.code === "UNAUTHENTICATED") return signIn(request, fallbackPath);
          if (error instanceof AuthError) return new Response("Żądanie spoza panelu", { status: error.statusCode });
          return unavailable(request, fallbackPath);
        },
      },
    );
}
