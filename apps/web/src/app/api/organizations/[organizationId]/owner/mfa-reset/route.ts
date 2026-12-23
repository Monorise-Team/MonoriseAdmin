import { OPERATOR_TEXT_MIN_LENGTH, parseOperatorText } from "@/lib/emergency-access";
import { idempotencyHeaders } from "@/lib/idempotency";
import { isId } from "@/lib/ids";
import { ORGANIZATIONS_PATH, organizationPath } from "@/lib/paths";
import { InvalidForm, formAction, required } from "@/server/form";

export const dynamic = "force-dynamic";

/**
 * Reset MFA Ownera po sprawdzeniu tożsamości (ADR-0119). Formularz podaje konto, które operator sprawdził: jeśli Owner
 * zmienił się w międzyczasie, Core odmówi.
 */
export const POST = async (request: Request, { params }: { params: Promise<{ organizationId: string }> }) => {
  const { organizationId } = await params;
  const path = isId(organizationId) ? organizationPath(organizationId) : ORGANIZATIONS_PATH;
  return formAction(path, async ({ core, form }) => {
    if (!isId(organizationId)) throw new InvalidForm("organizationId");
    const ownerAccountId = required(form, "ownerAccountId");
    if (!isId(ownerAccountId)) throw new InvalidForm("ownerAccountId");
    const identityCheck = parseOperatorText(form.get("identityCheck"));
    if (!identityCheck) {
      const detail = `Opisz, jak sprawdzono tożsamość, co najmniej ${OPERATOR_TEXT_MIN_LENGTH} znaków.`;
      throw new InvalidForm("identityCheck", detail);
    }
    await core.resetOwnerMfa({
      path: { organizationId },
      body: { ownerAccountId, identityCheck },
      headers: idempotencyHeaders(form),
    });
    return { ok: "owner-mfa-reset" };
  })(request);
};
