# Pogromcy Insektów: instrukcja dla Claude

Ten plik czyta każda nowa sesja Claude Code. Opisuje projekt, sposób pracy i zasady ustalone z właścicielem.
Szczegóły działania aplikacji: [README.md](README.md) i [docs/ARCHITEKTURA.md](docs/ARCHITEKTURA.md).
Co i dlaczego zostało zrobione: [docs/HISTORIA.md](docs/HISTORIA.md).

## To jest DRUGA aplikacja: wersja dla całej firmy

Ten folder (`Desktop\aplikacja-firma`) to kopia aplikacji technika ze znacznika `przed-druga-aplikacja`,
rozwijana według planu rozwoju (callcenter, role, wiele regionów).
**Decyzja użytkownika: druga aplikacja jest całkowicie niezależna, na INNYCH kontach** (GitHub, Supabase). Google Cloud nie jest potrzebne.
**Obecna aplikacja, z której technicy korzystają na co dzień, ma być nietknięta:**

- Obecna: folder `Desktop\aplikacja`, konto GitHub `mariana1112`, repozytorium `ddd-firma`, adres
  mariana1112.github.io/ddd-firma, produkcyjny projekt Supabase `srvhgpjknacwjormhdif`, klucz Google z projektu
  „pogromcy-insektow”. **Z tego folderu nie używaj żadnego z nich: nie łącz się, nie wdrażaj migracji ani funkcji,
  nie wysyłaj kodu, nie wpisuj ich kluczy.** Zdalne `obecna` służy tylko do pobierania poprawek (wysyłanie zablokowane).
- Nowa (uruchomiona 10.12.2026): konto GitHub `pogromcyinsektowapp-app`, repozytorium `pogromcy-firma`
  (zdalne `origin`), adres pogromcyinsektowapp-app.github.io/pogromcy-firma, projekt Supabase `pogromcy-firma`
  (`pupkdddpopwmmezwlnwn`) na nowym koncie Supabase. Adres i klucz publiczny Supabase są w Variables repozytorium
  i w `.env.local` tego folderu.
  - Polecenia `gh`, `git push` i `npx supabase` uruchamiaj w terminalu użytkownika (run_in_terminal): tam GitHub
    i Supabase są zalogowane na nowe konta. Bash sesji Claude widzi starą konfigurację `gh` (konto mariana1112),
    więc nie wysyłaj nic z Basha.
  - Migracje: `npx supabase db push --remote` (najpierw `--dry-run`). Funkcje: `npx supabase functions deploy
    konta mapy --no-verify-jwt --use-api --remote=pupkdddpopwmmezwlnwn` (funkcje same sprawdzają logowanie,
    a `register` działa przed zalogowaniem). Bez hasła do bazy: wystarcza `npx supabase login`.
- Linki w wiadomościach do techników i w kodach dostępu biorą adres ze strony (`window.location`), więc nie ma tu
  wpisanego na stałe adresu żadnego konta.
- Baza w telefonie nazywa się `pogromcy-firma`, logowanie `pogromcy-firma-auth`, a klucze w pamięci mają przedrostek
  `pf:`/`pf-` (w obecnej `ddd-firma`, `ddd:`/`ddd-`). Dzięki temu obie wersje nie mieszają danych nawet pod jednym
  adresem. **Nie wracaj do starych nazw.**
  Format kopii zapasowej (`ddd-firma-backup`) zostaje ten sam, żeby dało się przenieść dane z obecnej aplikacji.
- Podgląd na innych portach niż obecna (5183, 5184, 4183), żeby obie mogły działać naraz.
- Poprawkę z obecnej aplikacji przenosisz tak: `git fetch obecna` i `git cherry-pick <commit>`.
  Przy przenoszeniu sprawdź, czy nie przywraca starych nazw pamięci albo adresu ddd-firma.

## Kim jest użytkownik i jak z nim rozmawiać

- Maurycy, admin firmy DDD „Pogromcy Insektów” (dezynsekcja, deratyzacja). Nie jest programistą.
- **Zawsze odpowiadaj po polsku**, prostym językiem, bez żargonu. Pisze szybko, z literówkami: odczytuj intencję.
- **Przed zmianą wyglądu albo nowym ekranem pokaż podgląd lub prototyp** i poczekaj na „Tak, wprowadź”.
  Użytkownik wielokrotnie o to prosił („przed wprowadzeniem daj mi podgląd”).
