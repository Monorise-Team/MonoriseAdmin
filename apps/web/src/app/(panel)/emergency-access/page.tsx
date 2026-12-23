import { Badge, Button, EmptyState } from "@monorise-team/ui";
import type { EmergencyAccessRequest } from "@monorise-team/sdk/admin";
import { Siren } from "lucide-react";
import Link from "next/link";
import { Facts } from "@/components/Facts";
import { IdempotencyField } from "@/components/IdempotencyField";
import { LoadFailed, Notice } from "@/components/Notice";
import { Pagination } from "@/components/Pagination";
import { Section } from "@/components/Section";
import { EMERGENCY_STATUSES } from "@/lib/emergency-access";
import { count, formatDateTime, productNames } from "@/lib/format";
import { EMERGENCY_ACCESS_PATH, organizationPath } from "@/lib/paths";
import { load, requirePageSession } from "@/server/page";

interface Props {
  searchParams: Promise<{ cursor?: string; ok?: string; error?: string }>;
}

/** Prośby o dostęp awaryjny ze wszystkich firm: decyzja innego operatora i historia (ADR-0119). */
export default async function EmergencyAccessPage({ searchParams }: Props) {
  const { cursor, ok, error } = await searchParams;
  const { session, core } = await requirePageSession();
  const requests = await load(() => core.listEmergencyAccessRequests({ query: { ...(cursor && { cursor }) } }));
  return (
    <>
      <div className="flex flex-col gap-1">
        <h1 className="text-lg font-semibold text-text-primary">Dostęp awaryjny</h1>
        <p className="max-w-prose text-sm text-text-secondary">
          Bez zgody firmy, tylko przy ataku, awarii z utratą danych albo nakazie sądu. Prośbę zakładasz na stronie
          firmy, a zatwierdza ją inny operator.
        </p>
      </div>
      <Notice ok={ok} error={error} />
      {!requests.ok && <LoadFailed code={requests.code} />}
      {requests.ok && requests.data.items.length === 0 && <EmptyState icon={<Siren />} title="Nie ma żadnych próśb" />}
      {requests.ok &&
        requests.data.items.map((request) => (
          <RequestCard key={request.id} request={request} operatorId={session.operator.id} />
        ))}
      {requests.ok && (
        <Pagination path={EMERGENCY_ACCESS_PATH} continued={Boolean(cursor)} nextCursor={requests.data.nextCursor} />
      )}
    </>
  );
}

function RequestCard({ request, operatorId }: { request: EmergencyAccessRequest; operatorId: string }) {
  const status = EMERGENCY_STATUSES[request.status];
  const base = `/api/organizations/${request.organization.id}/emergency-access/${request.id}`;
  const own = request.requestedBy.operatorId === operatorId;
  return (
    <Section
      title={
        <Link href={organizationPath(request.organization.id)} className="underline-offset-2 hover:underline">
          {request.organization.name}
        </Link>
      }
      badge={
        <Badge tone={status.tone} className="shrink-0">
          {status.label}
        </Badge>
      }
    >
      <Facts
        items={[
          ["Aplikacje", productNames(request.products)],
          ["Jak długo", count(request.durationHours, "godzina", "godziny", "godzin")],
          ["Powód", request.reason],
          ["Prosi", `${request.requestedBy.name}, ${formatDateTime(request.createdAt)}`],
          ...(request.status === "PENDING" ? [["Czeka do", formatDateTime(request.expiresAt)] as const] : []),
          ...(request.decidedBy && request.decidedAt
            ? [["Decyzja", `${request.decidedBy.name}, ${formatDateTime(request.decidedAt)}`] as const]
            : []),
        ]}
      />
      {request.status === "PENDING" && (
        <div className="flex flex-wrap items-center gap-2">
          {own ? (
            <p className="text-sm text-text-tertiary">Tę prośbę musi zatwierdzić inny operator.</p>
          ) : (
            <form method="post" action={`${base}/approve`}>
              <IdempotencyField />
              <Button type="submit" variant="danger" size="sm">
                Zatwierdź dostęp
                <span className="sr-only">: {request.organization.name}</span>
              </Button>
            </form>
          )}
          <form method="post" action={`${base}/reject`}>
            <IdempotencyField />
            <Button type="submit" variant="ghost" size="sm">
              {own ? "Wycofaj prośbę" : "Odrzuć"}
              <span className="sr-only">: {request.organization.name}</span>
            </Button>
          </form>
        </div>
      )}
    </Section>
  );
}
