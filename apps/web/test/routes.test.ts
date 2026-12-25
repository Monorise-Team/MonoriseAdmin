import { AuthError } from "@monorise-team/auth";
import type { OperatorSession } from "@monorise-team/auth/operator";
import { CORE_ADMIN_OPERATIONS } from "@monorise-team/sdk/admin";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ERROR_DETAIL_COOKIE } from "@/server/form";

vi.mock("server-only", () => ({}));

const ORG = "01936f4e-8a1b-7c3d-9e2f-000000000002";
const GRANT = "01936f4e-8a1b-7c3d-9e2f-000000000005";
const REQUEST = "01936f4e-8a1b-7c3d-9e2f-000000000006";
const OWNER = "01936f4e-8a1b-7c3d-9e2f-000000000007";
const INVOICE = "01936f4e-8a1b-7c3d-9e2f-000000000008";
const APP = "http://admin.localhost:3800";
const CORE = "http://localhost:3200/core/admin/v1";

const session: OperatorSession = {
  operator: { id: "01936f4e-8a1b-7c3d-9e2f-000000000001", name: "Jan Operator", email: "jan@monorise.test" },
  expiresAt: new Date("2027-01-01T00:00:00.000Z"),
  accessToken: async () => "token-operatora",
  setCookies: [],
};
const auth: { failure: Error | null } = { failure: null };

vi.mock("@/server/auth", () => ({
  getAuth: () => ({
    withAuth: async (
      request: Request,
      handler: (session: OperatorSession) => Promise<Response>,
      options: { onError: (error: unknown, request: Request) => Response },
    ) => {
      try {
        if (auth.failure) throw auth.failure;
        return await handler(session);
      } catch (error) {
        return options.onError(error, request);
      }
    },
  }),
}));

import { POST as saveBillingProfile } from "@/app/api/organizations/[organizationId]/billing-profile/route";
import { POST as approve } from "@/app/api/organizations/[organizationId]/emergency-access/[requestId]/approve/route";
import { POST as reject } from "@/app/api/organizations/[organizationId]/emergency-access/[requestId]/reject/route";
import { POST as requestEmergency } from "@/app/api/organizations/[organizationId]/emergency-access/route";
import { POST as downloadInvoice } from "@/app/api/organizations/[organizationId]/invoices/[invoiceId]/files/[file]/route";
import { POST as updatePayment } from "@/app/api/organizations/[organizationId]/invoices/[invoiceId]/payment/route";
import { POST as previewInvoice } from "@/app/api/organizations/[organizationId]/invoices/preview/route";
import { POST as addInvoice } from "@/app/api/organizations/[organizationId]/invoices/route";
import { POST as resetMfa } from "@/app/api/organizations/[organizationId]/owner/mfa-reset/route";
import { POST as end } from "@/app/api/organizations/[organizationId]/support-access/[grantId]/end/route";
import { POST as enter } from "@/app/api/organizations/[organizationId]/support-access/[grantId]/enter/route";

/** Core w teście: zapisuje żądania i oddaje kolejne odpowiedzi. */
const core = vi.fn<(request: Request) => Response>();

beforeEach(() => {
  auth.failure = null;
  core.mockReset();
  vi.stubGlobal("fetch", async (input: RequestInfo | URL, init?: RequestInit) => core(new Request(input, init)));
});
afterEach(() => vi.unstubAllGlobals());

const meta = { requestId: "req-1" };
const data = (body: unknown, status = 200) => Response.json({ data: body, meta, error: null }, { status });
const failure = (status: number, code: string, message: string) =>
  Response.json({ data: null, meta, error: { code, message, details: [] } }, { status });

const post = (fields: Record<string, string> = {}) =>
  new Request(`${APP}/api/test`, { method: "POST", body: new URLSearchParams(fields) });
const params = <T extends object>(value: T) => ({ params: Promise.resolve(value) });
const location = (response: Response) => response.headers.get("location")?.replace(APP, "");
const detail = (response: Response) =>
  decodeURIComponent(
    new RegExp(`${ERROR_DETAIL_COOKIE}=([^;]*)`).exec(response.headers.get("set-cookie") ?? "")?.[1] ?? "",
  );
