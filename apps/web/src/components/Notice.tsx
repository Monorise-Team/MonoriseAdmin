import { Banner } from "@monorise-team/ui";
import { cookies } from "next/headers";
import { errorMessage, okMessage } from "@/lib/messages";
import { ERROR_DETAIL_COOKIE } from "@/server/form";

/** Powód odmowy z Core zapisany przy przekierowaniu (tylko gdy w adresie jest `?error=`). */
async function errorDetail(): Promise<string | undefined> {
  const raw = (await cookies()).get(ERROR_DETAIL_COOKIE)?.value;
  if (!raw) return undefined;
  try {
    return decodeURIComponent(raw).slice(0, 300);
  } catch {
    return undefined;
  }
}

/** Komunikat po akcji formularza z `?ok=` albo `?error=` (działa bez JavaScriptu). */
export async function Notice({ ok, error }: { ok?: string | undefined; error?: string | undefined }) {
  const message = error ? ((await errorDetail()) ?? errorMessage(error)) : okMessage(ok);
  return message ? <Banner tone={error ? "danger" : "success"} message={message} /> : null;
}

/** Fragment strony, którego nie udało się wczytać. */
export function LoadFailed({ code }: { code: string }) {
  return <p className="text-sm text-text-tertiary">{errorMessage(code)}</p>;
}
