import { Badge, Button, TextArea } from "@monorise-team/ui";
import type { AdminOrganizationDetails } from "@monorise-team/sdk/admin";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ActiveGrant } from "@/components/ActiveGrant";
import { EmergencyRequestForm } from "@/components/EmergencyRequestForm";
import { Facts } from "@/components/Facts";
import { IdempotencyField } from "@/components/IdempotencyField";
import { LoadFailed, Notice } from "@/components/Notice";
import { Pagination } from "@/components/Pagination";
import { Section } from "@/components/Section";
import { OPERATOR_TEXT_MAX_LENGTH, OPERATOR_TEXT_MIN_LENGTH } from "@/lib/emergency-access";
import { formatDate, formatDateTime, productNames } from "@/lib/format";
import { isId } from "@/lib/ids";
import { ORGANIZATION_STATUSES, ownerMfaResetBlock } from "@/lib/organizations";
import { billingPath, organizationPath } from "@/lib/paths";
import { grantEnd, grantTitle } from "@/lib/support-access";
import { load, requirePageSession } from "@/server/page";

interface Props {
  params: Promise<{ organizationId: string }>;
  searchParams: Promise<{ cursor?: string; ok?: string; error?: string }>;
}

/** Jedna firma: dane, Owner z resetem MFA, dostęp serwisowy i prośba o dostęp awaryjny. */
export default async function OrganizationPage({ params, searchParams }: Props) {
  const [{ organizationId }, { cursor, ok, error }] = await Promise.all([params, searchParams]);
  if (!isId(organizationId)) notFound();
  const { core } = await requirePageSession();
  const [organization, grants] = await Promise.all([
    load(() => core.getOrganization({ path: { organizationId } })),
    load(() => core.listOrganizationSupportAccess({ path: { organizationId }, query: { ...(cursor && { cursor }) } })),
  ]);
  if (!organization.ok) {
    if (organization.code === "NOT_FOUND") notFound();
    return <LoadFailed code={organization.code} />;
  }
  const { data } = organization;
  const status = ORGANIZATION_STATUSES[data.status];
  const path = organizationPath(organizationId);
  const active = grants.ok ? grants.data.items.filter((grant) => grant.status === "ACTIVE") : [];
  const past = grants.ok ? grants.data.items.filter((grant) => grant.status !== "ACTIVE") : [];
  return (
    <>
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="min-w-0 text-lg font-semibold break-words text-text-primary">{data.name}</h1>
        <Badge tone={status.tone}>{status.label}</Badge>
      </div>
      <Notice ok={ok} error={error} />

      <Section title="Firma">
        <Facts
          items={[
            ["Domeny", data.domains.length > 0 ? <Domains key="domains" domains={data.domains} /> : "Brak"],
            ["Aplikacje", productNames(data.products) || "Brak"],
            ["Czynne konta", data.activeAccounts],
            ["Założona", formatDate(data.createdAt)],
            ...(data.deletionScheduledAt ? [["Usunięcie danych", formatDate(data.deletionScheduledAt)] as const] : []),
            [
              "Rozliczenia",
              <Link key="billing" href={billingPath(organizationId)} className="underline underline-offset-2">
                Dane do faktury i faktury
              </Link>,
            ],
          ]}
        />
      </Section>

      <OwnerCard organization={data} />

      <section aria-labelledby="support-access" className="flex flex-col gap-4">
        <h2 id="support-access" className="font-semibold text-text-primary">
          Dostęp serwisowy
        </h2>
        {!grants.ok && <LoadFailed code={grants.code} />}
        {grants.ok && active.length === 0 && (
          <p className="max-w-prose text-sm text-text-secondary">
            Firma nie udziela teraz dostępu. Może to zrobić Owner w Portalu: Ustawienia, a potem Dostęp serwisowy.
          </p>
        )}
        {active.map((grant) => (
          <ActiveGrant key={grant.id} grant={grant} returnTo={path} />
        ))}
        {past.length > 0 && (
          <Section title="Wcześniejsze dostępy">
            <ul className="divide-y divide-border-primary text-sm">
              {past.map((grant) => (
                <li key={grant.id} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 py-2">
                  <div className="min-w-0">
                    <p className="text-text-primary">{grantTitle(grant)}</p>
                    <p className="text-xs text-text-tertiary">
                      Od {formatDateTime(grant.startsAt)} do {formatDateTime(grant.revokedAt ?? grant.expiresAt)}
                    </p>
                  </div>
                  <p className="text-xs text-text-secondary">{grantEnd(grant)}</p>
                </li>
              ))}
            </ul>
          </Section>
        )}
        {grants.ok && <Pagination path={path} continued={Boolean(cursor)} nextCursor={grants.data.nextCursor} />}
      </section>

      <Section title="Dostęp awaryjny">
        <details>
          <summary className="cursor-pointer text-sm text-text-secondary">
            Tylko przy ataku, awarii z utratą danych albo nakazie sądu
          </summary>
          <div className="flex flex-col gap-4 pt-4">
            <p className="max-w-prose text-sm text-text-secondary">
              Dostęp zacznie działać po zatwierdzeniu przez innego operatora, najwyżej na 24 godziny. Owner dostanie
              wtedy e-mail, a dziennik firmy pokaże powód i oba nazwiska.
            </p>
            <EmergencyRequestForm organizationId={organizationId} products={data.products} />
          </div>
        </details>
      </Section>
    </>
  );
}

