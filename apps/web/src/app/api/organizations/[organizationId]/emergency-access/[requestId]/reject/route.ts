import { idempotencyHeaders } from "@/lib/idempotency";
import { isId } from "@/lib/ids";
import { EMERGENCY_ACCESS_PATH } from "@/lib/paths";
import { InvalidForm, formAction } from "@/server/form";

export const dynamic = "force-dynamic";

interface Context {
  params: Promise<{ organizationId: string; requestId: string }>;
}

/** Odrzucenie prośby o dostęp awaryjny; może to zrobić także operator, który prosi. */
export const POST = async (request: Request, { params }: Context) => {
  const { organizationId, requestId } = await params;
  return formAction(EMERGENCY_ACCESS_PATH, async ({ core, form }) => {
    if (!isId(organizationId) || !isId(requestId)) throw new InvalidForm("requestId");
    await core.rejectEmergencyAccessRequest({ path: { organizationId, requestId }, headers: idempotencyHeaders(form) });
    return { ok: "emergency-rejected" };
  })(request);
};
