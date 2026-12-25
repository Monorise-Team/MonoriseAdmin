import { EmptyState } from "@monorise-team/ui";
import { ReceiptText } from "lucide-react";
import Link from "next/link";
import { InvoiceItem } from "@/components/InvoiceItem";
import { LoadFailed, Notice } from "@/components/Notice";
import { Pagination } from "@/components/Pagination";
import { formatDay } from "@/lib/format";
import { ORGANIZATIONS_PATH, RETAINED_INVOICES_PATH } from "@/lib/paths";
import { load, requirePageSession } from "@/server/page";

interface Props {
  searchParams: Promise<{ cursor?: string; ok?: string; error?: string }>;
}

/** Faktury firm, których danych już nie ma (ADR-0127): zostają do końca terminu przechowywania, potem usuwa je Core. */
export default async function RetainedInvoicesPage({ searchParams }: Props) {
  const { cursor, ok, error } = await searchParams;
  const { core } = await requirePageSession();
  const invoices = await load(() => core.listRetainedInvoices({ query: { ...(cursor && { cursor }) } }));
  return (
    <>
      <div>
        <p className="text-sm text-text-secondary">
          <Link href={ORGANIZATIONS_PATH} className="underline underline-offset-2">
            Firmy
          </Link>
        </p>
        <h1 className="text-lg font-semibold text-text-primary">Faktury usuniętych firm</h1>
      </div>
      <Notice ok={ok} error={error} />
      <p className="max-w-prose text-sm text-text-secondary">
        Danych tych firm już nie mamy, ale ich faktury przechowujemy dla urzędu skarbowego. Core usunie je sam po dacie
        podanej przy fakturze.
      </p>
      {!invoices.ok && <LoadFailed code={invoices.code} />}
      {invoices.ok && invoices.data.items.length === 0 && (
        <EmptyState icon={<ReceiptText />} title="Nie ma takich faktur" />
      )}
      {invoices.ok && invoices.data.items.length > 0 && (
        <ul className="flex flex-col gap-3">
          {invoices.data.items.map((invoice) => (
            <InvoiceItem
              key={invoice.id}
              organizationId={invoice.organizationId}
              invoice={invoice}
              returnTo={RETAINED_INVOICES_PATH}
              note={<p className="text-sm text-text-secondary">Przechowujemy do {formatDay(invoice.deleteAfter)}.</p>}
            />
          ))}
        </ul>
      )}
      {invoices.ok && (
        <Pagination path={RETAINED_INVOICES_PATH} continued={Boolean(cursor)} nextCursor={invoices.data.nextCursor} />
      )}
    </>
  );
}
