import { isInvoiceFile } from "@/lib/billing";
import { isId } from "@/lib/ids";
import { ORGANIZATIONS_PATH, billingPath } from "@/lib/paths";
import { InvalidForm, formAction } from "@/server/form";

export const dynamic = "force-dynamic";

interface Context {
  params: Promise<{ organizationId: string; invoiceId: string; file: string }>;
}

/** Pobranie pliku faktury. Core wydaje adres ważny 5 minut, a panel tylko do niego przekierowuje. */
export const POST = async (request: Request, { params }: Context) => {
  const { organizationId, invoiceId, file } = await params;
  return formAction(isId(organizationId) ? billingPath(organizationId) : ORGANIZATIONS_PATH, async ({ core }) => {
    if (!isId(organizationId) || !isId(invoiceId) || !isInvoiceFile(file)) throw new InvalidForm("file");
    const download = await core.createInvoiceDownload({ path: { organizationId, invoiceId, file } });
    return { external: download.url };
  })(request);
};
