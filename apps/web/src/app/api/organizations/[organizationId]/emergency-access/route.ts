import { parseEmergencyForm } from "@/lib/emergency-access";
import { idempotencyHeaders } from "@/lib/idempotency";
import { isId } from "@/lib/ids";
import { ORGANIZATIONS_PATH, organizationPath } from "@/lib/paths";
import { InvalidForm, formAction } from "@/server/form";

export const dynamic = "force-dynamic";

/** Prośba o dostęp awaryjny (ADR-0119). Zadziała dopiero po zatwierdzeniu przez innego operatora. */
export const POST = async (request: Request, { params }: { params: Promise<{ organizationId: string }> }) => {
  const { organizationId } = await params;
  const path = isId(organizationId) ? organizationPath(organizationId) : ORGANIZATIONS_PATH;
  return formAction(path, async ({ core, form }) => {
    if (!isId(organizationId)) throw new InvalidForm("organizationId");
    const body = parseEmergencyForm(form);
    if (typeof body === "string") throw new InvalidForm("emergencyAccess", body);
    await core.createEmergencyAccessRequest({
      path: { organizationId },
      body,
      headers: idempotencyHeaders(form),
    });
    return { ok: "emergency-requested" };
  })(request);
};
