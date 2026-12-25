import type { BadgeTone } from "@monorise-team/ui";
import type { AdminInvoice } from "@monorise-team/sdk/admin";

/** Pliki faktury z programu do faktur, w kolejności pól formularza. */
export const INVOICE_FILES = [
  {
    file: "xml",
    label: "Faktura XML",
    hint: "Plik faktury ustrukturyzowanej FA(3) z KSeF.",
    accept: ".xml",
    maxMegabytes: 1,
  },
  { file: "upo", label: "UPO", hint: "Urzędowe poświadczenie odbioru, też plik XML.", accept: ".xml", maxMegabytes: 1 },
  { file: "pdf", label: "Faktura PDF", hint: "Ten plik firma pobierze w Portalu.", accept: ".pdf", maxMegabytes: 5 },
] as const;

export type InvoiceFileName = (typeof INVOICE_FILES)[number]["file"];

export const isInvoiceFile = (value: string): value is InvoiceFileName =>
  INVOICE_FILES.some(({ file }) => file === value);

/** Pliki z formularza w Base64, jak przyjmuje je Core, albo zdanie, czego brakuje. */
export async function readInvoiceFiles(form: FormData): Promise<Record<InvoiceFileName, string> | string> {
  const files: Partial<Record<InvoiceFileName, string>> = {};
  for (const { file, label, maxMegabytes } of INVOICE_FILES) {
    const value = form.get(file);
    if (!(value instanceof File) || value.size === 0) return `Wybierz plik: ${label}.`;
    if (value.size > maxMegabytes * 1024 ** 2) return `Plik „${label}” może mieć najwyżej ${maxMegabytes} MB.`;
    files[file] = Buffer.from(await value.arrayBuffer()).toString("base64");
  }
  return files as Record<InvoiceFileName, string>;
}

export const PAYMENT_STATUSES: Readonly<
  Record<AdminInvoice["paymentStatus"], { readonly label: string; readonly tone: BadgeTone }>
> = {
  DUE: { label: "Do zapłaty", tone: "warning" },
  OVERDUE: { label: "Po terminie", tone: "danger" },
  PAID: { label: "Zapłacona", tone: "success" },
  NOTHING_DUE: { label: "Nic do zapłaty", tone: "neutral" },
};

/** Kraje, z których Core przyjmuje numer: Polska (NIP), a potem Unia i Irlandia Północna (VAT UE). */
const COUNTRY_CODES = "AT BE BG HR CY CZ DK EE FI FR GR ES NL IE LT LU LV MT DE PT RO SK SI SE HU GB IT".split(" ");
const countryNames = new Intl.DisplayNames(["pl"], { type: "region" });
export const countryName = (code: string): string => countryNames.of(code) ?? code;

/** Kraje do wyboru: najpierw Polska, potem reszta alfabetycznie; zapisany kraj spoza listy też zostaje. */
export function countryOptions(current?: string): { code: string; name: string }[] {
  const others = new Set(current && current !== "PL" ? [...COUNTRY_CODES, current] : COUNTRY_CODES);
  return [
    { code: "PL", name: countryName("PL") },
    ...[...others]
      .map((code) => ({ code, name: countryName(code) }))
      .sort((a, b) => a.name.localeCompare(b.name, "pl")),
  ];
}
