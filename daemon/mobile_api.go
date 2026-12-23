//go:build mobile

package vextrodaemon

import (
	"encoding/json"
	"fmt"
)

// MobileInit inicjalizuje daemon dla środowiska mobilnego.
// appDataPath — ścieżka do katalogu danych aplikacji (np. Android Context.getFilesDir()).
// Musi być wywołane jako pierwsze przed wszystkimi innymi funkcjami Mobile*.
func MobileInit(appDataPath string) error {
	if err := initDB(appDataPath); err != nil {
		return fmt.Errorf("mobile init db: %w", err)
	}
	InitDiscovery()
	InitChatListener()
	InitFileTransfer()
	return nil
}

// MobileGetStatus zwraca aktualny stan daemona jako JSON:
//
//	{"state":"READY"|"SETUP_REQUIRED","id":"<name>","type":"<devType>"}
func MobileGetStatus() string {
	data := map[string]string{
		"state": SystemState,
		"uuid":  LocalUUID,
		"id":    LocalDeviceID,
		"type":  LocalDeviceType,
	}
	b, _ := json.Marshal(data)
	return string(b)
}

// MobileSetIdentity ustawia tożsamość urządzenia.
// Zwraca "OK" lub "ERROR:<msg>".
func MobileSetIdentity(name string, deviceType string) string {
	if err := SetIdentity(name, deviceType); err != nil {
		return "ERROR:" + err.Error()
	}
	return "OK"
}

// MobileGetNodes zwraca listę aktywnych węzłów LAN jako JSON.
func MobileGetNodes() string {
	return GetActiveNodesJSON()
}

// MobileGetChat zwraca historię czatu jako JSON.
func MobileGetChat() string {
	return GetChatHistory()
}

// MobileSendMessage wysyła wiadomość do wszystkich węzłów LAN.
// Zwraca "OK", "ERROR_NOT_READY" lub "ERROR:<msg>".
func MobileSendMessage(msg string) string {
	if SystemState != StateReady {
		return "ERROR_NOT_READY"
	}
	if err := AppendChatMessage(LocalDeviceID, msg); err != nil {
		return "ERROR:" + err.Error()
	}
	go BroadcastMessage(LocalDeviceID, msg)
	return "OK"
}

// MobileSendFile inicjuje transfer pliku do wskazanego węzła.
// targetID — DeviceID węzła docelowego.
// filePath — pełna ścieżka do pliku na urządzeniu.
// Zwraca "TRANSFER_STARTED" lub "ERROR:<msg>".
func MobileSendFile(targetID string, filePath string) string {
	if SystemState != StateReady {
		return "ERROR_NOT_READY"
	}
	go func() {
		if err := SendFileToNode(targetID, filePath); err != nil {
			fmt.Printf("[VEXTRO MOBILE] Błąd transferu: %v\n", err)
		}
	}()
	return "TRANSFER_STARTED"
}

// MobileGetTheme zwraca aktualny motyw jako JSON.
// Fallback: {"themeMode":"static-minimal"}.
func MobileGetTheme() string {
	settings, err := GetThemeSettings()
	if err != nil {
		return `{"themeMode":"static-minimal"}`
	}
	b, _ := json.Marshal(settings)
	return string(b)
}

// MobileSetTheme zapisuje wybrany tryb motywu.
// Zwraca "OK" lub "ERROR:<msg>".
func MobileSetTheme(mode string) string {
	if err := SaveThemeSettings(mode); err != nil {
		return "ERROR:" + err.Error()
	}
	return "OK"
}

// MobileSaveDevice zapisuje urządzenie do książki adresowej.
// Zwraca "OK" lub "ERROR:<msg>".
func MobileSaveDevice(id string, devType string) string {
	if err := SaveDevice(id, devType); err != nil {
		return "ERROR:" + err.Error()
	}
	return "OK"
}

// MobileGetSavedDevices zwraca zapisane urządzenia jako JSON.
func MobileGetSavedDevices() string {
	return GetSavedDevicesJSON()
}

// MobileGeneratePairingCode zwraca 6-cyfrowy kod parowania (5 min, jednorazowy).
func MobileGeneratePairingCode() string { return GeneratePairingCode() }

// MobileRequestPairing paruje z węzłem o danym UUID używając kodu z jego ekranu.
func MobileRequestPairing(targetUUID, code string) string {
	if err := RequestPairing(targetUUID, code); err != nil {
		return "ERROR:" + err.Error()
	}
	return "OK"
}

// MobileGetTrustedDevices zwraca sparowane urządzenia jako JSON.
func MobileGetTrustedDevices() string { return GetTrustedDevicesJSON() }

// MobileResetIdentity czyści nazwę/typ (UUID i parowania zostają).
func MobileResetIdentity() string {
	if err := ResetIdentity(); err != nil {
		return "ERROR:" + err.Error()
	}
	return "OK"
}
