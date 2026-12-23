import "server-only";
import type { OperatorSession } from "@monorise-team/auth/operator";
import { createCoreAdminClient, type CoreAdminClient } from "@monorise-team/sdk/admin";
import { config } from "./config";

/** Klient wejścia administracyjnego Core z tokenem zalogowanego operatora. */
export function coreFor(session: OperatorSession): CoreAdminClient {
  return createCoreAdminClient({
    baseUrl: config.coreApiUrl,
    getAccessToken: () => session.accessToken(),
    retry: { attempts: 3, baseDelayMs: 200, maxDelayMs: 2000 },
  });
}
