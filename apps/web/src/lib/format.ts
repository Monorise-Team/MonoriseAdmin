/** Operatorzy pracują w Polsce, więc wszystkie godziny w panelu są w jednej strefie, także na serwerze w UTC. */
const timeZone = "Europe/Warsaw";
const dateTimeFormat = new Intl.DateTimeFormat("pl-PL", {
  day: "numeric",
  month: "long",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  timeZone,
});
const dateFormat = new Intl.DateTimeFormat("pl-PL", { day: "numeric", month: "long", year: "numeric", timeZone });
const listFormat = new Intl.ListFormat("pl-PL", { type: "conjunction" });
const plural = new Intl.PluralRules("pl-PL");

export const formatDateTime = (iso: string): string => dateTimeFormat.format(new Date(iso));
export const formatDate = (iso: string): string => dateFormat.format(new Date(iso));

/** Dzień bez godziny (`RRRR-MM-DD`), np. termin płatności. */
export const formatDay = (day: string): string => formatDate(`${day}T12:00:00.000Z`);

const isoDay = new Intl.DateTimeFormat("sv-SE", { dateStyle: "short", timeZone });
/** Dzisiejsza data w Polsce jako `RRRR-MM-DD`, do pola daty. */
export const today = (now = new Date()): string => isoDay.format(now);

/** Kwota w setnych częściach waluty, np. `123000` w `PLN` to 1230,00 zł. */
export const formatAmount = (minor: number, currency: string): string =>
  new Intl.NumberFormat("pl-PL", { style: "currency", currency, minimumFractionDigits: 2 }).format(minor / 100);

export const productNames = (products: readonly { readonly name: string }[]): string =>
  listFormat.format(products.map(({ name }) => name));

/** Liczba z rzeczownikiem w polskiej odmianie: 1 konto, 2 konta, 5 kont. */
export function count(value: number, one: string, few: string, many: string): string {
  const form = plural.select(value);
  return `${value} ${form === "one" ? one : form === "few" ? few : many}`;
}
