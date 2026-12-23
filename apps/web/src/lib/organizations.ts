import type { BadgeTone } from "@monorise-team/ui";
import type { AdminOrganizationDetails, AdminOrganizationStatus } from "@monorise-team/sdk/admin";

export const SEARCH_MAX_LENGTH = 100;

/** Tekst z pola wyszukiwania w granicach, które przyjmuje Core. */
export const parseSearch = (value: string | undefined): string | undefined =>
  value?.trim().slice(0, SEARCH_MAX_LENGTH).trim() || undefined;

export const ORGANIZATION_STATUSES: Readonly<
  Record<AdminOrganizationStatus, { readonly label: string; readonly tone: BadgeTone }>
> = {
  ACTIVE: { label: "Czynna", tone: "success" },
  PENDING_VERIFICATION: { label: "Czeka na domenę", tone: "warning" },
  SUSPENDED: { label: "Wstrzymana", tone: "danger" },
  OFFBOARDING: { label: "Po umowie", tone: "warning" },
  DELETED: { label: "Usunięta", tone: "neutral" },
};

type Owner = NonNullable<AdminOrganizationDetails["owner"]>;

/** Dlaczego nie da się teraz zresetować MFA Ownera; `null` oznacza, że można. Ostatecznie decyduje Core. */
export function ownerMfaResetBlock(
  organization: Pick<AdminOrganizationDetails, "status"> & { readonly owner: Pick<Owner, "status" | "mfaEnabled"> },
): string | null {
  if (organization.owner.status !== "ACTIVE") return "Konto Ownera nie jest czynne, więc nie ma czego resetować.";
  if (!organization.owner.mfaEnabled) return "Owner nie ma jeszcze drugiego składnika logowania.";
  if (organization.status === "SUSPENDED" || organization.status === "DELETED") {
    return "Firma jest wstrzymana albo usunięta, więc Core nie wyśle Ownerowi e-maila i odmówi resetu.";
  }
  return null;
}
