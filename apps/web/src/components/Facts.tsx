import type { ReactNode } from "react";

/** Lista „nazwa i wartość”; na wąskim ekranie wartość jest pod nazwą. */
export function Facts({ items }: { items: readonly (readonly [label: string, value: ReactNode])[] }) {
  return (
    <dl className="grid gap-x-4 gap-y-1 text-sm sm:grid-cols-[auto_1fr]">
      {items.map(([label, value]) => (
        <div key={label} className="contents">
          <dt className="text-text-tertiary">{label}</dt>
          <dd className="min-w-0 pb-1 break-words text-text-primary sm:pb-0">{value}</dd>
        </div>
      ))}
    </dl>
  );
}
