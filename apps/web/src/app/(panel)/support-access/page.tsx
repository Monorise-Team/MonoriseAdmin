import { EmptyState } from "@monorise-team/ui";
import { LifeBuoy } from "lucide-react";
import { ActiveGrant } from "@/components/ActiveGrant";
import { LoadFailed, Notice } from "@/components/Notice";
import { Pagination } from "@/components/Pagination";
import { SUPPORT_ACCESS_PATH } from "@/lib/paths";
import { load, requirePageSession } from "@/server/page";

interface Props {
  searchParams: Promise<{ cursor?: string; ok?: string; error?: string }>;
}

/** Czynne dostępy ze wszystkich firm: zgody Ownerów i dostęp awaryjny (ADR-0119). */
export default async function SupportAccessPage({ searchParams }: Props) {
  const { cursor, ok, error } = await searchParams;
  const { core } = await requirePageSession();
  const grants = await load(() => core.listActiveSupportAccess({ query: { ...(cursor && { cursor }) } }));
  return (
    <>
      <div className="flex flex-col gap-1">
        <h1 className="text-lg font-semibold text-text-primary">Dostęp serwisowy</h1>
        <p className="max-w-prose text-sm text-text-secondary">
          Aplikacje otwierają się tylko do odczytu, bez danych wrażliwych. Każde wejście widzi firma w swoim dzienniku.
        </p>
      </div>
      <Notice ok={ok} error={error} />
      {!grants.ok && <LoadFailed code={grants.code} />}
      {grants.ok && grants.data.items.length === 0 && (
        <EmptyState
          icon={<LifeBuoy />}
          title="Żadna firma nie udziela teraz dostępu"
          description="Owner robi to w Portalu: Ustawienia, a potem Dostęp serwisowy."
        />
      )}
      {grants.ok &&
        grants.data.items.map((grant) => (
          <ActiveGrant key={grant.id} grant={grant} returnTo={SUPPORT_ACCESS_PATH} showOrganization />
        ))}
      {grants.ok && (
        <Pagination path={SUPPORT_ACCESS_PATH} continued={Boolean(cursor)} nextCursor={grants.data.nextCursor} />
      )}
    </>
  );
}
