import { missingSettings } from "@/server/required-settings";

export const dynamic = "force-dynamic";

/**
 * Kontrola stanu dla load balancera i monitoringu. Brak wymaganego ustawienia daje błąd, więc wdrożenie z niepełnymi
 * ustawieniami nie przejmie ruchu; nazwy ustawień są tylko w logach. Core nie sprawdza: jego przerwa nie może wyłączyć
 * wszystkich serwerów naraz.
 */
export function GET(): Response {
  const missing = missingSettings();
  if (missing.length > 0) {
    console.error(`Brakuje ustawień serwera: ${missing.join(", ")}`);
    return Response.json({ status: "error" }, { status: 503 });
  }
  return Response.json({ status: "ok" });
}
