import { describe, expect, it } from "vitest";
import { parseEmergencyForm, parseOperatorText } from "@/lib/emergency-access";
import { count, formatAmount, formatDay, today } from "@/lib/format";
import { errorMessage, formatCoreErrorDetail, okMessage } from "@/lib/messages";
import { ownerMfaResetBlock, parseSearch } from "@/lib/organizations";
import { listHref, returnPath } from "@/lib/paths";
import { grantEnd, grantSource } from "@/lib/support-access";

const ACME = "01936f4e-8a1b-7c3d-9e2f-000000000002";

const form = (entries: readonly (readonly [string, string])[]) => {
  const data = new FormData();
  for (const [name, value] of entries) data.append(name, value);
  return data;
};

describe("returnPath", () => {
  it("przyjmuje tylko znane strony panelu", () => {
    expect(returnPath("/support-access")).toBe("/support-access");
    expect(returnPath("/emergency-access")).toBe("/emergency-access");
    expect(returnPath("/retained-invoices")).toBe("/retained-invoices");
    expect(returnPath(`/organizations/${ACME}`)).toBe(`/organizations/${ACME}`);
    expect(returnPath(`/organizations/${ACME}/billing`)).toBe(`/organizations/${ACME}/billing`);
  });

  it.each([
    "https://zly.example",
    "//zly.example",
    "/api/auth/sign-out",
    "/organizations/abc",
    `/organizations/${ACME}/x`,
    `/organizations/${ACME}/billing/x`,
    "/organizations/abc/billing",
    null,
  ])("odrzuca %s", (value) => {
    expect(returnPath(value)).toBeUndefined();
  });
});

describe("kwoty i dni faktury", () => {
  it("dzieli grosze i zostawia minus korekty", () => {
    expect(formatAmount(123_000, "PLN").replace(/\s/g, " ")).toBe("1230,00 zł");
    expect(formatAmount(-24_600, "PLN").replace(/\s/g, " ")).toBe("-246,00 zł");
    expect(formatAmount(50, "EUR").replace(/\s/g, " ")).toBe("0,50 €");
  });

  it("nie przesuwa dnia i liczy dzisiejszą datę w Polsce", () => {
    expect(formatDay("2026-12-31")).toBe("31 grudnia 2026");
    expect(today(new Date("2026-12-25T23:30:00.000Z"))).toBe("2026-12-26");
  });
});

describe("listHref", () => {
  it("pomija puste filtry i koduje tekst", () => {
    expect(listHref("/", { q: undefined, cursor: "" })).toBe("/");
    expect(listHref("/", { q: "acme & syn", cursor: "abc" })).toBe("/?q=acme+%26+syn&cursor=abc");
  });
});

describe("prośba o dostęp awaryjny", () => {
  const valid = [
    ["products", "timotime"],
    ["durationHours", "4"],
    ["reason", "Awaria bazy, znikają wpisy"],
  ] as const;

  it("czyta poprawny formularz i usuwa powtórzone aplikacje", () => {
    expect(parseEmergencyForm(form([...valid, ["products", "timotime"], ["products", "hirahr"]]))).toEqual({
      products: ["timotime", "hirahr"],
      durationHours: 4,
      reason: "Awaria bazy, znikają wpisy",
    });
  });

  it.each([
    ["bez aplikacji", valid.slice(1), "Wybierz co najmniej jedną aplikację."],
    ["czas spoza listy", [valid[0], ["durationHours", "48"], valid[2]], "Wybierz czas z listy."],
    ["za krótki powód", [valid[0], valid[1], ["reason", "awaria"]], "Opisz powód, co najmniej 10 znaków."],
  ] as const)("odrzuca: %s", (_, entries, message) => {
    expect(parseEmergencyForm(form(entries))).toBe(message);
  });

  it("liczy nowy wiersz z przeglądarki jako jeden znak, tak jak limit pola", () => {
    const lines = Array.from({ length: 250 }, () => "a");
    expect(parseOperatorText(lines.join("\r\n"))).toHaveLength(499);
    expect(parseOperatorText("a".repeat(501))).toBeUndefined();
  });
});

describe("ownerMfaResetBlock", () => {
  const owner = { status: "ACTIVE", mfaEnabled: true } as const;

  it("pozwala przy czynnym koncie z drugim składnikiem, także po końcu umowy", () => {
    expect(ownerMfaResetBlock({ status: "ACTIVE", owner })).toBeNull();
    expect(ownerMfaResetBlock({ status: "OFFBOARDING", owner })).toBeNull();
  });

  it("wyjaśnia, dlaczego resetu teraz nie ma", () => {
    expect(ownerMfaResetBlock({ status: "ACTIVE", owner: { ...owner, mfaEnabled: false } })).toMatch(/nie ma jeszcze/);
    expect(ownerMfaResetBlock({ status: "ACTIVE", owner: { ...owner, status: "DEACTIVATED" } })).toMatch(/nie jest/);
    expect(ownerMfaResetBlock({ status: "SUSPENDED", owner })).toMatch(/wstrzymana/);
  });
});

describe("opis dostępu", () => {
  it("odróżnia zgodę Ownera od dostępu awaryjnego", () => {
    const grantedBy = { accountId: ACME, name: "Anna Nowak" };
    expect(grantSource({ grantedBy, emergency: null })).toBe("Zgoda Ownera: Anna Nowak");
    expect(grantSource({ grantedBy: { ...grantedBy, name: null }, emergency: null })).toMatch(/spoza firmy/);
    expect(grantSource({ grantedBy: null, emergency: { requestedBy: "Jan", approvedBy: "Ewa" } })).toBe(
      "Dostęp awaryjny: prośba Jan, zgoda Ewa",
    );
  });

  it("mówi, kto zakończył dostęp", () => {
    expect(grantEnd({ status: "EXPIRED", revokedByOperator: null })).toBe("Wygasł");
    expect(grantEnd({ status: "REVOKED", revokedByOperator: null })).toBe("Odwołany przez firmę");
    expect(grantEnd({ status: "REVOKED", revokedByOperator: "Ewa" })).toBe("Zakończony przez operatora: Ewa");
  });
});

describe("komunikaty", () => {
  it("nie pokazuje nieznanych kodów z adresu", () => {
    expect(okMessage("cokolwiek")).toBeUndefined();
    expect(okMessage("constructor")).toBeUndefined();
    expect(errorMessage("constructor")).toBe(errorMessage("INTERNAL"));
    expect(errorMessage(undefined)).toBeUndefined();
  });

  it("podaje szczegóły pól po polsku, a bez nich główny powód", () => {
    const details = [{ field: "reason", message: "za krótki" }, { message: "inny powód" }];
    expect(formatCoreErrorDetail({ message: "Błąd", details })).toBe("Powód: za krótki; inny powód");
    expect(formatCoreErrorDetail({ message: "Zgoda już nie działa" })).toBe("Zgoda już nie działa");
  });
});

describe("drobne teksty", () => {
  it("odmienia rzeczowniki", () => {
    const hours = (value: number) => count(value, "godzina", "godziny", "godzin");
    expect([1, 2, 5, 12, 22].map(hours)).toEqual(["1 godzina", "2 godziny", "5 godzin", "12 godzin", "22 godziny"]);
  });

  it("przycina wyszukiwany tekst", () => {
    expect(parseSearch("  acme ")).toBe("acme");
    expect(parseSearch("   ")).toBeUndefined();
    expect(parseSearch("a".repeat(150))).toHaveLength(100);
  });
});
