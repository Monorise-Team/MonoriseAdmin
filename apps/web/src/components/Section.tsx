import { Card, CardHeader, CardTitle } from "@monorise-team/ui";
import type { ReactNode } from "react";

interface SectionProps {
  title: ReactNode;
  /** Etykieta stanu obok tytułu; na wąskim ekranie przechodzi pod niego. */
  badge?: ReactNode;
  children: ReactNode;
}

/** Karta z tytułem i treścią w jednej linii; długi tytuł się zawija zamiast ucinać. */
export function Section({ title, badge, children }: SectionProps) {
  return (
    <Card>
      <CardHeader className="flex-wrap gap-y-1">
        <CardTitle className="min-w-0 overflow-visible break-words whitespace-normal">{title}</CardTitle>
        {badge}
      </CardHeader>
      <div className="flex flex-col gap-4 p-4">{children}</div>
    </Card>
  );
}
