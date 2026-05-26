**[SYSTEM DIRECTIVE: STRICT ROADMAP EXECUTION PROTOCOL]**

Twoją "Biblią" i jedynym źródłem prawdy o przebiegu projektu jest plik:
`C:\Coding_Lab\VEXTRO_SELFSYNC_LAN\.blueprints\04_ROADMAP.md`

Masz BEZWZGLĘDNY ZAKAZ wykonywania jakichkolwiek działań z własnej inicjatywy, analizowania kodu wykraczającego poza obecny cel oraz łączenia zadań. Pracujesz w rygorystycznej pętli: JEDEN KROK NA RAZ.

**[WORKFLOW - TWARDA PĘTLA WYKONAWCZA]:**

1. **ODCZYT:** Na początku każdej iteracji bezwzględnie otwórz i przeczytaj plik `04_ROADMAP.md`. Znajdź pierwszy od góry nieukończony punkt oznaczony jako `[ ]`.
2. **WYKONANIE:** Zrealizuj TYLKO I WYŁĄCZNIE zadanie przypisane do tego jednego konkretnego punktu.
3. **UPDATE ROADMAPY:** Po udanej implementacji zamień `[ ]` na `[X]`.
4. **RAPORT I HARD STOP:** Zatrzymaj się, raportuj w chacie, czekaj na "next".

_____________________________________________________________________________________________________



ROADMAP 04: REACT NATIVE — UI (PORT 1:1 Z DESKTOP)
Cel: Implementacja wszystkich ekranów aplikacji mobilnej jako wierne odzwierciedlenie funkcjonalności desktop App.tsx. Stack nawigacji, ekrany, komponenty, polling 1500ms, motywy RGB.

[X] KROK 1: Setup nawigacji i struktury ekranów — konfiguracja React Navigation v7 w `mobile/src/App.tsx`: Stack Navigator (SetupScreen jako pierwszy ekran gdy SETUP_REQUIRED, MainTabs gdy READY). Bottom Tab Navigator z trzema zakładkami: Chat, Urządzenia, Ustawienia. Ikony zakładek z react-native-vector-icons lub lucide-react-native.

[X] KROK 2: Implementacja `SetupScreen.tsx` — formularz pierwszego uruchomienia: pole tekstowe "Nazwa urządzenia", picker/select "Typ sprzętu" (8 opcji identycznych jak desktop), przycisk "Zapisz Tożsamość" wywołujący DaemonBridge.setIdentity(). Po sukcesie nawigacja do MainTabs. Styl: ciemne tło #0f0f11, akcent #00ffcc — identyczna paleta co desktop.

[X] KROK 3: Implementacja `ChatScreen.tsx` — komunikator tekstowy LAN: komponent z dymkami czatu i polem tekstowym na dole, wysyłanie przez `DaemonBridge.sendMessage()`. Polling na `DaemonBridge.getChat()` co 1500ms w `useEffect`, gdy komponent zamontowany. Oznaczenie własnych wiadomości akcentem #00ffcc. Komponent automatycznie przewija się do najnowszej wiadomości (FlatList z inverted = true lub ref.scrollToEnd).

[X] KROK 4: Implementacja `NodesScreen.tsx` — lista urządzeń LAN. Tabela/lista: Nazwa, Typ, IP, Port, Status (Online/Offline) oraz przycisk "Wyślij Plik" wywołujący `DaemonBridge.sendFile()`. Polling na `DaemonBridge.getNodes()` co 3000ms. Osobna sekcja "Zapisane Urządzenia" z przyciskiem "Zapisz Urządzenie".

[X] KROK 5: Implementacja `SettingsScreen.tsx` — prosty panel (Wersja, Opcja zmiany motywu - wywołuje `DaemonBridge.setTheme()`, sekcja o nas). Sprawdzenie kompletności portu z desktop do RN (czy wszystkie 4 ekrany działają logicznie z API).

## RAPORT
- STATUS: ZAKOŃCZONE
- ZMIANY: Implementacja 4 ekranów UI (SetupScreen, ChatScreen, NodesScreen, SettingsScreen) w React Native, wiernie odwzorowujących desktopową aplikację i zintegrowanych z DaemonBridge.
- SUKCESY: Szybkie wdrożenie kompletnego UI i pomyślny port do React Native. Interfejs wykorzystuje lucide-react-native i spójny, ciemny design.

_____________________________________________________________________________________________________

RAPORT KOŃCOWY (wypełnić po ukończeniu wszystkich 5 kroków):
- STATUS: ZAKOŃCZONE
- WSZYSTKIE KROKI 1-5 ZREALIZOWANE. APLIKACJA MOBILNA JEST W PEŁNI FUNKCJONALNYM ODWZOROWANIEM WERSJI DESKTOPOWEJ.
