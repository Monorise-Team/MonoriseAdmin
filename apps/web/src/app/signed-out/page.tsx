import { AdaptiveMonoriseMark, Button, Card } from "@monorise-team/ui";

interface Props {
  searchParams: Promise<{ auth_error?: string }>;
}

const REASONS: Readonly<Record<string, string>> = {
  expired: "Logowanie trwało zbyt długo. Spróbuj jeszcze raz.",
  denied: "Logowanie zostało anulowane.",
  unavailable: "Logowanie operatorów jest chwilowo niedostępne.",
  sign_out:
    "Wylogowano z panelu, ale logowanie operatorów nie odpowiedziało i może jeszcze pamiętać Twój klucz. Na wspólnym komputerze zamknij przeglądarkę.",
};

/** Po wylogowaniu albo nieudanym logowaniu: krótka informacja i ponowne zalogowanie. */
export default async function SignedOutPage({ searchParams }: Props) {
  const { auth_error: reason } = await searchParams;
  return (
    <main className="mx-auto flex min-h-dvh max-w-md items-center px-4">
      <Card className="flex w-full flex-col gap-4 p-6">
        <AdaptiveMonoriseMark size={40} alt="" />
        <h1 className="text-lg font-semibold text-text-primary">Panel operatorów Monorise</h1>
        <p className="text-sm text-text-secondary">
          {reason ? (REASONS[reason] ?? "Nie udało się zalogować. Spróbuj jeszcze raz.") : "Wylogowano."}
        </p>
        <Button asChild variant="primary" className="self-start">
          <a href="/api/auth/sign-in">Zaloguj kluczem dostępu</a>
        </Button>
      </Card>
    </main>
  );
}
