package vextrodaemon

import (
	"encoding/json"
	"fmt"

	badger "github.com/dgraph-io/badger/v4"
)

const SettingsKey = "sys:user_settings"

type UserSettings struct {
	ThemeMode string `json:"themeMode"`
}

func GetThemeSettings() (*UserSettings, error) {
	var settings *UserSettings

	err := DB.View(func(txn *badger.Txn) error {
		item, err := txn.Get([]byte(SettingsKey))
		if err == badger.ErrKeyNotFound {
			settings = &UserSettings{ThemeMode: "static-minimal"}
			return nil
		}
		if err != nil {
			return err
		}

		err = item.Value(func(val []byte) error {
			return json.Unmarshal(val, &settings)
		})
		return err
	})

	if err != nil {
		return &UserSettings{ThemeMode: "static-minimal"}, nil
	}

	return settings, nil
}

func SaveThemeSettings(themeMode string) error {
	settings := UserSettings{ThemeMode: themeMode}
	jsonData, err := json.Marshal(settings)
	if err != nil {
		return err
	}

	err = DB.Update(func(txn *badger.Txn) error {
		return txn.Set([]byte(SettingsKey), jsonData)
	})

	if err != nil {
		fmt.Printf("[VEXTRO CORE] Błąd zapisu ustawień do BadgerDB: %v\n", err)
		return err
	}

	fmt.Printf("[VEXTRO CORE] Ustawienia tematu zapisane: %s\n", themeMode)
	return nil
}
