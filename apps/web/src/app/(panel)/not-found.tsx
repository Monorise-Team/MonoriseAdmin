import { Button, EmptyState } from "@monorise-team/ui";
import { SearchX } from "lucide-react";
import Link from "next/link";
import { ORGANIZATIONS_PATH } from "@/lib/paths";

export default function NotFound() {
  return (
    <EmptyState
      icon={<SearchX />}
      title="Nie ma takiej strony"
      description="Firma mogła zostać usunięta albo adres jest niepełny."
      action={
        <Button asChild>
          <Link href={ORGANIZATIONS_PATH}>Wróć do firm</Link>
        </Button>
      }
    />
  );
}
