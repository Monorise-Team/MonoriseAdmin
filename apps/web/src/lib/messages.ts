/** Komunikaty po akcji formularza (`?ok=…`). */
export const OK_MESSAGES = {
  "owner-mfa-reset": "MFA Ownera zresetowane. Owner dostanie e-mail i przy następnym logowaniu ustawi je od nowa.",
  "support-access-ended": "Dostęp zakończony. Otwarta aplikacja straci go najpóźniej po 5 minutach.",
  "emergency-requested": "Prośba zapisana. Czeka na innego operatora najwyżej 24 godziny.",
  "emergency-approved": "Dostęp awaryjny działa od teraz. Owner dostanie e-mail.",
  "emergency-rejected": "Prośba zamknięta, dostępu nie będzie.",
  "billing-profile-saved": "Dane do faktury zapisane.",
  "invoice-added": "Faktura dodana. Firma widzi ją w Portalu, a osoby od rozliczeń dostaną e-mail.",
  "invoice-paid": "Faktura oznaczona jako zapłacona.",
  "invoice-payment-reverted": "Wpłata cofnięta. Faktura znowu czeka na zapłatę.",
} as const;

export type OkCode = keyof typeof OK_MESSAGES;

/** Komunikaty błędów (`?error=<kod Core albo panelu>`), gdy Core nie podał własnego powodu. */
export const ERROR_MESSAGES: Readonly<Record<string, string>> = {
  PERMISSION_DENIED: "Tego nie możesz zrobić na tym koncie operatora.",
  NOT_FOUND: "Nie znaleziono tego elementu. Odśwież stronę.",
  VALIDATION_FAILED: "Sprawdź dane w formularzu.",
  CONFLICT: "Tego nie da się teraz zrobić w obecnym stanie. Odśwież stronę i spróbuj jeszcze raz.",
  UNAVAILABLE: "Core jest chwilowo niedostępny. Spróbuj za chwilę.",
  INTERNAL: "Coś poszło nie tak po naszej stronie. Spróbuj jeszcze raz.",
};

const has = <T extends object>(map: T, key: string): key is Extract<keyof T, string> => Object.hasOwn(map, key);

export const okMessage = (code: string | undefined): string | undefined =>
  code && has(OK_MESSAGES, code) ? OK_MESSAGES[code] : undefined;

export const errorMessage = (code: string | undefined): string | undefined => {
  if (!code) return undefined;
  return has(ERROR_MESSAGES, code) ? ERROR_MESSAGES[code] : ERROR_MESSAGES.INTERNAL;
};

/** Odpowiedź dla formularza wysłanego przez `fetch` (nagłówek `Accept: application/json`). */
export type FormActionResponse =
  | { readonly ok: true; readonly location: string }
  | { readonly ok: false; readonly error: string; readonly message: string; readonly location?: string };

const FIELD_LABELS: Readonly<Record<string, string>> = {
  products: "Aplikacje",
  product: "Aplikacja",
  durationHours: "Jak długo",
  reason: "Powód",
  identityCheck: "Sprawdzenie tożsamości",
  paidDate: "Data wpłaty",
};

export interface CoreErrorLike {
  readonly message: string;
  readonly details?: readonly { readonly field?: string; readonly message: string }[];
}

/** Czytelny powód z odpowiedzi Core: szczegóły pól z polskimi nazwami albo główny komunikat. */
export function formatCoreErrorDetail(error: CoreErrorLike): string | undefined {
  const details = (error.details ?? [])
    .map(({ field, message }) => {
      const label = field && has(FIELD_LABELS, field) ? FIELD_LABELS[field] : undefined;
      return label ? `${label}: ${message.trim()}` : message.trim();
    })
    .filter(Boolean)
    .join("; ");
  return details || error.message.trim() || undefined;
}
