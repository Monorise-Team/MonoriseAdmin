import Link from "next/link";
import { notFound } from "next/navigation";
import { AddInvoiceForm } from "@/components/AddInvoiceForm";
import { BillingProfileForm } from "@/components/BillingProfileForm";
import { Facts } from "@/components/Facts";
import { InvoiceItem } from "@/components/InvoiceItem";
import { LoadFailed, Notice } from "@/components/Notice";
import { Pagination } from "@/components/Pagination";
import { Section } from "@/components/Section";
import { countryName } from "@/lib/billing";
import { formatDate } from "@/lib/format";
import { isId } from "@/lib/ids";
import { billingPath, organizationPath } from "@/lib/paths";
import { load, requirePageSession } from "@/server/page";

interface Props {
  params: Promise<{ organizationId: string }>;
  searchParams: Promise<{ cursor?: string; ok?: string; error?: string }>;
}

/** Rozliczenia firmy z Monorise (ADR-0127): dane do faktury, dodawanie faktur z KSeF i wpłaty. */
export default async function BillingPage({ params, searchParams }: Props) {
  const [{ organizationId }, { cursor, ok, error }] = await Promise.all([params, searchParams]);
  if (!isId(organizationId)) notFound();
  const { core } = await requirePageSession();
  const [organization, profile, invoices] = await Promise.all([
    load(() => core.getOrganization({ path: { organizationId } })),
    load(() => core.getBillingProfile({ path: { organizationId } })),
    load(() => core.listOrganizationInvoices({ path: { organizationId }, query: { ...(cursor && { cursor }) } })),
  ]);
  if (!organization.ok) {
    if (organization.code === "NOT_FOUND") notFound();
    return <LoadFailed code={organization.code} />;
  }
  const { name, status } = organization.data;
  const path = billingPath(organizationId);
  const removed = status === "DELETED";
  const data = profile.ok ? profile.data : null;
  return (
    <>
      <div>
        <p className="text-sm text-text-secondary">
          <Link href={organizationPath(organizationId)} className="underline underline-offset-2">
            {name}
          </Link>
        </p>
        <h1 className="text-lg font-semibold text-text-primary">Rozliczenia</h1>
      </div>
      <Notice ok={ok} error={error} />

      {!profile.ok && <LoadFailed code={profile.code} />}
      {profile.ok && (
        <Section title="Dane do faktury">
          {data && (
            <Facts
              items={[
                ["Nazwa", data.legalName],
                ["NIP albo VAT UE", data.taxId],
                [
                  "Adres",
                  [
                    data.addressLine1,
                    data.addressLine2,
                    `${data.postalCode} ${data.city}`,
                    countryName(data.countryCode),
                  ]
                    .filter(Boolean)
                    .join(", "),
                ],
                ["E-mail do faktur", data.invoiceEmail],
                ["Zmienione", formatDate(data.updatedAt)],
              ]}
            />
          )}
          {!data && (
            <p className="max-w-prose text-sm text-text-secondary">
              Firma nie podała jeszcze danych do faktury. Bez nich, a zwłaszcza bez NIP albo numeru VAT UE, nie dodasz
              faktury. Dane wpisze Owner w Portalu albo Ty poniżej.
            </p>
          )}
          {!removed && (
            <details open={!data}>
              <summary className="cursor-pointer text-sm text-text-secondary">
                {data ? "Zmień dane" : "Uzupełnij dane"}
              </summary>
              <div className="pt-4">
                {/* Po zapisaniu formularz startuje od nowych danych */}
                <BillingProfileForm key={data?.updatedAt ?? "new"} organizationId={organizationId} profile={data} />
              </div>
            </details>
          )}
        </Section>
      )}

      {data && !removed && (
        <Section title="Dodaj fakturę">
          <p className="max-w-prose text-sm text-text-secondary">
            Wybierz trzy pliki z programu do faktur. Fakturę dodasz po sprawdzeniu danych, które z nich odczytamy.
          </p>
          <AddInvoiceForm organizationId={organizationId} />
        </Section>
      )}

      <section aria-labelledby="invoices" className="flex flex-col gap-4">
        <h2 id="invoices" className="font-semibold text-text-primary">
          Faktury
        </h2>
        {!invoices.ok && <LoadFailed code={invoices.code} />}
        {invoices.ok && invoices.data.items.length === 0 && (
          <p className="text-sm text-text-secondary">Ta firma nie ma jeszcze żadnej faktury.</p>
        )}
        {invoices.ok && invoices.data.items.length > 0 && (
          <ul className="flex flex-col gap-3">
            {invoices.data.items.map((invoice) => (
              <InvoiceItem key={invoice.id} organizationId={organizationId} invoice={invoice} returnTo={path} />
            ))}
          </ul>
        )}
        {invoices.ok && <Pagination path={path} continued={Boolean(cursor)} nextCursor={invoices.data.nextCursor} />}
      </section>
    </>
  );
}
