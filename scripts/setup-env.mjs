#!/usr/bin/env node
/**
 * Ustawienia do pracy lokalnej:
 * - apps/web/.env.local: sekret sesji, adresy panelu, logowania operatorów i MonoriseCore oraz sekret klienta
 *   monorise-admin (z pliku, który zapisuje `pnpm operator client` w MonoriseCore).
 * Istniejących wartości nie zmienia: dopisuje tylko brakujące.
 */
import { randomBytes } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const root = join(import.meta.dirname, "..");
const secretsFile =
  process.env.OPERATOR_OAUTH_SECRETS_FILE ?? join(root, "../MonoriseCore/apps/operator-auth/.data/oauth-clients.json");
const hasSecretsFile = existsSync(secretsFile);
const clientSecret = hasSecretsFile ? (JSON.parse(readFileSync(secretsFile, "utf8"))["monorise-admin"] ?? "") : "";

function ensure(file, header, values) {
  const path = join(root, file);
  const current = existsSync(path) ? readFileSync(path, "utf8") : `${header}\n`;
  const present = new Set(current.split("\n").map((line) => line.split("=")[0]?.trim()));
  const added = Object.entries(values).filter(([key]) => !present.has(key));
  if (added.length) {
    const text = `${current.replace(/\n*$/, "\n")}${added.map(([key, value]) => `${key}=${value}`).join("\n")}\n`;
    writeFileSync(path, text, { mode: 0o600 });
  }
  console.log(added.length ? `${file}: dopisano ${added.map(([key]) => key).join(", ")}` : `${file}: bez zmian`);
}

ensure("apps/web/.env.local", "# Tylko lokalnie. Nigdy nie commituj tego pliku.", {
  ADMIN_SESSION_SECRET: randomBytes(32).toString("base64url"),
  ADMIN_APP_URL: "http://admin.localhost:3800",
  OPERATOR_AUTH_URL: "http://operators.localhost:3110",
  CORE_AUTH_URL: "http://localhost:3100",
  CORE_API_URL: "http://localhost:3200",
  ADMIN_OAUTH_CLIENT_ID: "monorise-admin",
  // Pusty sekret zostałby na stałe, więc dopisujemy go dopiero, gdy jest
  ...(clientSecret && { ADMIN_OAUTH_CLIENT_SECRET: clientSecret }),
});
if (!clientSecret) {
  console.log(
    `Brak sekretu klienta monorise-admin w ${secretsFile}.\n` +
      "Uruchom `pnpm operator client` w MonoriseCore, a potem jeszcze raz `pnpm setup:env`.\n" +
      "Jeśli repozytorium (albo git worktree) nie leży obok MonoriseCore, wskaż plik:\n" +
      "  OPERATOR_OAUTH_SECRETS_FILE=/sciezka/do/MonoriseCore/apps/operator-auth/.data/oauth-clients.json pnpm setup:env",
  );
}