const sent = async (index = 0) => {
  const request = core.mock.calls[index]![0];
  const text = await request.text();
  return {
    call: `${request.method} ${request.url.replace(CORE, "")}`,
    authorization: request.headers.get("authorization"),
    key: request.headers.get("idempotency-key"),
    body: text ? (JSON.parse(text) as unknown) : null,
  };
};

const TICKET = "bilet-tylko-raz";
const entry = () =>
  data(
    {
      id: GRANT,
      ticket: TICKET,
      ticketExpiresAt: "2026-12-23T12:01:00.000Z",
      accessExpiresAt: "2026-12-24T12:00:00.000Z",
    },
    201,
  );

describe("wejście w tryb wsparcia", () => {
  const context = params({ organizationId: ORG, grantId: GRANT });

  it("oddaje bilet tylko w ukrytym polu formularza do logowania Core", async () => {
    core.mockReturnValueOnce(entry());
    const response = await enter(post({ product: "timotime", productName: "TimoTime" }), context);

    expect(await sent()).toMatchObject({
      call: `POST /organizations/${ORG}/support-access/${GRANT}/entries`,
      authorization: "Bearer token-operatora",
      body: { product: "timotime" },
    });
    expect(response.status).toBe(200);
    expect(response.headers.get("cache-control")).toBe("no-store");
    expect([...response.headers.values()].join("\n")).not.toContain(TICKET);
    const html = await response.text();
    expect(html).toContain(`<form method="post" action="http://localhost:3100/support/enter">`);
    expect(html).toContain(`<input type="hidden" name="ticket" value="${TICKET}">`);
    expect(html.split(TICKET)).toHaveLength(2);
  });

  it("uruchamia tylko własny skrypt strony, za każdym razem z nowym nonce", async () => {
    core.mockImplementation(entry);
    const nonces = await Promise.all(
      [1, 2].map(async () => {
        const response = await enter(post({ product: "timotime" }), context);
        const nonce = /script-src 'nonce-([^']+)'/.exec(response.headers.get("content-security-policy") ?? "")?.[1];
        expect(await response.text()).toContain(`<script nonce="${nonce}">`);
        return nonce;
      }),
    );
    expect(nonces[0]).toBeTruthy();
    expect(nonces[0]).not.toBe(nonces[1]);
  });

  it("nie wstawia nazwy aplikacji jako HTML", async () => {
    core.mockReturnValueOnce(entry());
    const response = await enter(post({ product: "timotime", productName: "<img src=x>" }), context);
    expect(await response.text()).not.toContain("<img");
  });

  it("nie prosi o drugi bilet po błędzie sieci i wraca z powodem z Core", async () => {
    core.mockImplementation(() => {
      throw new TypeError("fetch failed");
    });
    const offline = await enter(post({ product: "timotime", returnTo: `/organizations/${ORG}` }), context);
    expect(core).toHaveBeenCalledTimes(1);
    expect(location(offline)).toBe(`/organizations/${ORG}?error=UNAVAILABLE`);

    core.mockReset().mockReturnValueOnce(failure(409, "CONFLICT", "Ten dostęp już nie działa"));
    const ended = await enter(post({ product: "timotime" }), context);
    expect(location(ended)).toBe("/support-access?error=CONFLICT");
    expect(detail(ended)).toBe("Ten dostęp już nie działa");
  });

  it("bez aplikacji albo ze złym adresem nie pyta Core", async () => {
    expect(location(await enter(post(), context))).toBe("/support-access?error=VALIDATION_FAILED");
    const broken = await enter(post({ product: "timotime" }), params({ organizationId: "../x", grantId: GRANT }));
    expect(location(broken)).toBe("/support-access?error=VALIDATION_FAILED");
    expect(core).not.toHaveBeenCalled();
  });
});