const DOMAIN_STATUSES: Readonly<Record<AdminOrganizationDetails["domains"][number]["status"], string>> = {
  PENDING: "czeka na sprawdzenie",
  VERIFIED: "sprawdzona",
  FAILED: "nieudane sprawdzenie",
  REVOKED: "wycofana",
};

function Domains({ domains }: Pick<AdminOrganizationDetails, "domains">) {
  return (
    <ul>
      {domains.map(({ domain, status, isPrimary }) => (
        <li key={domain}>
          {domain}
          <span className="text-text-tertiary">, {isPrimary ? "główna" : DOMAIN_STATUSES[status]}</span>
        </li>
      ))}
    </ul>
  );
}

function OwnerCard({ organization }: { organization: AdminOrganizationDetails }) {
  const { owner } = organization;
  const block = owner && ownerMfaResetBlock({ status: organization.status, owner });
  return (
    <Section title="Owner">
      {!owner && <p className="text-sm text-text-tertiary">Firma nie ma teraz Ownera.</p>}
      {owner && (
        <>
          <Facts
            items={[
              ["Osoba", owner.name],
              ["E-mail", owner.email],
              ["Ostatnie logowanie", owner.lastLoginAt ? formatDateTime(owner.lastLoginAt) : "Jeszcze nie było"],
              ["Drugi składnik", owner.mfaEnabled ? "Włączony" : "Brak"],
            ]}
          />
          {block && <p className="text-sm text-text-tertiary">{block}</p>}
          {!block && (
            <details>
              <summary className="cursor-pointer text-sm text-text-secondary">Reset MFA Ownera</summary>
              <form
                method="post"
                action={`/api/organizations/${organization.id}/owner/mfa-reset`}
                className="flex flex-col gap-3 pt-4 sm:max-w-md"
              >
                <IdempotencyField />
                <input type="hidden" name="ownerAccountId" value={owner.accountId} />
                <p className="text-sm text-text-secondary">
                  Usuwa aplikację z kodami, kody zapasowe i klucze dostępu oraz kończy wszystkie sesje tej osoby.
                  Najpierw sprawdź jej tożsamość, na przykład oddzwaniając na numer z umowy.
                </p>
                <TextArea
                  name="identityCheck"
                  label="Jak sprawdzono tożsamość"
                  hint="Firma zobaczy ten opis w dzienniku. Bez numerów dokumentów i telefonów."
                  placeholder="np. Rozmowa telefoniczna na numer z umowy, potwierdzone ostatnie faktury"
                  rows={3}
                  required
                  minLength={OPERATOR_TEXT_MIN_LENGTH}
                  maxLength={OPERATOR_TEXT_MAX_LENGTH}
                />
                <Button type="submit" variant="danger" className="self-start">
                  Zresetuj MFA
                  <span className="sr-only">: {owner.name}</span>
                </Button>
              </form>
            </details>
          )}
        </>
      )}
    </Section>
  );
}
