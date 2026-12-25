"use client";

import { Banner, Button, Select, TextField } from "@monorise-team/ui";
import type { AdminBillingProfile } from "@monorise-team/sdk/admin";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { countryOptions } from "@/lib/billing";
import type { FormActionResponse } from "@/lib/messages";
import { sendForm } from "@/lib/send-form";

interface BillingProfileFormProps {
  organizationId: string;
  profile: AdminBillingProfile | null;
}

/** Dane, na które wystawiamy firmie fakturę. Bez JavaScriptu to zwykły formularz, a z nim błąd nie kasuje wpisanych pól. */
export function BillingProfileForm({ organizationId, profile }: BillingProfileFormProps) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const action = `/api/organizations/${organizationId}/billing-profile`;

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const body = new FormData(event.currentTarget);
    setBusy(true);
    setError(null);
    const result = await sendForm<Extract<FormActionResponse, { ok: true }>>(action, body);
    if (result?.ok) {
      router.push(result.location);
      router.refresh();
    } else if (result) setError(result.message);
    setBusy(false);
  }

  return (
    <form method="post" action={action} onSubmit={submit} className="flex flex-col gap-3 sm:max-w-xl" aria-busy={busy}>
      <TextField
        name="legalName"
        label="Pełna nazwa firmy"
        defaultValue={profile?.legalName}
        required
        maxLength={300}
        autoComplete="off"
      />
      <TextField
        name="taxId"
        label="NIP albo numer VAT UE"
        hint="Numer VAT UE z prefiksem kraju, np. DE123456789."
        defaultValue={profile?.taxId}
        required
        maxLength={30}
        autoComplete="off"
      />
      <TextField
        name="addressLine1"
        label="Ulica i numer"
        defaultValue={profile?.addressLine1}
        required
        maxLength={200}
        autoComplete="off"
      />
      <TextField
        name="addressLine2"
        label="Dalsza część adresu (opcjonalnie)"
        defaultValue={profile?.addressLine2 ?? undefined}
        maxLength={200}
        autoComplete="off"
      />
      <div className="grid gap-3 sm:grid-cols-[8rem_1fr]">
        <TextField
          name="postalCode"
          label="Kod pocztowy"
          defaultValue={profile?.postalCode}
          required
          maxLength={20}
          autoComplete="off"
        />
        <TextField
          name="city"
          label="Miejscowość"
          defaultValue={profile?.city}
          required
          maxLength={100}
          autoComplete="off"
        />
      </div>
      <Select name="countryCode" label="Kraj" defaultValue={profile?.countryCode ?? "PL"}>
        {countryOptions(profile?.countryCode).map(({ code, name }) => (
          <option key={code} value={code}>
            {name}
          </option>
        ))}
      </Select>
      <TextField
        name="invoiceEmail"
        type="email"
        label="E-mail do faktur"
        hint="Na ten adres program do faktur wysyła faktury, np. do biura rachunkowego."
        defaultValue={profile?.invoiceEmail}
        required
        maxLength={254}
        autoComplete="off"
      />
      {error && <Banner tone="danger" message={error} />}
      <Button type="submit" variant="primary" className="self-start" disabled={busy}>
        {busy ? "Zapisuję…" : "Zapisz dane do faktury"}
      </Button>
    </form>
  );
}
