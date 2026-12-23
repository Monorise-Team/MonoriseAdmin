import type { AdminSupportAccessGrant } from "@monorise-team/sdk/admin";
import { productNames } from "./format";

export type { AdminSupportAccessGrant };

export const isEmergency = (grant: Pick<AdminSupportAccessGrant, "kind">): boolean => grant.kind === "EMERGENCY";

/** Skąd jest dostęp: osoba z firmy albo dwóch operatorów przy dostępie awaryjnym. */
export function grantSource(grant: Pick<AdminSupportAccessGrant, "grantedBy" | "emergency">): string {
  if (grant.emergency) {
    return `Dostęp awaryjny: prośba ${grant.emergency.requestedBy}, zgoda ${grant.emergency.approvedBy}`;
  }
  return `Zgoda Ownera: ${grant.grantedBy?.name ?? "osoba już spoza firmy"}`;
}

/** Jak skończył się wcześniejszy dostęp. */
export function grantEnd(grant: Pick<AdminSupportAccessGrant, "status" | "revokedByOperator">): string {
  if (grant.status === "EXPIRED") return "Wygasł";
  if (grant.status === "ACTIVE") return "Działa";
  return grant.revokedByOperator ? `Zakończony przez operatora: ${grant.revokedByOperator}` : "Odwołany przez firmę";
}

export const grantTitle = (grant: Pick<AdminSupportAccessGrant, "products">): string => productNames(grant.products);
