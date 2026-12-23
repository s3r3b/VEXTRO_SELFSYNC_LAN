package vextrodaemon

import (
	"crypto/rand"
	"crypto/sha256"
	"crypto/subtle"
	"encoding/hex"
	"encoding/json"
	"fmt"
	"io"
	"math/big"
	"net"
	"strings"
	"sync"
	"time"

	badger "github.com/dgraph-io/badger/v4"
)

// Pairing: device A shows a 6-digit code (valid 5 minutes, single use).
// Device B sends PAIR_REQUEST with the code; on match both store each
// other as trusted. Chat and file transfer accept only trusted UUIDs.
var (
	pairMu       sync.Mutex
	pairCodeHash string
	pairExpiry   time.Time
)

// GeneratePairingCode returns a fresh 6-digit code to show the user.
func GeneratePairingCode() string {
	n, err := rand.Int(rand.Reader, big.NewInt(1000000))
	if err != nil {
		return ""
	}
	code := fmt.Sprintf("%06d", n.Int64())
	sum := sha256.Sum256([]byte(code))
	pairMu.Lock()
	pairCodeHash = hex.EncodeToString(sum[:])
	pairExpiry = time.Now().Add(5 * time.Minute)
	pairMu.Unlock()
	return code
}

func consumePairingCode(code string) bool {
	sum := sha256.Sum256([]byte(code))
	hash := hex.EncodeToString(sum[:])
	pairMu.Lock()
	defer pairMu.Unlock()
	if pairCodeHash == "" || time.Now().After(pairExpiry) {
		return false
	}
	ok := subtle.ConstantTimeCompare([]byte(hash), []byte(pairCodeHash)) == 1
	if ok {
		pairCodeHash = "" // single use
	}
	return ok
}

type TrustedDevice struct {
	UUID string `json:"uuid"`
	Name string `json:"name"`
	Type string `json:"type"`
}

func SaveTrustedDevice(uuid, name, devType string) error {
	data, _ := json.Marshal(TrustedDevice{UUID: uuid, Name: name, Type: devType})
	return DB.Update(func(txn *badger.Txn) error {
		return txn.Set([]byte("trusted_device_"+uuid), data)
	})
}

func IsTrusted(uuid string) bool {
	if uuid == "" {
		return false
	}
	if uuid == LocalUUID {
		return true
	}
	err := DB.View(func(txn *badger.Txn) error {
		_, err := txn.Get([]byte("trusted_device_" + uuid))
		return err
	})
	return err == nil
}

func GetTrustedDevicesJSON() string {
	devices := []TrustedDevice{}
	_ = DB.View(func(txn *badger.Txn) error {
		opts := badger.DefaultIteratorOptions
		opts.PrefetchValues = true
		it := txn.NewIterator(opts)
		defer it.Close()
		prefix := []byte("trusted_device_")
		for it.Seek(prefix); it.ValidForPrefix(prefix); it.Next() {
			_ = it.Item().Value(func(val []byte) error {
				var d TrustedDevice
				if json.Unmarshal(val, &d) == nil {
					devices = append(devices, d)
				}
				return nil
			})
		}
		return nil
	})
	data, _ := json.Marshal(devices)
	return string(data)
}

// handlePairRequest runs on the chat port: PAIR_REQUEST:uuid|name|type|code
func handlePairRequest(conn net.Conn, payload string) {
	parts := strings.Split(payload, "|")
	if len(parts) != 4 {
		conn.Write([]byte("PAIR_ERROR"))
		return
	}
	uuid, name, devType, code := parts[0], sanitizeChatField(parts[1]), parts[2], parts[3]
	if uuid == "" || uuid == LocalUUID || !consumePairingCode(code) {
		conn.Write([]byte("PAIR_ERROR"))
		return
	}
	if err := SaveTrustedDevice(uuid, name, devType); err != nil {
		conn.Write([]byte("PAIR_ERROR"))
		return
	}
	NotifyUser("VEXTRO: Sparowano urządzenie", name)
	conn.Write([]byte(fmt.Sprintf("PAIR_OK:%s|%s|%s", LocalUUID, LocalDeviceID, LocalDeviceType)))
}

// RequestPairing pairs this device with the node showing the code.
func RequestPairing(targetUUID, code string) error {
	nodes := GetActiveNodes()
	addr, exists := nodes[targetUUID]
	if !exists {
		return fmt.Errorf("węzeł offline lub nieznany: %s", targetUUID)
	}
	host, _, _ := net.SplitHostPort(addr)
	conn, err := net.DialTimeout("tcp", net.JoinHostPort(host, ChatPort), 3*time.Second)
	if err != nil {
		return err
	}
	defer conn.Close()
	conn.SetDeadline(time.Now().Add(5 * time.Second))
	fmt.Fprintf(conn, "PAIR_REQUEST:%s|%s|%s|%s", LocalUUID, LocalDeviceID, LocalDeviceType, code)
	data, err := io.ReadAll(io.LimitReader(conn, 4096))
	if err != nil {
		return err
	}
	resp := strings.TrimSpace(string(data))
	if !strings.HasPrefix(resp, "PAIR_OK:") {
		return fmt.Errorf("parowanie odrzucone (zły lub wygasły kod)")
	}
	parts := strings.Split(strings.TrimPrefix(resp, "PAIR_OK:"), "|")
	if len(parts) != 3 {
		return fmt.Errorf("nieprawidłowa odpowiedź parowania")
	}
	return SaveTrustedDevice(parts[0], sanitizeChatField(parts[1]), parts[2])
}

// IsSavedByName reports whether a legacy (pre-UUID) device name is in the
// address book. Legacy chat is accepted only from saved names: a temporary
// compatibility bridge, weaker than pairing, removed once all devices update.
func IsSavedByName(name string) bool {
	err := DB.View(func(txn *badger.Txn) error {
		_, err := txn.Get([]byte("saved_device_" + name))
		return err
	})
	return err == nil
}
