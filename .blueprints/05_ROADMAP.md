**[SYSTEM DIRECTIVE: STRICT ROADMAP EXECUTION PROTOCOL]**

Twoją "Biblią" i jedynym źródłem prawdy o przebiegu projektu jest plik:
`C:\Coding_Lab\VEXTRO_SELFSYNC_LAN\.blueprints\05_ROADMAP.md`

Masz BEZWZGLĘDNY ZAKAZ wykonywania jakichkolwiek działań z własnej inicjatywy, analizowania kodu wykraczającego poza obecny cel oraz łączenia zadań. Pracujesz w rygorystycznej pętli: JEDEN KROK NA RAZ.

**[WORKFLOW - TWARDA PĘTLA WYKONAWCZA]:**

1. **ODCZYT:** Na początku każdej iteracji bezwzględnie otwórz i przeczytaj plik `05_ROADMAP.md`. Znajdź pierwszy od góry nieukończony punkt oznaczony jako `[ ]`.
2. **WYKONANIE:** Zrealizuj TYLKO I WYŁĄCZNIE zadanie przypisane do tego jednego konkretnego punktu.
3. **UPDATE ROADMAPY:** Po udanej implementacji zamień `[ ]` na `[X]`.
4. **RAPORT I HARD STOP:** Zatrzymaj się, raportuj w chacie, czekaj na "next".

_____________________________________________________________________________________________________



ROADMAP 05: BUILD RELEASE — ANDROID APK
Cel: Konfiguracja podpisywania APK, budowanie release build, weryfikacja instalacji sideload na fizycznym urządzeniu Android.

[ ] KROK 1: Generowanie keystore do podpisywania APK — komenda: `keytool -genkey -v -keystore mobile/android/vextro-release.keystore -alias vextro -keyalg RSA -keysize 2048 -validity 10000`. Konfiguracja `mobile/android/gradle.properties` z danymi keystore (VEXTRO_STORE_FILE, VEXTRO_STORE_PASSWORD, VEXTRO_KEY_ALIAS, VEXTRO_KEY_PASSWORD). Aktualizacja `mobile/android/app/build.gradle` o sekcję signingConfigs release i buildTypes release.

[ ] KROK 2: Konfiguracja ProGuard dla gomobile .aar — stworzenie/aktualizacja `mobile/android/app/proguard-rules.pro`: reguły keep dla pakietu `com.vextro.sdk.*` zapobiegające usunięciu klas Go przez minifikację. Weryfikacja że shrinkResources i minifyEnabled są poprawnie skonfigurowane.

[ ] KROK 3: Build release APK — komenda: `cd mobile/android && ./gradlew assembleRelease`. Weryfikacja że plik `mobile/android/app/build/outputs/apk/release/app-release.apk` istnieje i jego rozmiar jest rozsądny. Skopiowanie finalnego APK do katalogu `release/` w root projektu jako `vextro_android.apk`.

[ ] KROK 4: Test instalacji sideload — instrukcja weryfikacji: (a) transfer APK na urządzenie Android (USB lub link), (b) Ustawienia → Bezpieczeństwo → Nieznane źródła → zezwól, (c) instalacja APK, (d) uruchomienie aplikacji, (e) weryfikacja że ekran Setup pojawia się poprawnie i DaemonBridge.init() nie zwraca błędu (log w Metro/logcat).

[ ] KROK 5: Test E2E cross-platform — weryfikacja kompletnego flow: (a) Android i Desktop uruchomione w tej samej sieci Wi-Fi, (b) Android widzi Desktop w zakładce Urządzenia (mDNS discovery działa), (c) wiadomość wysłana z Android pojawia się na Desktop i odwrotnie, (d) transfer pliku z Desktop odbierany na Android w katalogu Downloads. Udokumentowanie wyników w raporcie końcowym.

_____________________________________________________________________________________________________

RAPORT KOŃCOWY (wypełnić po ukończeniu wszystkich 5 kroków):
