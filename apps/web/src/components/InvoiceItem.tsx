import { Badge, Button, Card, TextField } from "@monorise-team/ui";
import type { AdminInvoice } from "@monorise-team/sdk/admin";
import type { ReactNode } from "react";
import { INVOICE_FILES, PAYMENT_STATUSES } from "@/lib/billing";
import { formatAmount, formatDateTime, today } from "@/lib/format";
import { InvoiceDetails } from "./InvoiceDetails";

interface InvoiceItemProps {
  organizationId: string;
  invoice: AdminInvoice;
  /** Strona, na którą wracają formularze. */
  returnTo: string;
  /** Zamiast wpłaty: faktury usuniętej firmy nie da się już zmienić. */
  note?: ReactNode;
}

/** Faktura na liście: stan, dane, pliki i wpłata. */
export function InvoiceItem({ organizationId, invoice, returnTo, note }: InvoiceItemProps) {
  const status = PAYMENT_STATUSES[invoice.paymentStatus];
  const base = `/api/organizations/${organizationId}/invoices/${invoice.id}`;
  // Kwota do zapłaty jest inna niż kwota faktury tylko po korekcie w dół
  const reduced = invoice.amountDueMinor > 0 && invoice.amountDueMinor !== invoice.grossMinor;
  return (
    <li>
      <Card className="flex flex-col gap-4 p-4">
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="min-w-0 font-medium break-words text-text-primary">{invoice.number}</h3>
          {invoice.kind === "CORRECTION" && <Badge tone="neutral">Korekta</Badge>}
          <Badge tone={status.tone}>{status.label}</Badge>
          {reduced && (
            <span className="text-sm text-text-secondary">
              po korekcie {formatAmount(invoice.amountDueMinor, invoice.currency)}
            </span>
          )}
        </div>
        <InvoiceDetails invoice={invoice} />
        <p className="text-xs text-text-tertiary">
          Faktura dodana {formatDateTime(invoice.createdAt)}, {invoice.createdBy.name}
        </p>
        {note}
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div className="flex flex-wrap gap-2">
            {INVOICE_FILES.map(({ file, label }) => (
              <form key={file} method="post" action={`${base}/files/${file}`}>
                <input type="hidden" name="returnTo" value={returnTo} />
                <Button type="submit" variant="secondary" size="sm">
                  {file.toUpperCase()}
                  <span className="sr-only">
                    , pobierz: {label}, {invoice.number}
                  </span>
                </Button>
              </form>
            ))}
          </div>
          {!note && <PaymentForm action={`${base}/payment`} invoice={invoice} />}
        </div>
      </Card>
    </li>
  );
}

function PaymentForm({ action, invoice }: { action: string; invoice: AdminInvoice }) {
  if (invoice.paymentStatus === "NOTHING_DUE") return null;
  if (invoice.paymentStatus === "PAID") {
    return (
      <form method="post" action={action}>
        <input type="hidden" name="revert" value="1" />
        <Button type="submit" variant="ghost" size="sm">
          Cofnij wpłatę<span className="sr-only">: {invoice.number}</span>
        </Button>
      </form>
    );
  }
  return (
    <form method="post" action={action} className="flex flex-wrap items-end gap-2">
      <TextField
        name="paidDate"
        type="date"
        size="sm"
        label="Data wpłaty"
        defaultValue={today()}
        max={today()}
        required
      />
      <Button type="submit" variant="secondary" size="sm">
        Oznacz jako zapłaconą<span className="sr-only">: {invoice.number}</span>
      </Button>
    </form>
  );
}
