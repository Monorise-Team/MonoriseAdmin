import { isId } from "@/lib/ids";
import { ORGANIZATIONS_PATH, billingPath } from "@/lib/paths";
import { InvalidForm, field, formAction } from "@/server/form";

export const dynamic = "force-dynamic";

interface Context {
  params: Promise<{ organizationId: string; invoiceId: string }>;
}

/** Data wpłaty z wyciągu bankowego; puste pole cofa oznaczenie wpłaty. */
export const POST = async (request: Request, { params }: Context) => {
  const { organizationId, invoiceId } = await params;
  return formAction(isId(organizationId) ? billingPath(organizationId) : ORGANIZATIONS_PATH, async ({ core, form }) => {
    if (!isId(organizationId) || !isId(invoiceId)) throw new InvalidForm("invoiceId");
    const paidDate = field(form, "paidDate") ?? null;
    if (paidDate === null && field(form, "revert") !== "1") throw new InvalidForm("paidDate", "Podaj datę wpłaty.");
    await core.updateInvoicePayment({ path: { organizationId, invoiceId }, body: { paidDate } });
    return { ok: paidDate === null ? "invoice-payment-reverted" : "invoice-paid" };
  })(request);
};
