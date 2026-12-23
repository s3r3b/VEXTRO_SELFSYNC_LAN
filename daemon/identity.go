package vextrodaemon

import (
	"crypto/rand"
	"fmt"

	badger "github.com/dgraph-io/badger/v4"
)

// LocalUUID is the stable identity of this device. The display name
// (LocalDeviceID) is only a label: two devices may share a name,
// they must never share an identity.
var LocalUUID string

func newUUID() string {
	b := make([]byte, 16)
	if _, err := rand.Read(b); err != nil {
		panic(err)
	}
	b[6] = (b[6] & 0x0f) | 0x40
	b[8] = (b[8] & 0x3f) | 0x80
	return fmt.Sprintf("%x-%x-%x-%x-%x", b[0:4], b[4:6], b[6:8], b[8:10], b[10:16])
}

// ensureUUID loads the device UUID from BadgerDB or creates it once.
func ensureUUID() {
	err := DB.View(func(txn *badger.Txn) error {
		item, err := txn.Get([]byte("system_device_uuid"))
		if err != nil {
			return err
		}
		val, err := item.ValueCopy(nil)
		if err != nil {
			return err
		}
		LocalUUID = string(val)
		return nil
	})
	if err == nil && LocalUUID != "" {
		return
	}
	LocalUUID = newUUID()
	_ = DB.Update(func(txn *badger.Txn) error {
		return txn.Set([]byte("system_device_uuid"), []byte(LocalUUID))
	})
	fmt.Printf("[VEXTRO IDENTITY] Nowy UUID urządzenia: %s\n", LocalUUID)
}

// ResetIdentity clears name/type so setup can run again. UUID is kept:
// paired devices keep trusting this device after a rename.
func ResetIdentity() error {
	err := DB.Update(func(txn *badger.Txn) error {
		_ = txn.Delete([]byte("system_device_id"))
		_ = txn.Delete([]byte("system_device_type"))
		return nil
	})
	if err != nil {
		return err
	}
	LocalDeviceID = ""
	LocalDeviceType = ""
	SystemState = StateSetupRequired
	return nil
}
