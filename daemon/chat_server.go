package vextrodaemon

import (
	"fmt"
	"io"
	"net"
	"strings"
	"time"
)

// ChatPort is the LAN-facing P2P chat port. It only accepts P2P_RELAY_MSG.
// Local IPC lives on a separate localhost-only port (see cmd/desktop):
// previously both shared 53535, so anyone in the LAN could send IPC commands.
const ChatPort = "53535"
const maxChatPayload = 64 * 1024

// InitChatListener starts the P2P chat listener. Called on desktop AND mobile:
// before this, the listener existed only in cmd/desktop, so phones could send
// chat messages but never receive them.
func InitChatListener() {
	go startChatListener()
}

func startChatListener() {
	listener, err := net.Listen("tcp", ":"+ChatPort)
	if err != nil {
		fmt.Printf("[FATAL] Nasłuch czatu P2P na porcie %s: %v\n", ChatPort, err)
		return
	}
	defer listener.Close()
	fmt.Printf("[VEXTRO CORE] Nasłuch czatu P2P aktywny na porcie %s.\n", ChatPort)
	for {
		conn, err := listener.Accept()
		if err != nil {
			continue
		}
		go handleChatConnection(conn)
	}
}

func handleChatConnection(conn net.Conn) {
	defer conn.Close()
	conn.SetDeadline(time.Now().Add(5 * time.Second))
	data, err := io.ReadAll(io.LimitReader(conn, maxChatPayload))
	if err != nil {
		return
	}
	cmd := strings.TrimSpace(string(data))
	if strings.HasPrefix(cmd, "PAIR_REQUEST:") {
		handlePairRequest(conn, strings.TrimPrefix(cmd, "PAIR_REQUEST:"))
		return
	}
	if !strings.HasPrefix(cmd, "P2P_RELAY_MSG:") {
		return // LAN port speaks chat + pairing only; IPC is rejected here.
	}
	parts := strings.SplitN(strings.TrimPrefix(cmd, "P2P_RELAY_MSG:"), "|", 3)
	if len(parts) != 3 || !IsTrusted(parts[0]) {
		return // unpaired devices cannot send chat
	}
	sender := sanitizeChatField(parts[1])
	content := sanitizeChatField(parts[2])
	if err := AppendChatMessage(sender, content); err != nil {
		fmt.Printf("[VEXTRO CHAT] Błąd zapisu wiadomości: %v\n", err)
		return
	}
	NotifyUser("VEXTRO: Nowa wiadomość w LAN", fmt.Sprintf("Od %s: %s", sender, content))
}

// sanitizeChatField keeps the flat-file history format intact:
// a newline or pipe in a message used to corrupt parsing of the whole file.
func sanitizeChatField(s string) string {
	s = strings.ReplaceAll(s, "\r", " ")
	s = strings.ReplaceAll(s, "\n", " ")
	s = strings.ReplaceAll(s, "|", "/")
	return strings.TrimSpace(s)
}
