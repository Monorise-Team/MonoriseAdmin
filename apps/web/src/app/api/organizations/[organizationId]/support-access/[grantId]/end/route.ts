import { isId } from "@/lib/ids";
import { SUPPORT_ACCESS_PATH } from "@/lib/paths";
import { InvalidForm, formAction } from "@/server/form";

export const dynamic = "force-dynamic";

interface Context {
  params: Promise<{ organizationId: string; grantId: string }>;
}

/** Zakończenie dostępu przed czasem, gdy sprawa jest załatwiona (zgoda Ownera albo dostęp awaryjny). */
export const POST = async (request: Request, { params }: Context) => {
  const { organizationId, grantId } = await params;
  return formAction(SUPPORT_ACCESS_PATH, async ({ core }) => {
    if (!isId(organizationId) || !isId(grantId)) throw new InvalidForm("grantId");
    await core.endSupportAccess({ path: { organizationId, grantId } });
    return { ok: "support-access-ended" };
  })(request);
};
