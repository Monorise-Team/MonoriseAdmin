"use client";

import { Badge, Banner, Button, TextField } from "@monorise-team/ui";
import type { InvoiceDocument } from "@monorise-team/sdk/admin";
import { useRouter } from "next/navigation";
import { useRef, useState, type FormEvent } from "react";
import { INVOICE_FILES } from "@/lib/billing";
import type { FormActionResponse } from "@/lib/messages";
import { sendForm } from "@/lib/send-form";
import { InvoiceDetails } from "./InvoiceDetails";

type Previewed = { readonly ok: true; readonly invoice: InvoiceDocument };

/**
 * Dodawanie faktury w dwóch krokach: najpierw Core odczytuje pliki, a operator dodaje fakturę dopiero po obejrzeniu
 * danych. Potrzebuje JavaScriptu, tak samo jak logowanie kluczem dostępu: wybrane pliki zostają w przeglądarce.
 */
export function AddInvoiceForm({ organizationId }: { organizationId: string }) {
  const router = useRouter();
  const form = useRef<HTMLFormElement>(null);
  const [invoice, setInvoice] = useState<InvoiceDocument | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const base = `/api/organizations/${organizationId}/invoices`;

  const startOver = () => {
    setInvoice(null);
    setError(null);
  };

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const body = new FormData(event.currentTarget);
    setBusy(true);
    setError(null);
    if (invoice === null) {
      const result = await sendForm<Previewed>(`${base}/preview`, body);
      if (result?.ok) setInvoice(result.invoice);
      else if (result) setError(result.message);
    } else {
      const result = await sendForm<Extract<FormActionResponse, { ok: true }>>(base, body);
      if (result?.ok) {
        form.current?.reset();
        startOver();
        router.push(result.location);
        router.refresh();
      } else if (result) setError(result.message);
    }
    setBusy(false);
  }

  return (
    <form ref={form} onSubmit={submit} className="flex flex-col gap-4" aria-busy={busy}>
      <div className="grid gap-3 sm:grid-cols-3">
        {INVOICE_FILES.map(({ file, label, hint, accept }) => (
          <TextField
            key={file}
            name={file}
            type="file"
            accept={accept}
            label={label}
            hint={hint}
            required
            disabled={busy}
            // Inne pliki to inna faktura, więc dane trzeba odczytać od nowa
            onChange={startOver}
            className="min-w-0 [&_input]:h-auto [&_input]:py-1.5 [&_input]:text-xs [&_input]:file:mr-2 [&_input]:file:border-0 [&_input]:file:bg-transparent [&_input]:file:p-0 [&_input]:file:font-medium [&_input]:file:text-text-primary"
          />
        ))}
      </div>
      {error && <Banner tone="danger" message={error} />}
      {invoice && (
        <div role="status" className="flex flex-col gap-3 rounded-control border border-border-primary p-4">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="min-w-0 font-medium break-words text-text-primary">{invoice.number}</h3>
            {invoice.kind === "CORRECTION" && <Badge tone="neutral">Korekta</Badge>}
          </div>
          <InvoiceDetails invoice={invoice} />
          <p className="max-w-prose text-sm text-text-secondary">
            Porównaj dane z plikiem PDF. Dodanej faktury nie można zmienić ani usunąć, a pomyłkę poprawia korekta.
          </p>
        </div>
      )}
      <div className="flex flex-wrap gap-2">
        <Button type="submit" variant="primary" disabled={busy}>
          {busy ? (invoice ? "Dodaję…" : "Sprawdzam…") : invoice ? "Dodaj fakturę" : "Sprawdź pliki"}
        </Button>
        {invoice && (
          <Button type="button" variant="ghost" disabled={busy} onClick={startOver}>
            Wróć do plików
          </Button>
        )}
      </div>
    </form>
  );
}