describe("pozostałe formularze", () => {
  it("kończy dostęp i wraca na stronę, z której wysłano formularz", async () => {
    core.mockReturnValueOnce(new Response(null, { status: 204 }));
    const response = await end(
      post({ returnTo: `/organizations/${ORG}` }),
      params({ organizationId: ORG, grantId: GRANT }),
    );
    expect((await sent()).call).toBe(`DELETE /organizations/${ORG}/support-access/${GRANT}`);
    expect(response.status).toBe(303);
    expect(location(response)).toBe(`/organizations/${ORG}?ok=support-access-ended`);
  });

  it("nie przekierowuje poza panel", async () => {
    core.mockReturnValueOnce(new Response(null, { status: 204 }));
    const response = await end(
      post({ returnTo: "https://zly.example" }),
      params({ organizationId: ORG, grantId: GRANT }),
    );
    expect(location(response)).toBe("/support-access?ok=support-access-ended");
  });

  it("resetuje MFA konta, które operator sprawdził", async () => {
    core.mockReturnValueOnce(data({ accountId: OWNER, removedTotp: true, removedPasskeys: 1, revokedSessions: 2 }));
    const identityCheck = "Rozmowa na numer z umowy";
    const response = await resetMfa(
      post({ ownerAccountId: OWNER, identityCheck, idempotencyKey: "klucz-1" }),
      params({ organizationId: ORG }),
    );
    expect(await sent()).toMatchObject({
      call: `POST /organizations/${ORG}/owner/mfa-reset`,
      key: "klucz-1",
      body: { ownerAccountId: OWNER, identityCheck },
    });
    expect(location(response)).toBe(`/organizations/${ORG}?ok=owner-mfa-reset`);
  });

  it("bez opisu sprawdzenia tożsamości nie resetuje MFA", async () => {
    const response = await resetMfa(
      post({ ownerAccountId: OWNER, identityCheck: "tel." }),
      params({ organizationId: ORG }),
    );
    expect(core).not.toHaveBeenCalled();
    expect(location(response)).toBe(`/organizations/${ORG}?error=VALIDATION_FAILED`);
    expect(detail(response)).toMatch(/tożsamość/);
  });

  it("zapisuje prośbę o dostęp awaryjny", async () => {
    core.mockReturnValueOnce(data({ id: REQUEST }, 201));
    const response = await requestEmergency(
      post({ products: "timotime", durationHours: "4", reason: "Awaria bazy, znikają wpisy" }),
      params({ organizationId: ORG }),
    );
    expect(await sent()).toMatchObject({
      call: `POST /organizations/${ORG}/emergency-access`,
      body: { products: ["timotime"], durationHours: 4, reason: "Awaria bazy, znikają wpisy" },
    });
    expect(location(response)).toBe(`/organizations/${ORG}?ok=emergency-requested`);
  });

  it.each([
    ["approve", approve, "emergency-approved"],
    ["reject", reject, "emergency-rejected"],
  ] as const)("przekazuje decyzję: %s", async (action, handler, ok) => {
    core.mockReturnValueOnce(data({ id: REQUEST }));
    const response = await handler(post(), params({ organizationId: ORG, requestId: REQUEST }));
    expect((await sent()).call).toBe(`POST /organizations/${ORG}/emergency-access/${REQUEST}/${action}`);
    expect(location(response)).toBe(`/emergency-access?ok=${ok}`);
  });

  it("pokazuje odmowę Core, gdy operator zatwierdza własną prośbę", async () => {
    core.mockReturnValueOnce(failure(403, "PERMISSION_DENIED", "Prośbę musi zatwierdzić inny operator"));
    const response = await approve(post(), params({ organizationId: ORG, requestId: REQUEST }));
    expect(location(response)).toBe("/emergency-access?error=PERMISSION_DENIED");
    expect(detail(response)).toBe("Prośbę musi zatwierdzić inny operator");
  });
});

