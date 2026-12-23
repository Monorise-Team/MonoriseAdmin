import "server-only";
import { randomBytes } from "node:crypto";
import { config } from "./config";

const escapeHtml = (value: string) => value.replace(/[&<>"']/g, (char) => `&#${char.charCodeAt(0)};`);

/**
 * Strona, która oddaje jednorazowy bilet logowaniu Core formularzem `POST` (ADR-0119). Bilet jest tylko w ukrytym polu:
 * nie trafia do adresu, historii ani dziennika serwera. Formularz wysyła się sam, a bez JavaScriptu zostaje przycisk.
 * To zwykły HTML, a nie strona Next.js, bo strony nie odpowiadają na `POST`.
 */
export function supportEntryResponse({ ticket, productName }: { ticket: string; productName: string }): Response {
  const nonce = randomBytes(16).toString("base64");
  const action = new URL("/support/enter", config.coreAuthUrl);
  const name = escapeHtml(productName);
  const html = `<!doctype html>
<html lang="pl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<title>Tryb wsparcia: ${name}</title>
<style nonce="${nonce}">
:root { color-scheme: dark light; }
body { display: grid; min-height: 100dvh; margin: 0; place-items: center; font: 15px/1.5 system-ui, sans-serif; }
form { max-width: 26rem; padding: 1.5rem; }
button { padding: 0.5rem 1rem; font: inherit; }
</style>
</head>
<body>
<form method="post" action="${escapeHtml(action.toString())}">
<input type="hidden" name="ticket" value="${escapeHtml(ticket)}">
<p>Otwieramy ${name} w trybie wsparcia. Jeśli nic się nie dzieje, użyj przycisku w ciągu minuty.</p>
<button type="submit">Otwórz ${name}</button>
</form>
<script nonce="${nonce}">document.forms[0].submit();</script>
</body>
</html>
`;
  return new Response(html, {
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "no-store",
      // Bez `form-action`: przeglądarka sprawdza nim też przekierowanie z Core do aplikacji i by je zablokowała
      "Content-Security-Policy": [
        "default-src 'none'",
        `script-src 'nonce-${nonce}'`,
        `style-src 'nonce-${nonce}'`,
        "base-uri 'none'",
        "frame-ancestors 'none'",
      ].join("; "),
    },
  });
}
