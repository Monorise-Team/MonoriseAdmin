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

export const productNames = (products: readonly { readonly name: string }[]): string =>
  listFormat.format(products.map(({ name }) => name));

/** Liczba z rzeczownikiem w polskiej odmianie: 1 konto, 2 konta, 5 kont. */
export function count(value: number, one: string, few: string, many: string): string {
  const form = plural.select(value);
  return `${value} ${form === "one" ? one : form === "few" ? few : many}`;
}
