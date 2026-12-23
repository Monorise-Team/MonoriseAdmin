import { Badge, Button } from "@monorise-team/ui";
import Link from "next/link";
import { formatDateTime } from "@/lib/format";
import { organizationPath } from "@/lib/paths";
import { grantSource, grantTitle, isEmergency, type AdminSupportAccessGrant } from "@/lib/support-access";
import { Facts } from "./Facts";
import { Section } from "./Section";

interface ActiveGrantProps {
  grant: AdminSupportAccessGrant;
  /** Strona, na którą wraca formularz. */
  returnTo: string;
  /** Czy pokazać nazwę firmy (na liście ze wszystkich firm). */
  showOrganization?: boolean;
}

/** Czynny dostęp: skąd jest, do kiedy działa, wejście do każdej aplikacji i zakończenie przed czasem. */
export function ActiveGrant({ grant, returnTo, showOrganization = false }: ActiveGrantProps) {
  const { organization } = grant;
  const base = `/api/organizations/${organization.id}/support-access/${grant.id}`;
  return (
    <Section
      title={
        showOrganization ? (
          <Link href={organizationPath(organization.id)} className="underline-offset-2 hover:underline">
            {organization.name}
          </Link>
        ) : (
          grantTitle(grant)
        )
      }
      badge={isEmergency(grant) && <Badge tone="danger">Awaryjny</Badge>}
    >
      <Facts
        items={[
          ["Działa do", formatDateTime(grant.expiresAt)],
          ["Od", formatDateTime(grant.startsAt)],
          ["Skąd", grantSource(grant)],
          ...(grant.reason ? [["Powód", grant.reason] as const] : []),
        ]}
      />
      <div className="flex flex-wrap items-center gap-2">
        {grant.products.map((product) => (
          // Nowa karta, żeby panel został otwarty; `noopener` odcina ją od tej strony
          <form key={product.key} method="post" action={`${base}/enter`} target="_blank" rel="noopener">
            <input type="hidden" name="product" value={product.key} />
            <input type="hidden" name="productName" value={product.name} />
            <input type="hidden" name="returnTo" value={returnTo} />
            <Button type="submit" variant="primary" size="sm">
              Otwórz {product.name}
              <span className="sr-only"> w trybie wsparcia, firma {organization.name}, nowa karta</span>
            </Button>
          </form>
        ))}
        <form method="post" action={`${base}/end`}>
          <input type="hidden" name="returnTo" value={returnTo} />
          <Button type="submit" variant="ghost" size="sm">
            Zakończ dostęp
            <span className="sr-only">
              : {organization.name}, {grantTitle(grant)}
            </span>
          </Button>
        </form>
      </div>
    </Section>
  );
}
