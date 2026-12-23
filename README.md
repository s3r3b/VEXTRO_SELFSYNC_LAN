# VEXTRO SelfSync LAN

Synchronizacja i komunikacja między własnymi urządzeniami w sieci lokalnej —
bez serwera centralnego i bez chmury. Część ekosystemu **VEXTRO Lab**.

## Jak to działa

- **Discovery**: urządzenia ogłaszają się w LAN (multicast UDP) i widzą się nawzajem
- **Czat**: współdzielony widok rozmowy, wiadomości P2P po TCP (port 53535)
- **Transfer plików**: bezpośredni TCP (port 53536), docelowo chunking + hash
  i wznawianie dla plików >5 GB
- **Daemon w Go** współdzielony między desktop (Wails) i mobile (gomobile `.aar`)
- **BadgerDB** na tożsamość, ustawienia i książkę adresową urządzeń

Porty: 53535 czat P2P (LAN), 53536 transfer plików (LAN),
53537 IPC desktop-daemon (tylko 127.0.0.1).

## Struktura

- `daemon/` — rdzeń w Go (discovery, czat, transfer, baza)
- `desktop/` — aplikacja Wails (Go + React/TypeScript), tray
- `mobile/` — React Native, daemon jako biblioteka gomobile
- `.blueprints/` — stack i roadmapy projektu

## Budowanie

Wymaga Go, Node.js; desktop dodatkowo Wails CLI, mobile Android SDK + gomobile.
Szczegóły stacku: `.blueprints/00_TECH_STACK.md`.

## Status

Wczesny rozwój (1.3.x). Znane ograniczenia i plan napraw: przegląd kodu
z 2026-12-23 — parowanie urządzeń, autoryzacja transferu, prawdziwe mDNS.
