package vextrodaemon

import (
	"encoding/json"
	"fmt"
	"net"
	"strings"
	"sync"
	"time"

	badger "github.com/dgraph-io/badger/v4"
)

const DefaultPort = "53535"
const mDNSIPv4 = "224.0.0.251:5353"

const (
	StateSetupRequired = "SETUP_REQUIRED"
	StateReady         = "READY"
)

type NodeInfo struct {
	UUID       string `json:"uuid"`        // Stabilna tożsamość urządzenia
	DeviceID   string `json:"device_id"`   // Nazwa wyświetlana (etykieta)
	DeviceType string `json:"device_type"` // Wymagany typ np. pc-windows
	Status     string `json:"status"`
	Port       string `json:"port"`
	IP         string `json:"ip"`
	LastSeen   int64  `json:"last_seen"`
}

var (
	SystemState     = StateSetupRequired
	LocalDeviceID   string // Przechowuje Nazwę urządzenia (dla kompatybilności zachowano starą nazwę zmiennej)
	LocalDeviceType string
	ActiveNodes     = make(map[string]NodeInfo)
	nodesMutex      sync.RWMutex
)

// InitDiscovery inicjalizuje identyfikację urządzenia i uruchamia usługi mDNS w tle
func InitDiscovery() {
	ensureUUID()
	InitIdentity()

	go startMDNSListener()
	go startMDNSBroadcaster()
}

func InitIdentity() {
	err := DB.View(func(txn *badger.Txn) error {
		itemID, err := txn.Get([]byte("system_device_id"))
		if err != nil {
			return err
		}
		valID, err := itemID.ValueCopy(nil)
		if err != nil {
			return err
		}
		
		itemType, err := txn.Get([]byte("system_device_type"))
		if err != nil {
			return err
		}
		valType, err := itemType.ValueCopy(nil)
		if err != nil {
			return err
		}

		LocalDeviceID = string(valID)
		LocalDeviceType = string(valType)
		return nil
	})

	if err == badger.ErrKeyNotFound || LocalDeviceID == "" || LocalDeviceType == "" {
		SystemState = StateSetupRequired
		fmt.Println("[VEXTRO DISCOVERY] Oczekiwanie na konfigurację tożsamości (SETUP_REQUIRED).")
	} else {
		SystemState = StateReady
		fmt.Printf("[VEXTRO DISCOVERY] Załadowano tożsamość: %s (%s)\n", LocalDeviceID, LocalDeviceType)
	}
}

// SetIdentity zapisuje jednorazowo tożsamość urządzenia
func SetIdentity(name, devType string) error {
	if SystemState == StateReady {
		return fmt.Errorf("tożsamość już istnieje, edycja zablokowana (write-lock)")
	}

	err := DB.Update(func(txn *badger.Txn) error {
		if err := txn.Set([]byte("system_device_id"), []byte(name)); err != nil {
			return err
		}
		if err := txn.Set([]byte("system_device_type"), []byte(devType)); err != nil {
			return err
		}
		return nil
	})

	if err != nil {
		return err
	}

	LocalDeviceID = name
	LocalDeviceType = devType
	SystemState = StateReady
	fmt.Printf("[VEXTRO DISCOVERY] Zapisano nową tożsamość: %s (%s)\n", LocalDeviceID, LocalDeviceType)
	return nil
}

func startMDNSBroadcaster() {
	addr, err := net.ResolveUDPAddr("udp4", mDNSIPv4)
	if err != nil {
		fmt.Printf("[FATAL] Błąd rozwiązywania adresu mDNS: %v\n", err)
		return
	}

	conn, err := net.DialUDP("udp4", nil, addr)
	if err != nil {
		fmt.Printf("[FATAL] Błąd otwarcia gniazda nadawczego mDNS: %v\n", err)
		return
	}
	defer conn.Close()

	for {
		if SystemState == StateReady {
			info := NodeInfo{
				UUID:       LocalUUID,
				DeviceID:   LocalDeviceID,
				DeviceType: LocalDeviceType,
				Status:     "online",
				Port:       DefaultPort,
			}
			payload, _ := json.Marshal(info)
			_, err := conn.Write(payload)
			if err != nil {
				fmt.Printf("[VEXTRO DISCOVERY] Błąd nadawania mDNS: %v\n", err)
			}
		}
		time.Sleep(5 * time.Second)
	}
}