- Gdy coś jest zaprojektowane słabo, sam proponuj lepsze rozwiązanie („Lepiej to wymyśl”).
- Po skończonej zmianie: testy, commit, push na `main` (publikacja), krótko po polsku co się zmieniło.

## Zasady bezpieczeństwa (ustalone, obowiązują zawsze)

- Nie wpisuj haseł, kluczy ani danych płatniczych. Nie zakładaj kont bez zgody. Nie akceptuj regulaminów bez wyraźnego „tak”.
- **Nigdy nie podawaj w czacie klucza `service_role`, `secret` ani hasła do bazy.** Klucz Google i klucze API też nie trafiają do czatu.
- Klucze do usług serwera (np. GUS/CEIDG) użytkownik wpisuje sam w Supabase → Edge Functions → Secrets.
- Dane klientów nie mogą być publiczne. Synchronizacja jest szyfrowana end-to-end, RLS na serwerze dzieli dane po regionach.
- **Zmiany w produkcyjnej bazie, migracje i wdrożenia funkcji serwera tylko po wyraźnej zgodzie.**
- Nie wylogowuj sesji użytkownika w przeglądarce.
- Wyszukiwarka NIP wysyła na zewnątrz tylko NIP.

## Technologia

- React 19 + TypeScript + Vite, PWA (HashRouter), dane lokalnie w IndexedDB (Dexie), testy Vitest, FullCalendar, pdfmake.
- Supabase: synchronizacja z szyfrowaniem E2E (jeden klucz danych firmy), RLS po regionach (oddziałach), `record_grants`.
  Migracje w `supabase/migrations`, testy SQL w `supabase/tests`, funkcje serwera `konta` i `mapy` w `supabase/functions`.
- Adres serwera i klucz publiczny: `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`.
  Lokalnie w `.env.local` (nie commitować), na GitHubie w Settings → Variables repozytorium. Workflow sprawdza je przed budową.
- Publikacja: push na `main` → GitHub Actions (testy → build → GitHub Pages).
- Podpowiedzi adresów: **bez Google**. W obecnej aplikacji Google Places jest wyłączone, a konto rozliczeniowe Google
  zamknięte (9.12.2026), bo użytkownik nie chce ryzyka kosztów. Tutaj `src/data/places.ts` nadal ma stary kod Google
  ze zmienną `VITE_GOOGLE_PLACES_KEY`. Zastąp go Photonem (zadanie w „Plan rozwoju” niżej), nie konfiguruj Google.

## Polecenia

```
npx tsc --noEmit -p .     # typy
npx vitest run            # testy (ok. 300)
npm run build             # budowa
```

Podgląd: `.claude/launch.json` ma serwer `firma-test` (port 5184, tryb `sandbox`, bez połączenia z serwerem firmy).
Testuj w nim na widoku telefonu (preset mobile). W trybie dev można zmieniać dane testowe przez
`await import('/src/data/repo.ts')` w konsoli.

Obserwowanie publikacji: `"/c/Program Files/GitHub CLI/gh.exe" run watch`.

## Sposób pracy i pułapki