describe("rozliczenia firmy", () => {
  const BILLING = `/organizations/${ORG}/billing`;
  const context = params({ organizationId: ORG });
  const files = (changes: Partial<Record<"xml" | "upo" | "pdf", File>> = {}) => {
    const form = new FormData();
    const all = {
      xml: new File(["<Faktura/>"], "faktura.xml"),
      upo: new File(["<Potwierdzenie/>"], "upo.xml"),
      pdf: new File(["%PDF-1.7"], "faktura.pdf"),
      ...changes,
    };
    for (const [name, file] of Object.entries(all)) form.set(name, file);
    return form;
  };
  /** Formularz wysłany przez `fetch` ze strony. */
  const send = (body: FormData) =>
    new Request(`${APP}/api/test`, { method: "POST", headers: { Accept: "application/json" }, body });
  const base64 = (text: string) => Buffer.from(text).toString("base64");
  const PAYLOAD = { xml: base64("<Faktura/>"), upo: base64("<Potwierdzenie/>"), pdf: base64("%PDF-1.7") };

  it("pokazuje dane z plików bez zapisywania, a potem dodaje tę samą fakturę", async () => {
    core.mockReturnValueOnce(data({ number: "FV/1/2026" }));
    const preview = await previewInvoice(send(files()), context);
    expect(await sent()).toMatchObject({ call: `POST /organizations/${ORG}/invoices/preview`, body: PAYLOAD });
    expect(preview.headers.get("cache-control")).toBe("no-store");
    expect(await preview.json()).toEqual({ ok: true, invoice: { number: "FV/1/2026" } });

    core.mockReturnValueOnce(data({ id: INVOICE }, 201));
    const added = await addInvoice(send(files()), context);
    expect(await sent(1)).toMatchObject({ call: `POST /organizations/${ORG}/invoices`, body: PAYLOAD });
    expect(await added.json()).toEqual({ ok: true, location: `${BILLING}?ok=invoice-added` });
  });

  it("mówi, którego pliku brakuje albo który jest za duży, bez pytania Core", async () => {
    const missing = await previewInvoice(send(files({ upo: new File([], "") })), context);
    expect(missing.status).toBe(422);
    expect(await missing.json()).toMatchObject({ ok: false, message: "Wybierz plik: UPO." });
    const large = await addInvoice(
      send(files({ pdf: new File([new Uint8Array(5 * 1024 ** 2 + 1)], "f.pdf") })),
      context,
    );
    expect(await large.json()).toMatchObject({ message: "Plik „Faktura PDF” może mieć najwyżej 5 MB." });
    expect(core).not.toHaveBeenCalled();
  });

  it("oddaje wszystkie powody odmowy z Core i zostawia formularz na stronie", async () => {
    core.mockReturnValueOnce(
      Response.json(
        {
          data: null,
          meta,
          error: {
            code: "VALIDATION_FAILED",
            message: "Nie można dodać tej faktury",
            details: [
              { field: "xml", message: "Sprzedawcą na fakturze nie jest Monorise" },
              { field: "upo", message: "UPO pochodzi ze środowiska testowego KSeF" },
            ],
          },
        },
        { status: 422 },
      ),
    );
    const response = await previewInvoice(send(files()), context);
    expect(response.status).toBe(422);
    expect(response.headers.get("location")).toBeNull();
    expect(await response.json()).toEqual({
      ok: false,
      error: "VALIDATION_FAILED",
      message: "Sprzedawcą na fakturze nie jest Monorise; UPO pochodzi ze środowiska testowego KSeF",
    });
  });

  it("po wygaśnięciu sesji podaje stronie adres logowania", async () => {
    auth.failure = new AuthError("UNAUTHENTICATED", "Brak sesji");
    const response = await previewInvoice(send(files()), context);
    expect(response.status).toBe(401);
    expect(await response.json()).toMatchObject({
      ok: false,
      location: `/api/auth/sign-in?returnTo=${encodeURIComponent(BILLING)}`,
    });
  });

  it("zapisuje dane do faktury także zwykłym formularzem", async () => {
    core.mockReturnValueOnce(data({ legalName: "Acme" }));
    const response = await saveBillingProfile(
      post({
        legalName: "Acme Sp. z o.o.",
        taxId: "123-456-32-18",
        addressLine1: "Prosta 1",
        addressLine2: " ",
        postalCode: "00-001",
        city: "Warszawa",
        countryCode: "PL",
        invoiceEmail: "ksiegowosc@acme.test",
      }),
      context,
    );
    expect(await sent()).toMatchObject({
      call: `PUT /organizations/${ORG}/billing-profile`,
      body: { taxId: "123-456-32-18", addressLine2: null },
    });
    expect(location(response)).toBe(`${BILLING}?ok=billing-profile-saved`);
  });

  it("zapisuje i cofa wpłatę, ale puste pole nie cofa jej przez przypadek", async () => {
    const invoice = params({ organizationId: ORG, invoiceId: INVOICE });
    core.mockImplementation(() => data({ id: INVOICE }));
    const paid = await updatePayment(post({ paidDate: "2026-12-20" }), invoice);
    expect(await sent()).toMatchObject({
      call: `PUT /organizations/${ORG}/invoices/${INVOICE}/payment`,
      body: { paidDate: "2026-12-20" },
    });
    expect(location(paid)).toBe(`${BILLING}?ok=invoice-paid`);

    const reverted = await updatePayment(post({ revert: "1" }), invoice);
    expect(await sent(1)).toMatchObject({ body: { paidDate: null } });
    expect(location(reverted)).toBe(`${BILLING}?ok=invoice-payment-reverted`);

    const empty = await updatePayment(post({ paidDate: "" }), invoice);
    expect(detail(empty)).toBe("Podaj datę wpłaty.");
    expect(core).toHaveBeenCalledTimes(2);
  });

  it("przekierowuje do pliku z Core i nie przyjmuje innej nazwy pliku", async () => {
    const url = "https://pliki.monorise.test/invoices/1?podpis=abc";
    core.mockReturnValueOnce(data({ url, expiresAt: "2026-12-25T12:05:00.000Z" }, 201));
    const response = await downloadInvoice(post(), params({ organizationId: ORG, invoiceId: INVOICE, file: "pdf" }));
    expect((await sent()).call).toBe(`POST /organizations/${ORG}/invoices/${INVOICE}/files/pdf/download`);
    expect(response.headers.get("location")).toBe(url);
    expect(response.headers.get("referrer-policy")).toBe("no-referrer");

    const other = await downloadInvoice(
      post({ returnTo: "/retained-invoices" }),
      params({ organizationId: ORG, invoiceId: INVOICE, file: "../x" }),
    );
    expect(location(other)).toBe("/retained-invoices?error=VALIDATION_FAILED");
    expect(core).toHaveBeenCalledTimes(1);
  });
});

