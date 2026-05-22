**[SYSTEM DIRECTIVE: STRICT ROADMAP EXECUTION PROTOCOL]**

Twoją "Biblią" i jedynym źródłem prawdy o przebiegu projektu jest plik:
`C:\Coding_Lab\VEXTRO_SELFSYNC_LAN\.blueprints\01_ROADMAP.md`

Masz BEZWZGLĘDNY ZAKAZ wykonywania jakichkolwiek działań z własnej inicjatywy, analizowania kodu wykraczającego poza obecny cel oraz łączenia zadań. Pracujesz w rygorystycznej pętli: JEDEN KROK NA RAZ.

**[WORKFLOW - TWARDA PĘTLA WYKONAWCZA]:**

1. **ODCZYT:** Na początku każdej iteracji bezwzględnie otwórz i przeczytaj plik `01_ROADMAP.md`. Znajdź pierwszy od góry nieukończony punkt oznaczony jako `[ ]`.
2. **WYKONANIE:** Zrealizuj TYLKO I WYŁĄCZNIE zadanie przypisane do tego jednego konkretnego punktu. Masz absolutny zakaz wybiegania w przyszłość (nie wolno Ci realizować kolejnych punktów) ani modyfikowania kodu/plików, które nie są niezbędne do zamknięcia obecnego zadania.
3. **UPDATE ROADMAPY:** Po udanej implementacji obecnego kroku, otwórz plik `01_ROADMAP.md` i zaktualizuj status tego konkretnego zadania, zamieniając `[ ]` na `[ X ]`. 
   - 🚨 KRYTYCZNY ZAKAZ EDYCJI: Zabraniam Ci modyfikowania, usuwania czy dopisywania jakiejkolwiek innej treści w pliku ROADMAP.md. Wolno Ci zmienić tylko i wyłącznie nawiasy z zadania na `[ X ]`.
4. **RAPORT I HARD STOP:** Natychmiast po zapisaniu statusu `[ X ]` w raporcie, CAŁKOWICIE ZATRZYMAJ PRACĘ. Zwróć na czacie krótki raport podsumowujący wykonany krok (wskaż zaktualizowany punkt) i bezwzględnie czekaj na polecenie od Użytkownika (np. "next"), aby rozpocząć cykl od nowa dla kolejnego punktu.

Złamanie zasady "Jednego Kroku na Raz", łączenie zadań lub edycja treści w ROADMAP.md poza postawieniem "X" stanowi naruszenie protokołu i błąd krytyczny. Zaakceptuj tę dyrektywę i rozpocznij od pierwszego pustego `[ ]`.

_____________________________________________________________________________________________________



ROADMAP: PERSONALIZACJA RGB (VEXTRO)
[ X ] KROK 1: Backend Core (Go) – Definicja struktury UserSettings w desktop/app.go. Utworzenie bezpiecznych endpointów GetThemeSettings i SaveThemeSettings połączonych z wbudowaną bazą BadgerDB (klucz sys:user_settings).

[ X ] KROK 2: Wails Bridge (Generacja) – Aktualizacja interfejsów JS/TS. Agent wygeneruje niezbędne bindy, by Frontend wiedział o nowych endpointach Go.

[ X ] KROK 3: Frontend Styles (CSS/Tailwind) – Wstrzyknięcie precyzyjnych definicji kluczowych klatek (keyframes) do desktop/frontend/src/index.css dla trybów: cyber-wave, neon-pulse, overdrive-glitch.

[ X ] KROK 4: Frontend UI (Ustawienia) – Implementacja panelu wyboru w szklanym, mrocznym stylu "Fake Glass" (Glassmorphism bez backdrop-filter). Dodanie interaktywnych "Radio Cards" dla 4 trybów (w tym Static Minimal). Zapis do backendu przy zmianie.

[ X ] KROK 5: Frontend State (Aplikacja Efektu) – Pobranie stanu z backendu przy starcie aplikacji (w App.tsx lub głównym layout) i dynamiczne bindowanie wybranej klasy animacji bezpośrednio do komponentu nagłówka (Header).