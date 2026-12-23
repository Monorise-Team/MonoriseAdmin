import { isId } from "@/lib/ids";
import { SUPPORT_ACCESS_PATH } from "@/lib/paths";
import { InvalidForm, field, formAction, required } from "@/server/form";
import { supportEntryResponse } from "@/server/support-entry";

export const dynamic = "force-dynamic";

interface Context {
  params: Promise<{ organizationId: string; grantId: string }>;
}

/** Wejście do aplikacji firmy w trybie wsparcia (ADR-0119): nowy bilet przy każdym kliknięciu, bez ponawiania. */
export const POST = async (request: Request, { params }: Context) => {
  const { organizationId, grantId } = await params;
  return formAction(SUPPORT_ACCESS_PATH, async ({ core, form }) => {
    if (!isId(organizationId) || !isId(grantId)) throw new InvalidForm("grantId");
    const product = required(form, "product");
    const { ticket } = await core.createSupportAccessEntry({ path: { organizationId, grantId }, body: { product } });
    return supportEntryResponse({ ticket, productName: field(form, "productName") ?? product });
  })(request);
};
