//go:build !mobile

package main

import (
	"encoding/json"
	"fmt"
	"net"
	"strings"

	vd "vextro-daemon"
)

func StartIPCServer(listener net.Listener) {
	fmt.Printf("[VEXTRO CORE] Nasłuch IPC aktywny na 127.0.0.1:53537. Daemon gotowy.\n")
	for {
		conn, err := listener.Accept()
		if err != nil {
			continue
		}
		go handleConnection(conn)
	}
}

func handleConnection(conn net.Conn) {
	defer conn.Close()
	buffer := make([]byte, 8192)
	n, err := conn.Read(buffer)
	if err != nil {
		return
	}

	cmd := strings.TrimSpace(string(buffer[:n]))

	if cmd == "IPC_GET_STATUS" {
		statusData := map[string]string{
			"state": vd.SystemState,
			"uuid":  vd.LocalUUID,
			"id":    vd.LocalDeviceID,
			"type":  vd.LocalDeviceType,
		}
		jsonData, _ := json.Marshal(statusData)
		conn.Write(jsonData)
		return
	}

	if strings.HasPrefix(cmd, "IPC_SET_DEVICE:") {
		data := strings.TrimPrefix(cmd, "IPC_SET_DEVICE:")
		parts := strings.SplitN(data, "|", 2)
		if len(parts) == 2 {
			err := vd.SetIdentity(parts[0], parts[1])
			if err != nil {
				conn.Write([]byte("ERROR:" + err.Error()))
			} else {
				conn.Write([]byte("OK"))
			}
		} else {
			conn.Write([]byte("ERROR_MALFORMED"))
		}
		return
	}

	if cmd == "IPC_GET_NODES" {
		conn.Write([]byte(vd.GetActiveNodesJSON()))
		return
	}

	if cmd == "IPC_GET_SAVED_DEVICES" {
		conn.Write([]byte(vd.GetSavedDevicesJSON()))
		return
	}

	if strings.HasPrefix(cmd, "IPC_SAVE_DEVICE:") {
		data := strings.TrimPrefix(cmd, "IPC_SAVE_DEVICE:")
		parts := strings.SplitN(data, "|", 2)
		if len(parts) == 2 {
			err := vd.SaveDevice(parts[0], parts[1])
			if err != nil {
				conn.Write([]byte("ERROR:" + err.Error()))
			} else {
				conn.Write([]byte("OK"))
			}
		} else {
			conn.Write([]byte("ERROR_MALFORMED"))
		}
		return
	}

	if cmd == "IPC_GET_CHAT" {
		conn.Write([]byte(vd.GetChatHistory()))
		return
	}

	if strings.HasPrefix(cmd, "IPC_SEND_MSG:") {
		msgContent := strings.TrimPrefix(cmd, "IPC_SEND_MSG:")
		if vd.SystemState != vd.StateReady {
			conn.Write([]byte("ERROR_NOT_READY"))
			return
		}
		vd.AppendChatMessage(vd.LocalDeviceID, msgContent)
		go vd.BroadcastMessage(vd.LocalDeviceID, msgContent)
		conn.Write([]byte("OK"))
		return
	}

	if strings.HasPrefix(cmd, "IPC_SEND_FILE:") {
		if vd.SystemState != vd.StateReady {
			conn.Write([]byte("ERROR_NOT_READY"))
			return
		}
		data := strings.TrimPrefix(cmd, "IPC_SEND_FILE:")
		parts := strings.SplitN(data, "|", 2)
		if len(parts) == 2 {
			go func() {
				err := vd.SendFileToNode(parts[0], parts[1])
				if err != nil {
					fmt.Printf("[VEXTRO CORE] Błąd transferu: %v\n", err)
				}
			}()
			conn.Write([]byte("TRANSFER_STARTED"))
		} else {
			conn.Write([]byte("ERROR_MALFORMED"))
		}
		return
	}

	if cmd == "IPC_GET_THEME" {
		settings, err := vd.GetThemeSettings()
		if err != nil {
			conn.Write([]byte(`{"themeMode":"static-minimal"}`))
			return
		}
		jsonData, _ := json.Marshal(settings)
		conn.Write(jsonData)
		return
	}

	if strings.HasPrefix(cmd, "IPC_SET_THEME:") {
		themeMode := strings.TrimPrefix(cmd, "IPC_SET_THEME:")
		err := vd.SaveThemeSettings(themeMode)
		if err != nil {
			conn.Write([]byte("ERROR:" + err.Error()))
		} else {
			conn.Write([]byte("OK"))
		}
		return
	}

	if cmd == "IPC_PAIR_CODE" {
		conn.Write([]byte(vd.GeneratePairingCode()))
		return
	}

	if strings.HasPrefix(cmd, "IPC_PAIR_REQUEST:") {
		parts := strings.SplitN(strings.TrimPrefix(cmd, "IPC_PAIR_REQUEST:"), "|", 2)
		if len(parts) == 2 {
			if err := vd.RequestPairing(parts[0], parts[1]); err != nil {
				conn.Write([]byte("ERROR:" + err.Error()))
			} else {
				conn.Write([]byte("OK"))
			}
		} else {
			conn.Write([]byte("ERROR_MALFORMED"))
		}
		return
	}

	if cmd == "IPC_GET_TRUSTED" {
		conn.Write([]byte(vd.GetTrustedDevicesJSON()))
		return
	}

	if cmd == "IPC_RESET_IDENTITY" {
		if err := vd.ResetIdentity(); err != nil {
			conn.Write([]byte("ERROR:" + err.Error()))
		} else {
			conn.Write([]byte("OK"))
		}
		return
	}

	if cmd == "IPC_SHUTDOWN" {
		fmt.Println("[VEXTRO CORE] Otrzymano krytyczny sygnał IPC_SHUTDOWN z zasobnika. Zamykanie...")
		conn.Write([]byte("SHUTTING_DOWN"))
		return
	}

	fmt.Printf("[VEXTRO CORE] [TX/RX] Nierozpoznany sygnał: %s\n", cmd)
}
