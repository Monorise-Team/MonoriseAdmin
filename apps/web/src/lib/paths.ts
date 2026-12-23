import { isId } from "./ids";

export const ORGANIZATIONS_PATH = "/";
export const SUPPORT_ACCESS_PATH = "/support-access";
export const EMERGENCY_ACCESS_PATH = "/emergency-access";
export const SETTINGS_PATH = "/settings";

export const organizationPath = (organizationId: string) => `/organizations/${organizationId}`;

/** Strona powrotu z ukrytego pola formularza: tylko znane strony panelu, nigdy dowolny adres. */
export function returnPath(value: unknown): string | undefined {
  if (value === SUPPORT_ACCESS_PATH || value === EMERGENCY_ACCESS_PATH) return value;
  const [, organizationId] = typeof value === "string" ? (/^\/organizations\/([^/]+)$/.exec(value) ?? []) : [];
  return isId(organizationId) ? organizationPath(organizationId) : undefined;
}

/** Adres listy z zachowanymi filtrami; puste wartości pomijamy. */
export function listHref(path: string, params: Readonly<Record<string, string | undefined>>): string {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) if (value) query.set(key, value);
  const text = query.toString();
  return text ? `${path}?${text}` : path;
}