describe("sesja", () => {
  const context = params({ organizationId: ORG, grantId: GRANT });

  it("po wygaśnięciu prowadzi do logowania i z powrotem", async () => {
    auth.failure = new AuthError("UNAUTHENTICATED", "Brak sesji");
    const response = await end(post(), context);
    expect(location(response)).toBe("/api/auth/sign-in?returnTo=%2Fsupport-access");
    expect(core).not.toHaveBeenCalled();
  });

  it("gdy Core odrzuci token, też prowadzi do logowania", async () => {
    core.mockReturnValue(failure(401, "UNAUTHENTICATED", "Token wygasł"));
    const response = await end(post({ returnTo: `/organizations/${ORG}` }), context);
    expect(location(response)).toBe(`/api/auth/sign-in?returnTo=${encodeURIComponent(`/organizations/${ORG}`)}`);
  });
});

it("panel ma ekran albo formularz dla każdej operacji Core", () => {
  // Nowa operacja w Core: dodaj ją w panelu i dopisz tutaj
  expect(Object.keys(CORE_ADMIN_OPERATIONS).sort()).toEqual([
    "addInvoice",
    "approveEmergencyAccessRequest",
    "createEmergencyAccessRequest",
    "createInvoiceDownload",
    "createSupportAccessEntry",
    "endSupportAccess",
    "getBillingProfile",
    "getOrganization",
    "listActiveSupportAccess",
    "listEmergencyAccessRequests",
    "listOrganizationInvoices",
    "listOrganizationSupportAccess",
    "listOrganizations",
    "listRetainedInvoices",
    "previewInvoice",
    "rejectEmergencyAccessRequest",
    "resetOwnerMfa",
    "updateBillingProfile",
    "updateInvoicePayment",
  ]);
});
