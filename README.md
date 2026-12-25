# MonoriseAdmin

Panel operatorów Monorise (`admin.monorise.studio`): firmy, dostęp serwisowy za zgodą Ownera, dostęp awaryjny, reset MFA Ownera ([ADR-0119](https://github.com/Monorise-Team/MonoriseDocumentation/blob/main/adr/ADR-0119-support-access-grants.md)) i faktury z KSeF ([ADR-0127](https://github.com/Monorise-Team/MonoriseDocumentation/blob/main/adr/ADR-0127-subscription-invoices-ksef-portal-fynrafinance.md)). Panel nie ma własnej bazy ani danych z produktów: wszystko robi przez wejście administracyjne MonoriseCore (`/core/admin/v1`), a operator loguje się tylko kluczem dostępu ([ADR-0025](https://github.com/Monorise-Team/MonoriseDocumentation/blob/main/adr/ADR-0025-operator-authentication.md)).

## Co jest w panelu

- **Firmy** (`/`): lista z wyszukiwaniem po nazwie i domenie: stan, domena główna, liczba czynnych kont, aplikacje.
- **Strona firmy** (`/organizations/{id}`): domeny, aplikacje, Owner, dostępy tej firmy, reset MFA Ownera i prośba o dostęp awaryjny.
- **Rozliczenia firmy** (`/organizations/{id}/billing`): dane do faktury, dodawanie faktury z trzech plików, lista faktur ze stanem płatności, pobieranie plików i data wpłaty.
- **Faktury usuniętych firm** (`/retained-invoices`, odnośnik pod listą firm): faktury, które przechowujemy po usunięciu danych firmy, z datą końca.
- **Dostęp serwisowy** (`/support-access`): czynne dostępy ze wszystkich firm, wejście do aplikacji i zakończenie dostępu przed czasem.
- **Dostęp awaryjny** (`/emergency-access`): prośby, decyzja drugiej osoby i historia. Liczba na pasku to prośby, które czekają.
- **Ustawienia** (`/settings`): wygląd zapisany w tej przeglądarce.

Treści z produktów (wpisów czasu, zadań, dokumentów) panel nie pokazuje nigdy ([ADR-0040](https://github.com/Monorise-Team/MonoriseDocumentation/blob/main/adr/ADR-0040-support-access-consent.md)).

### Przykład: wejście za zgodą

1. Anna z Acme udziela w Portalu dostępu do TimoTime na 2 dni (Ustawienia, Dostęp serwisowy).
2. Operator Jan otwiera „Dostęp serwisowy” i klika „Otwórz TimoTime”. W nowej karcie widzi TimoTime firmy Acme z paskiem „Tryb wsparcia Monorise, tylko odczyt”.
3. Anna dostaje e-mail o pierwszym wejściu, a w dzienniku Acme jest każde wejście i każdy obejrzany widok.
4. Jan kończy pracę i klika „Zakończ dostęp”. Bez tego dostęp skończy się sam po 2 dniach, a jedno wejście trwa najwyżej 12 godzin.

### Przykład: dostęp awaryjny

Tylko przy ataku, awarii z utratą danych albo nakazie sądu. Jan opisuje powód na stronie firmy i wysyła prośbę. Zatwierdza ją Ewa, bo Core nie pozwala zatwierdzić własnej prośby. Dostęp działa najwyżej 24 godziny, Anna od razu dostaje e-mail, a prośba bez decyzji wygasa po 24 godzinach. Z jednym kontem operatora dostępu awaryjnego nie da się uruchomić.

### Przykład: reset MFA Ownera

Anna zgubiła telefon z kodami. Jan oddzwania na numer z umowy, sprawdza tożsamość, opisuje to w formularzu i resetuje MFA. Core usuwa aplikację z kodami, kody zapasowe i klucze dostępu, kończy sesje Anny i wysyła jej e-mail. Opis Jana widzi firma w dzienniku, więc nie wpisuj tam numerów dokumentów.

### Przykład: faktura za Monorise

1. Jan wystawia fakturę w programie do faktur, a ten wysyła ją do KSeF. Jan pobiera z niego trzy pliki: XML, UPO i PDF.
2. Na stronie Acme otwiera „Rozliczenia”. Jeśli firma nie ma danych do faktury, najpierw je wpisuje, bo Core porównuje NIP nabywcy z plikiem.
3. Wybiera pliki i klika „Sprawdź pliki”. Panel pokazuje kwotę, termin i numer KSeF, a niczego jeszcze nie zapisuje.
4. Klika „Dodaj fakturę”. Acme widzi ją w Portalu, a osoby od rozliczeń dostają e-mail.
5. Po przelewie Jan podaje datę wpłaty z wyciągu. Pomyłkę cofa przyciskiem „Cofnij wpłatę”.

Dodanej faktury nie można zmienić ani usunąć. Błąd na fakturze poprawia korekta, którą dodaje się tak samo.

## Jak to działa

1. **Sesja.** `@monorise-team/auth/operator`: logowanie w `apps/operator-auth` (MonoriseCore) i zaszyfrowane ciasteczko `HttpOnly` ([ADR-0098](https://github.com/Monorise-Team/MonoriseDocumentation/blob/main/adr/ADR-0098-bff-encrypted-cookie-session.md)) na 12 godzin. `apps/web/src/proxy.ts` sprawdza ją przed każdą stroną. Wylogowanie kończy też sesję logowania operatorów.
2. **Dane.** `@monorise-team/sdk/admin` z tokenem operatora. Zasad (dwie osoby, ważność zgody, dziennik firmy) pilnuje Core.
3. **Formularze.** Zwykłe `POST` na trasy w `apps/web/src/app/api/**`, przez wspólny `formAction` (`apps/web/src/server/form.ts`). Działają bez JavaScriptu i wracają z `?ok=` albo `?error=`. Wyjątkiem jest dodawanie faktury: pliki czekają w przeglądarce, aż operator obejrzy odczytane dane, więc wysyła je `fetch` (`AddInvoiceForm`).
4. **Wejście w tryb wsparcia.** Trasa `…/support-access/{id}/enter` prosi Core o jednorazowy bilet (ważny minutę) i odpowiada stroną z formularzem, który sam wysyła bilet pod `/support/enter` logowania klientów (`apps/web/src/server/support-entry.ts`). Bilet nigdy nie trafia do adresu, ciasteczka ani dziennika.

## Uruchomienie lokalne

Potrzebne: Node.js 24 (`.nvmrc`), pnpm 11 i działający lokalnie [MonoriseCore](https://github.com/Monorise-Team/MonoriseCore): logowanie klientów (`localhost:3100`), Core API (`localhost:3200`) i logowanie operatorów (`operators.localhost:3110`).

```bash
# raz: dostęp do paczek @monorise-team/* w GitHub Packages
gh auth refresh -h github.com -s read:packages
export GITHUB_PACKAGES_TOKEN=$(gh auth token)

# raz, w MonoriseCore: klient panelu i pierwsze konto operatora (link do dodania klucza)
pnpm operator client
pnpm operator invite --email jan@monorise.test --name "Jan Operator"

pnpm install
pnpm setup:env          # apps/web/.env.local; sekret klienta bierze z MonoriseCore
pnpm dev                # http://admin.localhost:3800
```

Gdy repozytorium nie leży obok `MonoriseCore`, wskaż plik z sekretem zmienną `OPERATOR_OAUTH_SECRETS_FILE`.

| Zmienna                                              | Znaczenie                                                                                                          |
| ---------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| `ADMIN_APP_URL`                                      | adres panelu; w MonoriseCore ten sam adres ma `CORE_ADMIN_WEB_URL`, inaczej wejście w tryb wsparcia jest zamknięte |
| `ADMIN_SESSION_SECRET`                               | klucz szyfrujący ciasteczko (32 losowe bajty); przy wymianie „nowy,stary”                                          |
| `OPERATOR_AUTH_URL`                                  | logowanie operatorów                                                                                               |
| `ADMIN_OAUTH_CLIENT_ID`, `ADMIN_OAUTH_CLIENT_SECRET` | klient `monorise-admin` w logowaniu operatorów                                                                     |
| `CORE_API_URL`                                       | Core API; panel używa tylko `/core/admin/v1`                                                                       |
| `CORE_AUTH_URL`                                      | logowanie klientów, które przyjmuje bilet wejścia                                                                  |

## Kontener dla serwerów

Panel działa na serwerach jako obraz kontenera (ADR-0125). Workflow `Containers` buduje go wspólnym przepisem z [Monorise-Team/.github](https://github.com/Monorise-Team/.github/tree/main/containers) i uruchamia z ustawieniami produkcyjnymi. Ustawienia próby są w `apps/web/container.json`.

- Obraz nie zawiera adresów ani sekretów: serwer bierze je ze zmiennych środowiskowych.
- Wymagane ustawienia wymienia `apps/web/src/server/required-settings.ts`. Gdy na serwerze któregoś brakuje, `/api/health` zwraca błąd, a jego nazwa jest w logach. Nowe wymagane ustawienie dopisz tam i do `container.json`.
- Na serwery testowe kod wchodzi tylko z gałęzi `preview` (ADR-0097): przy pull requeście wydania albo po `gh workflow run deploy-preview.yml`. Kroki opisuje [README organizacji](https://github.com/Monorise-Team/.github#wdrożenia-na-serwery-testowe).

## Polecenia

```bash
pnpm check              # formatowanie, wersje, lint, typy, testy i build; obowiązkowo przed pull requestem
pnpm shared:update dev  # najnowsza wersja testowa bibliotek @monorise-team/*
```

Skróty: `⌘K` / `Ctrl+K` paleta poleceń, `Shift+?` lista skrótów, `g f` Firmy, `g d` Dostęp serwisowy, `g a` Dostęp awaryjny, `g o` Ustawienia.
