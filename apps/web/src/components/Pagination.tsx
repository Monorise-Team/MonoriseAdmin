import { Button } from "@monorise-team/ui";
import Link from "next/link";
import { listHref } from "@/lib/paths";

interface PaginationProps {
  path: string;
  /** Filtry, które mają zostać po przejściu dalej. */
  params?: Readonly<Record<string, string | undefined>>;
  /** Czy to dalsza strona listy (wtedy jest powrót na początek). */
  continued: boolean;
  nextCursor: string | null;
}

/** Przejście po liście z kursorem: na początek i dalej. */
export function Pagination({ path, params = {}, continued, nextCursor }: PaginationProps) {
  if (!continued && !nextCursor) return null;
  return (
    <nav aria-label="Strony listy" className="flex gap-2">
      {continued && (
        <Button asChild variant="ghost" size="sm">
          <Link href={listHref(path, params)}>Od początku</Link>
        </Button>
      )}
      {nextCursor && (
        <Button asChild variant="ghost" size="sm">
          <Link href={listHref(path, { ...params, cursor: nextCursor })}>Dalej</Link>
        </Button>
      )}
    </nav>
  );
}