func startMDNSListener() {
	addr, err := net.ResolveUDPAddr("udp4", mDNSIPv4)
	if err != nil {
		fmt.Printf("[FATAL] Błąd rozwiązywania adresu mDNS dla nasłuchu: %v\n", err)
		return
	}

	conn, err := net.ListenMulticastUDP("udp4", nil, addr)
	if err != nil {
		fmt.Printf("[FATAL] Błąd nasłuchu Multicast UDP: %v\n", err)
		return
	}
	defer conn.Close()

	conn.SetReadBuffer(1024)
	buffer := make([]byte, 1024)

	for {
		n, src, err := conn.ReadFromUDP(buffer)
		if err != nil {
			continue
		}

		var receivedNode NodeInfo
		if err := json.Unmarshal(buffer[:n], &receivedNode); err == nil {
			// Możemy odbierać od innych niezależnie od tego, czy my jesteśmy READY, 
			// ale lepiej zignorować jeśli to my sami wysłaliśmy (porównanie ID jest wystarczające, 
			// ale co jeśli nie mamy jeszcze ID?)
			if receivedNode.UUID != "" && receivedNode.UUID == LocalUUID {
				continue
			}

			// Prosta walidacja:
			if receivedNode.DeviceID == "" || receivedNode.DeviceType == "" {
				continue
			}
			if receivedNode.UUID == "" {
				// Legacy daemon (pre-UUID): keep it visible, keyed by name.
				receivedNode.UUID = "legacy:" + receivedNode.DeviceID
			}
			if false {
				continue
			}

			receivedNode.IP = src.IP.String()
			receivedNode.LastSeen = time.Now().Unix()

			nodesMutex.Lock()
			_, exists := ActiveNodes[receivedNode.UUID]
			ActiveNodes[receivedNode.UUID] = receivedNode
			nodesMutex.Unlock()

			if !exists {
				fmt.Printf("[VEXTRO RADAR] Węzeł '%s' (%s) wszedł do strefy LAN (IP: %s)\n", receivedNode.DeviceID, receivedNode.DeviceType, receivedNode.IP)
			}
		}
	}
}

// GetActiveNodesJSON zwraca listę aktywnych węzłów jako JSON (dla Wails UI)
func GetActiveNodesJSON() string {
	nodesMutex.RLock()
	defer nodesMutex.RUnlock()

	var nodeList []NodeInfo
	now := time.Now().Unix()

	for _, node := range ActiveNodes {
		if now-node.LastSeen <= 15 {
			nodeList = append(nodeList, node)
		}
	}

	if nodeList == nil {
		nodeList = make([]NodeInfo, 0)
	}

	data, _ := json.Marshal(nodeList)
	return string(data)
}

// GetActiveNodes zwraca wewnętrzną mapę [DeviceID] -> IP:Port (dla Daemon P2P TCP)
func GetActiveNodes() map[string]string {
	nodesMutex.RLock()
	defer nodesMutex.RUnlock()

	activeMap := make(map[string]string)
	now := time.Now().Unix()

	for id, node := range ActiveNodes {
		if now-node.LastSeen <= 15 {
			activeMap[id] = net.JoinHostPort(node.IP, node.Port)
		}
	}

	return activeMap
}

type SavedDevice struct {
	DeviceID   string `json:"device_id"`
	DeviceType string `json:"device_type"`
}

// SaveDevice zapisuje urządzenie do książki adresowej w BadgerDB
func SaveDevice(id, devType string) error {
	return DB.Update(func(txn *badger.Txn) error {
		key := []byte("saved_device_" + id)
		data := []byte(devType)
		return txn.Set(key, data)
	})
}

// GetSavedDevices zwraca listę zapisanych urządzeń (jako JSON)
func GetSavedDevicesJSON() string {
	var devices []SavedDevice

	DB.View(func(txn *badger.Txn) error {
		opts := badger.DefaultIteratorOptions
		opts.PrefetchValues = true
		it := txn.NewIterator(opts)
		defer it.Close()

		prefix := []byte("saved_device_")
		for it.Seek(prefix); it.ValidForPrefix(prefix); it.Next() {
			item := it.Item()
			key := item.Key()
			err := item.Value(func(val []byte) error {
				devID := strings.TrimPrefix(string(key), "saved_device_")
				devType := string(val)
				devices = append(devices, SavedDevice{
					DeviceID:   devID,
					DeviceType: devType,
				})
				return nil
			})
			if err != nil {
				continue
			}
		}
		return nil
	})

	if devices == nil {
		devices = make([]SavedDevice, 0)
	}

	data, _ := json.Marshal(devices)
	return string(data)
}

