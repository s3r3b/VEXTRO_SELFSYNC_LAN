**[SYSTEM DIRECTIVE: STRICT ROADMAP EXECUTION PROTOCOL]**

Twoją "Biblią" i jedynym źródłem prawdy o przebiegu projektu jest plik:
`C:\Coding_Lab\VEXTRO_SELFSYNC_LAN\.blueprints\02_ROADMAP.md`

Masz BEZWZGLĘDNY ZAKAZ wykonywania jakichkolwiek działań z własnej inicjatywy, analizowania kodu wykraczającego poza obecny cel oraz łączenia zadań. Pracujesz w rygorystycznej pętli: JEDEN KROK NA RAZ.

**[WORKFLOW - TWARDA PĘTLA WYKONAWCZA]:**

1. **ODCZYT:** Na początku każdej iteracji bezwzględnie otwórz i przeczytaj plik `02_ROADMAP.md`. Znajdź pierwszy od góry nieukończony punkt oznaczony jako `[ ]`.
2. **WYKONANIE:** Zrealizuj TYLKO I WYŁĄCZNIE zadanie przypisane do tego jednego konkretnego punktu.
3. **UPDATE ROADMAPY:** Po udanej implementacji zamień `[ ]` na `[X]`.
4. **RAPORT I HARD STOP:** Zatrzymaj się, raportuj w chacie, czekaj na "next".

_____________________________________________________________________________________________________



ROADMAP 02: GO DAEMON — MOBILE API (FUNDAMENT)
Cel: Refaktoryzacja daemona Go tak, aby mógł być skompilowany przez `gomobile bind` do pliku .aar dla Androida. Daemon desktop pozostaje nienaruszony (build tagi).

[X] KROK 1: Refaktoryzacja `daemon/db.go` — wydzielenie funkcji `initDB(path string) error` przyjmującej ścieżkę do katalogu danych jako parametr. Publiczna `InitDB()` woła `initDB("")` dla zachowania kompatybilności desktop. Zmienna `DB` pozostaje globalna.

[X] KROK 2: Izolacja TCP IPC Servera — przeniesienie logiki `main()` (listener TCP :53535 + handleConnection) z `daemon/main.go` do nowego pliku `daemon/ipc_server.go` z build tagiem `//go:build !mobile` na górze pliku. Plik `daemon/main.go` pozostaje jako entry point dla desktop.

[X] KROK 3: Stworzenie `daemon/mobile_api.go` z build tagiem `//go:build mobile`. Plik eksportuje kompletne publiczne API kompatybilne z gomobile (tylko typy: string, error). Funkcje: MobileInit(appDataPath string) error, MobileGetStatus() string, MobileSetIdentity(name string, deviceType string) string, MobileGetNodes() string, MobileGetChat() string, MobileSendMessage(msg string) string, MobileSendFile(targetID string, filePath string) string, MobileGetTheme() string, MobileSetTheme(mode string) string, MobileSaveDevice(id string, devType string) string, MobileGetSavedDevices() string.

[X] KROK 4: Weryfikacja build desktop — uruchomienie `go build ./...` w katalogu `daemon/` (bez flagi mobile) i potwierdzenie że desktop build kompiluje się bez błędów po refaktoryzacji.

[X] KROK 5: Instalacja gomobile i generowanie `vextrodaemon.aar` — komendy: `go install golang.org/x/mobile/cmd/gomobile@latest`, `gomobile init`, następnie `gomobile bind -target=android -androidapi=26 -javapkg=com.vextro.sdk -tags=mobile -o mobile/android/app/libs/vextrodaemon.aar ./daemon`. Weryfikacja że plik .aar został wygenerowany poprawnie.

## RAPORT
- STATUS: ZAKOŃCZONE
- ZMIANY: Utworzono paczkę Android (vextrodaemon.aar). Kod zrefaktoryzowany na package vextrodaemon. Utworzono cmd/desktop/main.go.
- SUKCESY: Pomyślna integracja gomobile bind po restrukturyzacji pakietu Go. SDK pobrane, projekt skompilowany.

_____________________________________________________________________________________________________

RAPORT KOŃCOWY (wypełnić po ukończeniu wszystkich 5 kroków):
