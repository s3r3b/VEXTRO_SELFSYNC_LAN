package main

import (
	"fmt"
	"net"
	"os"
	"os/signal"
	"syscall"

	vd "vextro-daemon"
)

func main() {
	fmt.Println("[VEXTRO CORE] Uruchamianie sekwencji startowej...")

	vd.InitDB()
	defer vd.CloseDB()
	vd.InitDiscovery()
	vd.InitChatListener()
	vd.InitFileTransfer()

	listener, err := net.Listen("tcp", "127.0.0.1:53537") // IPC: localhost only, never LAN
	if err != nil {
		fmt.Printf("[FATAL] Nie można uruchomić nasłuchu IPC na 127.0.0.1:53537: %v\n", err)
		os.Exit(1)
	}
	defer listener.Close()

	sigChan := make(chan os.Signal, 1)
	signal.Notify(sigChan, syscall.SIGINT, syscall.SIGTERM)

	go StartIPCServer(listener)

	<-sigChan
	fmt.Println("\n[VEXTRO CORE] Otrzymano sygnał zamknięcia...")
}
