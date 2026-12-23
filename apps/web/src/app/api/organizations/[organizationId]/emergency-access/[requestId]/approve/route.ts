import { idempotencyHeaders } from "@/lib/idempotency";
import { isId } from "@/lib/ids";
import { EMERGENCY_ACCESS_PATH } from "@/lib/paths";
import { InvalidForm, formAction } from "@/server/form";

export const dynamic = "force-dynamic";

interface Context {
  params: Promise<{ organizationId: string; requestId: string }>;
}

/** Zatwierdzenie dostępu awaryjnego. Core pilnuje, żeby zrobił to inny operator niż ten, który prosi. */
export const POST = async (request: Request, { params }: Context) => {
  const { organizationId, requestId } = await params;
  return formAction(EMERGENCY_ACCESS_PATH, async ({ core, form }) => {
    if (!isId(organizationId) || !isId(requestId)) throw new InvalidForm("requestId");
    await core.approveEmergencyAccessRequest({
      path: { organizationId, requestId },
      headers: idempotencyHeaders(form),
    });
    return { ok: "emergency-approved" };
  })(request);
};
