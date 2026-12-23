import "server-only";

const list = (value: string | undefined) =>
  (value ?? "")
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);

/** Ustawienia serwera ze zmiennych środowiskowych (lokalnie `apps/web/.env.local`). */
export const config = {
  /** Adres panelu, np. https://admin.monorise.studio. Core wpuszcza w tryb wsparcia tylko z niego. */
  get appUrl() {
    return process.env.ADMIN_APP_URL ?? "http://admin.localhost:3800";
  },
  /** Logowanie operatorów (ADR-0025): osobne od logowania klientów. */
  get operatorAuthUrl() {
    return process.env.OPERATOR_AUTH_URL ?? "http://operators.localhost:3110";
  },
  /** Core API, np. https://api.monorise.studio. */
  get coreApiUrl() {
    return process.env.CORE_API_URL ?? "http://localhost:3200";
  },
  /** Jedyny odbiorca tokenów operatora: wejście administracyjne Core. */
  get coreAdminAudience() {
    return `${this.coreApiUrl.replace(/\/+$/, "")}/core/admin/v1`;
  },
  /** Logowanie klientów, np. https://auth.monorise.studio. Panel tylko oddaje mu bilet wejścia w tryb wsparcia. */
  get coreAuthUrl() {
    return process.env.CORE_AUTH_URL ?? "http://localhost:3100";
  },
  get oauthClientId() {
    return process.env.ADMIN_OAUTH_CLIENT_ID ?? "monorise-admin";
  },
  /** Sekret klienta logowania operatorów (lokalnie z `pnpm operator client` w MonoriseCore). */
  get oauthClientSecret() {
    return process.env.ADMIN_OAUTH_CLIENT_SECRET ?? "";
  },
  /** Klucz szyfrujący ciasteczko sesji: 32 losowe bajty (`openssl rand -base64 32`); przy wymianie „nowy,stary”. */
  get sessionSecrets() {
    return list(process.env.ADMIN_SESSION_SECRET);
  },
};
