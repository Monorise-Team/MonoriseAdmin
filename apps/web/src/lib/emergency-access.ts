import type { BadgeTone } from "@monorise-team/ui";
import type { CreateEmergencyAccessRequest, EmergencyAccessStatus } from "@monorise-team/sdk/admin";

/** Czas dostępu awaryjnego do wyboru; Core przyjmuje najwyżej 24 godziny. */
export const EMERGENCY_DURATIONS: readonly { readonly hours: number; readonly label: string }[] = [
  { hours: 1, label: "1 godzina" },
  { hours: 4, label: "4 godziny" },
  { hours: 8, label: "8 godzin" },
  { hours: 24, label: "24 godziny" },
];
export const DEFAULT_EMERGENCY_HOURS = 4;

/** Granice tekstów operatora (powód, sprawdzenie tożsamości) w Core. */
export const OPERATOR_TEXT_MIN_LENGTH = 10;
export const OPERATOR_TEXT_MAX_LENGTH = 500;

export const EMERGENCY_STATUSES: Readonly<
  Record<EmergencyAccessStatus, { readonly label: string; readonly tone: BadgeTone }>
> = {
  PENDING: { label: "Czeka na decyzję", tone: "warning" },
  APPROVED: { label: "Zatwierdzona", tone: "success" },
  REJECTED: { label: "Odrzucona", tone: "neutral" },
  EXPIRED: { label: "Wygasła bez decyzji", tone: "neutral" },
};

/** Treść prośby z formularza; tekst to powód odrzucenia dla operatora. */
export function parseEmergencyForm(form: FormData): CreateEmergencyAccessRequest | string {
  const products = form.getAll("products").filter((value): value is string => typeof value === "string");
  if (products.length === 0) return "Wybierz co najmniej jedną aplikację.";
  const durationHours = Number(form.get("durationHours"));
  if (!EMERGENCY_DURATIONS.some(({ hours }) => hours === durationHours)) return "Wybierz czas z listy.";
  const reason = parseOperatorText(form.get("reason"));
  if (!reason) return `Opisz powód, co najmniej ${OPERATOR_TEXT_MIN_LENGTH} znaków.`;
  return { products: [...new Set(products)], durationHours, reason };
}

/** Obowiązkowy opis operatora albo `undefined`, gdy jest za krótki lub za długi. */
export function parseOperatorText(value: unknown): string | undefined {
  // Przeglądarka wysyła nowe wiersze jako CRLF, a limit pola liczy je jako jeden znak
  const text = typeof value === "string" ? value.replace(/\r\n/g, "\n").trim() : "";
  return text.length >= OPERATOR_TEXT_MIN_LENGTH && text.length <= OPERATOR_TEXT_MAX_LENGTH ? text : undefined;
}
