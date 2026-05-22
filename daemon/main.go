package main

import (
	"encoding/json"
	"fmt"
	"net"
	"os"
	"os/signal"
	"strings"
	"syscall"
)

const (
	DefaultPort = "53535"
)

func main() {
	fmt.Println("[VEXTRO CORE] Uruchamianie sekwencji startowej...")

	InitDB()
	defer CloseDB()
	InitDiscovery()
	InitFileTransfer()

	listener, err := net.Listen("tcp", ":"+DefaultPort)
	if err != nil {
		fmt.Printf("[FATAL] Nie można uruchomić nasłuchu na porcie %s: %v\n", DefaultPort, err)
		os.Exit(1)
	}
	defer listener.Close()

	fmt.Printf("[VEXTRO CORE] Nasłuch TCP (IPC/CHAT) aktywny na porcie %s. Daemon gotowy.\n", DefaultPort)

	sigChan := make(chan os.Signal, 1)
	signal.Notify(sigChan, syscall.SIGINT, syscall.SIGTERM)

	go func() {
		for {
			conn, err := listener.Accept()
			if err != nil {
				continue
			}
			go handleConnection(conn)
		}
	}()

	<-sigChan
	fmt.Println("\n[VEXTRO CORE] Otrzymano sygnał zamknięcia...")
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
			"state": SystemState,
			"id":    LocalDeviceID,
			"type":  LocalDeviceType,
		}
		jsonData, _ := json.Marshal(statusData)
		conn.Write(jsonData)
		return
	}

	if strings.HasPrefix(cmd, "IPC_SET_DEVICE:") {
		data := strings.TrimPrefix(cmd, "IPC_SET_DEVICE:")
		parts := strings.SplitN(data, "|", 2)
		if len(parts) == 2 {
			err := SetIdentity(parts[0], parts[1])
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
		conn.Write([]byte(GetActiveNodesJSON()))
		return
	}

	if cmd == "IPC_GET_SAVED_DEVICES" {
		conn.Write([]byte(GetSavedDevicesJSON()))
		return
	}

	if strings.HasPrefix(cmd, "IPC_SAVE_DEVICE:") {
		data := strings.TrimPrefix(cmd, "IPC_SAVE_DEVICE:")
		parts := strings.SplitN(data, "|", 2)
		if len(parts) == 2 {
			err := SaveDevice(parts[0], parts[1])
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
		conn.Write([]byte(GetChatHistory()))
		return
	}

	if strings.HasPrefix(cmd, "IPC_SEND_MSG:") {
		msgContent := strings.TrimPrefix(cmd, "IPC_SEND_MSG:")
		if SystemState != StateReady {
			conn.Write([]byte("ERROR_NOT_READY"))
			return
		}
		AppendChatMessage(LocalDeviceID, msgContent)
		go BroadcastMessage(LocalDeviceID, msgContent)
		conn.Write([]byte("OK"))
		return
	}

	if strings.HasPrefix(cmd, "IPC_SEND_FILE:") {
		if SystemState != StateReady {
			conn.Write([]byte("ERROR_NOT_READY"))
			return
		}
		data := strings.TrimPrefix(cmd, "IPC_SEND_FILE:")
		parts := strings.SplitN(data, "|", 2)
		if len(parts) == 2 {
			go func() {
				err := SendFileToNode(parts[0], parts[1])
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
		settings, err := GetThemeSettings()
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
		err := SaveThemeSettings(themeMode)
		if err != nil {
			conn.Write([]byte("ERROR:" + err.Error()))
		} else {
			conn.Write([]byte("OK"))
		}
		return
	}

	// [ZMODYFIKOWANE] Odbieranie P2P - dodano powiadomienie
	if strings.HasPrefix(cmd, "P2P_RELAY_MSG:") {
		data := strings.TrimPrefix(cmd, "P2P_RELAY_MSG:")
		parts := strings.SplitN(data, "|", 2)
		if len(parts) == 2 {
			AppendChatMessage(parts[0], parts[1])
			// Wyświetlamy powiadomienie o nowej wiadomości
			NotifyUser("VEXTRO: Nowa wiadomość w LAN", fmt.Sprintf("Od %s: %s", parts[0], parts[1]))
		}
		return
	}

	if cmd == "IPC_SHUTDOWN" {
		fmt.Println("[VEXTRO CORE] Otrzymano krytyczny sygnał IPC_SHUTDOWN z zasobnika. Zamykanie...")
		conn.Write([]byte("SHUTTING_DOWN"))
		os.Exit(0)
		return
	}

	fmt.Printf("[VEXTRO CORE] [TX/RX] Nierozpoznany sygnał: %s\n", cmd)
}
