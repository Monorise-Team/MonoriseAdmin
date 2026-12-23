import { Button, Select, TextArea } from "@monorise-team/ui";
import {
  DEFAULT_EMERGENCY_HOURS,
  EMERGENCY_DURATIONS,
  OPERATOR_TEXT_MAX_LENGTH,
  OPERATOR_TEXT_MIN_LENGTH,
} from "@/lib/emergency-access";
import { organizationPath } from "@/lib/paths";
import { IdempotencyField } from "./IdempotencyField";

interface EmergencyRequestFormProps {
  organizationId: string;
  products: readonly { readonly key: string; readonly name: string }[];
}

/** Prośba o dostęp awaryjny; działa dopiero po decyzji innego operatora. */
export function EmergencyRequestForm({ organizationId, products }: EmergencyRequestFormProps) {
  if (products.length === 0) {
    return <p className="text-sm text-text-tertiary">Ta firma nie ma teraz żadnej włączonej aplikacji.</p>;
  }
  return (
    <form
      method="post"
      action={`/api/organizations/${organizationId}/emergency-access`}
      className="flex flex-col gap-3 sm:max-w-md"
    >
      <IdempotencyField />
      <input type="hidden" name="returnTo" value={organizationPath(organizationId)} />
      <fieldset className="flex min-w-0 flex-col gap-2 rounded-control border border-border-primary p-3">
        <legend className="px-1 text-xs font-medium text-text-secondary">Aplikacje</legend>
        {products.map((product) => (
          <label key={product.key} className="flex cursor-pointer items-center gap-2 text-sm text-text-primary">
            <input
              type="checkbox"
              name="products"
              value={product.key}
              className="size-4 shrink-0 rounded-[4px] border border-border-primary accent-[var(--mr-accent)]"
            />
            {product.name}
          </label>
        ))}
      </fieldset>
      <Select name="durationHours" label="Jak długo" defaultValue={String(DEFAULT_EMERGENCY_HOURS)}>
        {EMERGENCY_DURATIONS.map(({ hours, label }) => (
          <option key={hours} value={hours}>
            {label}
          </option>
        ))}
      </Select>
      <TextArea
        name="reason"
        label="Powód"
        hint="Firma zobaczy go w dzienniku. Bez danych osobowych i haseł."
        placeholder="np. Awaria 12.01: część wpisów czasu pracy zniknęła, sprawdzamy zakres"
        rows={3}
        required
        minLength={OPERATOR_TEXT_MIN_LENGTH}
        maxLength={OPERATOR_TEXT_MAX_LENGTH}
      />
      <Button type="submit" variant="primary" className="self-start">
        Poproś o dostęp awaryjny
      </Button>
    </form>
  );
}
