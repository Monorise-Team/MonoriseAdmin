import { Badge, Button, Card, EmptyState, SearchField } from "@monorise-team/ui";
import { Building2 } from "lucide-react";
import Link from "next/link";
import { LoadFailed, Notice } from "@/components/Notice";
import { Pagination } from "@/components/Pagination";
import { count, productNames } from "@/lib/format";
import { ORGANIZATION_STATUSES, SEARCH_MAX_LENGTH, parseSearch } from "@/lib/organizations";
import { ORGANIZATIONS_PATH, RETAINED_INVOICES_PATH, organizationPath } from "@/lib/paths";
import { load, requirePageSession } from "@/server/page";

interface Props {
  searchParams: Promise<{ q?: string; cursor?: string; ok?: string; error?: string }>;
}

/** Firmy klientów (ADR-0040): stan, domena, liczba kont i aplikacje, bez treści produktów. */
export default async function OrganizationsPage({ searchParams }: Props) {
  const { q, cursor, ok, error } = await searchParams;
  const search = parseSearch(q);
  const { core } = await requirePageSession();
  const organizations = await load(() =>
    core.listOrganizations({ query: { ...(search && { search }), ...(cursor && { cursor }) } }),
  );
  return (
    <>
      <h1 className="text-lg font-semibold text-text-primary">Firmy</h1>
      <Notice ok={ok} error={error} />
      <form action={ORGANIZATIONS_PATH} role="search" className="flex items-center gap-2">
        <SearchField
          name="q"
          defaultValue={search}
          maxLength={SEARCH_MAX_LENGTH}
          placeholder="Nazwa albo domena firmy"
          className="min-w-0 flex-1"
        />
        <Button type="submit" variant="secondary">
          Szukaj
        </Button>
      </form>
      {!organizations.ok && <LoadFailed code={organizations.code} />}
      {organizations.ok && organizations.data.items.length === 0 && (
        <EmptyState
          icon={<Building2 />}
          title={search ? "Żadna firma nie pasuje" : "Nie ma jeszcze żadnej firmy"}
          description={search ? "Sprawdź pisownię albo wpisz fragment domeny." : undefined}
        />
      )}
      {organizations.ok && organizations.data.items.length > 0 && (
        <>
          <Card className="overflow-hidden">
            <ul className="divide-y divide-border-primary text-sm">
              {organizations.data.items.map((organization) => {
                const status = ORGANIZATION_STATUSES[organization.status];
                return (
                  <li key={organization.id}>
                    <Link
                      href={organizationPath(organization.id)}
                      className="flex flex-col items-start gap-x-4 gap-y-1.5 px-4 py-3 transition-colors hover:bg-bg-tertiary focus-visible:bg-bg-tertiary sm:flex-row sm:items-center sm:justify-between"
                    >
                      <span className="max-w-full min-w-0">
                        <span className="block font-medium break-words text-text-primary">{organization.name}</span>
                        <span className="block text-xs break-words text-text-tertiary">
                          {[
                            organization.primaryDomain ?? "bez domeny",
                            count(organization.activeAccounts, "czynne konto", "czynne konta", "czynnych kont"),
                            productNames(organization.products) || "bez aplikacji",
                          ].join(" · ")}
                        </span>
                      </span>
                      <Badge tone={status.tone} className="shrink-0">
                        {status.label}
                      </Badge>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </Card>
          <Pagination
            path={ORGANIZATIONS_PATH}
            params={{ q: search }}
            continued={Boolean(cursor)}
            nextCursor={organizations.data.nextCursor}
          />
        </>
      )}
      {organizations.ok && (
        <p className="text-sm text-text-tertiary">
          <Link href={RETAINED_INVOICES_PATH} className="underline underline-offset-2">
            Faktury usuniętych firm
          </Link>
        </p>
      )}
    </>
  );
}
