package vextrodaemon

import (
	"fmt"
	"os"
	"path/filepath"

	badger "github.com/dgraph-io/badger/v4"
)

var DB *badger.DB

// initDB inicjalizuje BadgerDB pod wskazaną ścieżką.
// Gdy path == "" — wyznacza katalog domyślny desktop:
//
//	~/Documents/VEXTRO_SELFsynclan/db
func initDB(path string) error {
	dbPath := path
	if dbPath == "" {
		homeDir, err := os.UserHomeDir()
		if err != nil {
			return fmt.Errorf("nie można zlokalizować katalogu domowego: %w", err)
		}
		dbPath = filepath.Join(homeDir, "Documents", "VEXTRO_SELFsynclan", "db")
	}

	if err := os.MkdirAll(dbPath, 0755); err != nil {
		return fmt.Errorf("nie można utworzyć katalogu bazy danych (%s): %w", dbPath, err)
	}

	fmt.Printf("[VEXTRO CORE] Inicjalizacja BadgerDB w: %s\n", dbPath)

	opts := badger.DefaultOptions(dbPath).
		WithLogger(nil).
		WithValueLogFileSize(64 * 1024 * 1024) // 64 MB zamiast domyślnych 2 GB

	db, err := badger.Open(opts)
	if err != nil {
		return fmt.Errorf("błąd otwierania BadgerDB: %w", err)
	}

	DB = db
	fmt.Println("[VEXTRO CORE] Silnik BadgerDB I/O w pełni operacyjny.")
	return nil
}

// InitDB to publiczny wrapper zachowujący kompatybilność z desktop buildem.
// Wywołuje initDB z pustą ścieżką — db.go sam wyznacza katalog domyślny.
func InitDB() {
	if err := initDB(""); err != nil {
		fmt.Printf("[FATAL] %v\n", err)
		os.Exit(1)
	}
}

// CloseDB bezpiecznie zamyka połączenie z BadgerDB.
func CloseDB() {
	if DB != nil {
		fmt.Println("[VEXTRO CORE] Zamykanie strumieni BadgerDB...")
		DB.Close()
	}
}
