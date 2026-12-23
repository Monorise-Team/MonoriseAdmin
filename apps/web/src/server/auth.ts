import "server-only";
import { createOperatorAuth, type OperatorAuth } from "@monorise-team/auth/operator";
import { config } from "./config";

let instance: OperatorAuth | undefined;

/**
 * Logowanie operatora kluczem dostępu (ADR-0025). Panel nie ma bazy, więc sesja i tokeny są w zaszyfrowanym
 * ciasteczku HttpOnly (ADR-0098). Tworzone przy pierwszym użyciu, żeby build działał bez sekretów.
 */
export function getAuth(): OperatorAuth {
  instance ??= createOperatorAuth({
    issuer: config.operatorAuthUrl,
    clientId: config.oauthClientId,
    clientSecret: config.oauthClientSecret,
    appUrl: config.appUrl,
    audience: config.coreAdminAudience,
    secret: config.sessionSecrets,
    errorPath: "/signed-out",
    afterSignOut: "/signed-out",
  });
  return instance;
}