- Commit po polsku, opisowy (co użytkownik zobaczy w aplikacji), na końcu
  `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.
- Skrypty w heredoc/template literal gubią ukośniki wsteczne (`/\D/g` → `/D/g`). Do kodu z regexami używaj narzędzia Edit.
- Nie uruchamiaj prettiera na całych plikach: projekt nie ma jego konfiguracji i przeformatuje cały plik.
- Gdy zmiana jest celowa, a stary test oczekuje starego zachowania, popraw test i napisz to w commicie.
- Przed ryzykowną zmianą zrób znacznik git, żeby dało się wrócić (np. `przed-wyszukiwarka-nip`).

## Ważne decyzje domenowe

- Płatności: gotówka, BLIK, przelew. Gotówka i BLIK mogą być razem (`gotowka_blik` + `blikPart`), raporty dzielą kwotę.
  Pola netto ⇄ brutto są połączone (VAT 23%).
- Faktura imienna z VAT: wystawiamy paragon i fakturę. Paragon można wysłać e-mailem albo SMS-em.
- Zlecenie z fakturą VAT nie zapisze się bez poprawnego NIP-u (`assertNip`).
- Tytuł przelewu = adres lokalu z miejscowością.
- Protokoły i faktury robi centrala (księgowa) w zakładce „Dokumenty”. Raporty wszystkich techników widzi tylko admin i księgowa.
- Trasy: 30 km/h po drodze (×1,3 długości), min. 15 min, +10 min na parkowanie, przy adresie znanym tylko do miejscowości min. 25 min.
  Ustawienie „Mój dzień pracy” (adres i godzina startu i końca) wpływa na propozycje terminów.
- Kilometrówka według wzoru ewidencji VAT.

## Plan rozwoju

Plan wdrożenia dla całej firmy (ok. 23 osoby, callcenter, role, wiele regionów):
https://claude.ai/artifact/37d7t9YmF8z1cv1GPLAa8V. To był wstęp do rozmowy.
Niczego z niego nie wprowadzaj bez wyraźnej decyzji użytkownika.

### Linki (przypięte w claude.ai, skróty na Pulpicie użytkownika)

- Aplikacja firmy: https://pogromcyinsektowapp-app.github.io/pogromcy-firma/
- Plan rozwoju: https://claude.ai/artifact/37d7t9YmF8z1cv1GPLAa8V
- Tablica ról „Kto co robi w aplikacji firmy” (Whiteboard, slug `2737e18d-ce38-408d-bd24-7f3d629c1b64`):
  https://claude.ai/artifact/5qtKQj8CyMpzDeCLM7Yh4X. Użytkownik przeciąga kafelki uprawnień do ról i pisze
  „tablica gotowa”: wtedy odczytaj układ (`db_list elements`, pozycje kafelków wobec pól ról) i pytania na dole
  (szara podpowiedź = odpowiedź niewpisana), a potem pokaż podgląd zmian ról w aplikacji.

### Role (decyzja z 10.12.2026)

Technik, szef (dwie osoby, główni całej firmy), admin aplikacji (manager), księgowa, callcenter.
Kierownika regionu nie ma. Kod zna dziś tylko `owner`/`technik`/`ksiegowosc`, więc szef, manager i callcenter
to nowe role: kto co może, wynika z tablicy ról.

### Decyzje już podjęte dla tej wersji

- **Podpowiedzi adresów z Photona (OpenStreetMap), nie z Google** (decyzja z 9.12.2026: „tę drugą alternatywę,
  nie od Google”). Photon udostępnia firma komoot: https://photon.komoot.io/api/?q=…&lang=pl,
  z ograniczeniem do Polski (bbox albo `osm_tag`/`layer`) i preferencją okolicy (`lat`, `lon` bazy technika).
  Jest darmowy, bez konta, karty i klucza, więc nie ma ryzyka kosztów.
  - Uczciwe użycie: zapytanie po przerwie w pisaniu (debounce ok. 500–1000 ms), od 3 znaków, wyniki zapamiętane.
  - Do Photona trafia tylko wpisany fragment adresu, bez danych klienta. Napisz to przy polu.
  - Wybór podpowiedzi wpisuje ulicę, numer, kod, miejscowość i dokładny punkt (`coordinates`), jak wcześniej Google.
  - OpenStreetMap ma słabsze numery domów na wsiach: zostaw ręczne wpisywanie i wklejanie linku z Map Google.
  - Przed wdrożeniem pokaż użytkownikowi podgląd.
- **Przenoszenie danych między aplikacjami (tylko admin)**, decyzja z 10.12.2026. W obecnej aplikacji jest już
  (commit `6f8483e` w ddd-firma): Kopie zapasowe → „Przenoszenie danych”. Daje zapis pliku do tej wersji i wgrywanie
  pliku z tej wersji z powrotem (scalanie: tylko nowe i nowsze, nic nie znika, migawka, zmiany idą na serwer).
  Tutaj trzeba:
  - przenieść ten commit (`git fetch obecna`, `git cherry-pick 6f8483e`) i odwrócić napisy: „Wgraj dane ze starej
    aplikacji” i „Zabierz dane do starej aplikacji”; widoczne tylko dla roli `owner`;
  - **pilnować zgodności pliku ze starą aplikacją**: format `ddd-firma-backup`, tabele `orders`, `visits`, `trips`,
    `attachments` i pozostałe z tymi samymi wymaganymi polami (`id`, `createdAt`, `updatedAt`, `deletedAt`,
    `orders.number` jako liczba, `visits.orderId`, `seq`, `amount`, `bonus` w groszach). Nowe pola i nowe tabele
    wolno dodawać, bo stara aplikacja je pomija. Nie zmieniaj nazw ani znaczenia istniejących pól bez osobnego
    eksportu „dla starej aplikacji”.
