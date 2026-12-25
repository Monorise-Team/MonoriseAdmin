import { readInvoiceFiles } from "@/lib/billing";
import { isId } from "@/lib/ids";
import { ORGANIZATIONS_PATH, billingPath } from "@/lib/paths";
import { InvalidForm, formAction } from "@/server/form";

export const dynamic = "force-dynamic";

/** Dodaje fakturę z trzech plików (ADR-0127). Powtórzoną zatrzyma w Core numer KSeF. */
export const POST = async (request: Request, { params }: { params: Promise<{ organizationId: string }> }) => {
  const { organizationId } = await params;
  return formAction(isId(organizationId) ? billingPath(organizationId) : ORGANIZATIONS_PATH, async ({ core, form }) => {
    if (!isId(organizationId)) throw new InvalidForm("organizationId");
    const body = await readInvoiceFiles(form);
    if (typeof body === "string") throw new InvalidForm("files", body);
    await core.addInvoice({ path: { organizationId }, body });
    return { ok: "invoice-added" };
  })(request);
};
