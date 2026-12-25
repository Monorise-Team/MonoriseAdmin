import { isId } from "@/lib/ids";
import { ORGANIZATIONS_PATH, billingPath } from "@/lib/paths";
import { InvalidForm, field, formAction } from "@/server/form";

export const dynamic = "force-dynamic";

/** Dane do faktury wpisane przez zespół Monorise, np. z umowy (ADR-0127). NIP i numer VAT UE sprawdza Core. */
export const POST = async (request: Request, { params }: { params: Promise<{ organizationId: string }> }) => {
  const { organizationId } = await params;
  return formAction(isId(organizationId) ? billingPath(organizationId) : ORGANIZATIONS_PATH, async ({ core, form }) => {
    if (!isId(organizationId)) throw new InvalidForm("organizationId");
    const text = (name: string) => field(form, name) ?? "";
    await core.updateBillingProfile({
      path: { organizationId },
      body: {
        legalName: text("legalName"),
        taxId: text("taxId"),
        addressLine1: text("addressLine1"),
        addressLine2: field(form, "addressLine2") ?? null,
        postalCode: text("postalCode"),
        city: text("city"),
        countryCode: text("countryCode"),
        invoiceEmail: text("invoiceEmail"),
      },
    });
    return { ok: "billing-profile-saved" };
  })(request);
};
