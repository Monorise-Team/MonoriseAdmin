import type { InvoiceDocument } from "@monorise-team/sdk/admin";
import { formatAmount, formatDay } from "@/lib/format";
import { Facts } from "./Facts";

const period = ({ periodFrom, periodTo }: InvoiceDocument): string | null =>
  periodFrom === null || periodTo === null
    ? null
    : periodFrom === periodTo
      ? formatDay(periodFrom)
      : `${formatDay(periodFrom)} – ${formatDay(periodTo)}`;

const vatRate = (rate: string): string => (/^\d+$/.test(rate) ? `${rate}%` : rate);

/** Dane faktury odczytane z plików; te same przed dodaniem i na liście faktur. */
export function InvoiceDetails({ invoice }: { invoice: InvoiceDocument }) {
  const amount = (minor: number) => formatAmount(minor, invoice.currency);
  const invoicePeriod = period(invoice);
  return (
    <Facts
      items={[
        [invoice.kind === "CORRECTION" ? "Różnica brutto" : "Kwota brutto", amount(invoice.grossMinor)],
        [
          "Netto i VAT",
          <ul key="vat">
            {invoice.vatLines.map((line) => (
              <li key={line.vatRate}>
                {amount(line.netMinor)} i {amount(line.vatMinor)}
                <span className="text-text-tertiary"> (stawka {vatRate(line.vatRate)})</span>
              </li>
            ))}
            {invoice.vatLines.length === 0 && <li>{amount(0)}</li>}
          </ul>,
        ],
        ["Wystawiona", formatDay(invoice.issueDate)],
        ...(invoicePeriod ? [["Okres", invoicePeriod] as const] : []),
        ["Termin płatności", invoice.dueDate ? formatDay(invoice.dueDate) : "Brak"],
        ...(invoice.paidDate ? [["Zapłacona", formatDay(invoice.paidDate)] as const] : []),
        ["Nabywca", `${invoice.buyer.name}, ${invoice.buyer.taxId}`],
        ["Rachunek", invoice.bankAccount ?? "Brak"],
        ...(invoice.corrects.length > 0
          ? [["Poprawia", invoice.corrects.map(({ number }) => number).join(", ")] as const]
          : []),
        ...(invoice.correctionReason ? [["Przyczyna", invoice.correctionReason] as const] : []),
        [
          "Numer KSeF",
          <span key="ksef">
            {invoice.ksefNumber}{" "}
            <a
              href={invoice.verificationUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="whitespace-nowrap underline underline-offset-2"
            >
              Sprawdź w KSeF<span className="sr-only"> (nowa karta)</span>
            </a>
          </span>,
        ],
      ]}
    />
  );
}
