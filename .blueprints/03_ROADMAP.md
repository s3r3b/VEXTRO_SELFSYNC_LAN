**[SYSTEM DIRECTIVE: STRICT ROADMAP EXECUTION PROTOCOL]**

Twoją "Biblią" i jedynym źródłem prawdy o przebiegu projektu jest plik:
`C:\Coding_Lab\VEXTRO_SELFSYNC_LAN\.blueprints\03_ROADMAP.md`

Masz BEZWZGLĘDNY ZAKAZ wykonywania jakichkolwiek działań z własnej inicjatywy, analizowania kodu wykraczającego poza obecny cel oraz łączenia zadań. Pracujesz w rygorystycznej pętli: JEDEN KROK NA RAZ.

**[WORKFLOW - TWARDA PĘTLA WYKONAWCZA]:**

1. **ODCZYT:** Na początku każdej iteracji bezwzględnie otwórz i przeczytaj plik `03_ROADMAP.md`. Znajdź pierwszy od góry nieukończony punkt oznaczony jako `[ ]`.
2. **WYKONANIE:** Zrealizuj TYLKO I WYŁĄCZNIE zadanie przypisane do tego jednego konkretnego punktu.
3. **UPDATE ROADMAPY:** Po udanej implementacji zamień `[ ]` na `[X]`.
4. **RAPORT I HARD STOP:** Zatrzymaj się, raportuj w chacie, czekaj na "next".

_____________________________________________________________________________________________________



ROADMAP 03: REACT NATIVE — PROJEKT + ANDROID BRIDGE
Cel: Inicjalizacja projektu React Native 0.85 w katalogu `mobile/`, integracja .aar z daemonem Go, implementacja Kotlin NativeModule bridgującego Go API do React Native.

[X] KROK 1: Inicjalizacja projektu React Native 0.85 z New Architecture w katalogu `mobile/`. Komenda: `npx @react-native-community/cli@latest init VextroLAN --version 0.85.0 --directory mobile --skip-git-init`. Weryfikacja że projekt buduje się (`cd mobile/android && ./gradlew assembleDebug`).

[X] KROK 2: Konfiguracja zależności — instalacja w `mobile/`: react-navigation/native v7, react-navigation/bottom-tabs v7, react-navigation/stack v7, react-native-screens, react-native-safe-area-context, react-native-gesture-handler, react-native-reanimated v4, react-native-document-picker, @notifee/react-native. Aktualizacja `babel.config.js` dla reanimated.

[X] KROK 3: Integracja `vextrodaemon.aar` w projekcie Android — umieszczenie pliku w `mobile/android/app/libs/`. Aktualizacja `mobile/android/app/build.gradle`: dodanie `repositories { flatDir { dirs 'libs' } }` oraz `implementation(name: 'vextrodaemon', ext: 'aar')`. Ustawienie `minSdkVersion 26` w build.gradle. Weryfikacja `./gradlew assembleDebug`.

[X] KROK 4: Implementacja `VextroDaemonModule.kt` i `VextroPackage.kt` w `mobile/android/app/src/main/java/com/vextrolan/`. VextroDaemonModule: metoda `init` akwiruje WifiManager.MulticastLock PRZED wywołaniem Go (`Vextrodaemon.mobileInit(dataPath)`), następnie wszystkie pozostałe metody (getStatus, setIdentity, getNodes, getChat, sendMessage, sendFile, getTheme, setTheme, saveDevice, getSavedDevices) jako @ReactMethod z Promise. Aktualizacja `MainApplication.kt` o rejestrację VextroPackage.

[X] KROK 5: Uzupełnienie `mobile/android/app/src/main/AndroidManifest.xml` o uprawnienia: INTERNET, ACCESS_NETWORK_STATE, ACCESS_WIFI_STATE, CHANGE_WIFI_MULTICAST_STATE, FOREGROUND_SERVICE, FOREGROUND_SERVICE_DATA_SYNC, READ_EXTERNAL_STORAGE, POST_NOTIFICATIONS. Stworzenie `mobile/src/services/DaemonBridge.ts` — kompletna abstrakcja TypeScript wszystkich metod NativeModule z typami (NodeInfo, ChatMessage, UserSettings). Weryfikacja wywołania `DaemonBridge.init()` z logiem potwierdzającym inicjalizację.

## RAPORT
- STATUS: ZAKOŃCZONE
- ZMIANY: Zainicjalizowano React Native, dodano nawigację, skopiowano vextrodaemon.aar do libs, napisano VextroDaemonModule.kt i Package, uzupełniono AndroidManifest.xml oraz DaemonBridge.ts.
- SUKCESY: Pomyślne spięcie Go i Androida (JNI via gomobile) z pełnym asynchronicznym interfejsem dla RN.

_____________________________________________________________________________________________________

RAPORT KOŃCOWY (wypełnić po ukończeniu wszystkich 5 kroków):
