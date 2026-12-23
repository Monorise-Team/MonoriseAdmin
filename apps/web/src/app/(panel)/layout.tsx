import type { ReactNode } from "react";
import { PanelShell } from "@/components/PanelShell";
import { load, requirePageSession } from "@/server/page";

export const dynamic = "force-dynamic";

/** Najwięcej próśb liczonych na pasku; panel ma tylko pokazać, że coś czeka. */
const PENDING_LIMIT = 100;

/** Układ panelu z zalogowanym operatorem i liczbą próśb, które czekają na decyzję. */
export default async function PanelLayout({ children }: { children: ReactNode }) {
  const { session, core } = await requirePageSession();
  const pending = await load(() =>
    core.listEmergencyAccessRequests({ query: { pending: true, limit: PENDING_LIMIT } }),
  );
  return (
    <PanelShell operatorName={session.operator.name} pendingRequests={pending.ok ? pending.data.items.length : 0}>
      {children}
    </PanelShell>
  );
}
