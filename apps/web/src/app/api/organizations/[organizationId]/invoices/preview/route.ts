import { readInvoiceFiles } from "@/lib/billing";
import { isId } from "@/lib/ids";
import { ORGANIZATIONS_PATH, billingPath } from "@/lib/paths";
import { InvalidForm, formAction, json } from "@/server/form";

export const dynamic = "force-dynamic";

/** Dane odczytane z plików faktury, zanim operator ją doda; niczego nie zapisuje. */
export const POST = async (request: Request, { params }: { params: Promise<{ organizationId: string }> }) => {
  const { organizationId } = await params;
  return formAction(isId(organizationId) ? billingPath(organizationId) : ORGANIZATIONS_PATH, async ({ core, form }) => {
    if (!isId(organizationId)) throw new InvalidForm("organizationId");
    const body = await readInvoiceFiles(form);
    if (typeof body === "string") throw new InvalidForm("files", body);
    return json({ ok: true, invoice: await core.previewInvoice({ path: { organizationId }, body }) });
  })(request);
};
