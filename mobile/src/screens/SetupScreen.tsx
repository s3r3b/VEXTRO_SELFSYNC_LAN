import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, Picker, Alert } from 'react-native';
import { DaemonBridge } from '../services/DaemonBridge';
import { useNavigation } from '@react-navigation/native';
import { Picker as SelectPicker } from '@react-native-picker/picker';

const DEVICE_TYPES = [
  "Desktop",
  "Laptop",
  "Server",
  "Mobile",
  "Tablet",
  "SmartTV",
  "IoT",
  "Router"
];

export default function SetupScreen({ route }) {
  const [name, setName] = useState('');
  const [deviceType, setDeviceType] = useState('Mobile');
  const setIsReady = route.params?.setIsReady;

  const handleSave = async () => {
    if (!name.trim()) {
      Alert.alert("Błąd", "Wprowadź nazwę urządzenia.");
      return;
    }
    try {
      const res = await DaemonBridge.setIdentity(name, deviceType);
      if (res === "OK") {
        if (setIsReady) {
          setIsReady(true);
        }
      } else {
        Alert.alert("Błąd", "Błąd zapisu: " + res);
      }
    } catch (e) {
      Alert.alert("Błąd", "Wystąpił wyjątek: " + e);
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>VEXTRO LAN</Text>
      <Text style={styles.subtitle}>INICJALIZACJA WĘZŁA</Text>

      <View style={styles.form}>
        <Text style={styles.label}>Nazwa urządzenia</Text>
        <TextInput
          style={styles.input}
          placeholder="Np. Telefon Jana"
          placeholderTextColor="#555"
          value={name}
          onChangeText={setName}
        />

        <Text style={styles.label}>Typ sprzętu</Text>
        <View style={styles.pickerContainer}>
          <SelectPicker
            selectedValue={deviceType}
            onValueChange={(itemValue) => setDeviceType(itemValue)}
            dropdownIconColor="#00ffcc"
            style={styles.picker}
          >
            {DEVICE_TYPES.map(t => (
              <SelectPicker.Item key={t} label={t} value={t} color="#fff" />
            ))}
          </SelectPicker>
        </View>

        <TouchableOpacity style={styles.button} onPress={handleSave}>
          <Text style={styles.buttonText}>Zapisz Tożsamość</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0f0f11',
    justifyContent: 'center',
    padding: 24,
  },
  title: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#00ffcc',
    textAlign: 'center',
    letterSpacing: 2,
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 14,
    color: '#888',
    textAlign: 'center',
    letterSpacing: 1,
    marginBottom: 48,
  },
  form: {
    backgroundColor: '#16161a',
    padding: 24,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#222',
  },
  label: {
    color: '#888',
    fontSize: 12,
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginBottom: 8,
  },
  input: {
    backgroundColor: '#0f0f11',
    borderWidth: 1,
    borderColor: '#333',
    borderRadius: 6,
    color: '#fff',
    padding: 12,
    fontSize: 16,
    marginBottom: 24,
  },
  pickerContainer: {
    backgroundColor: '#0f0f11',
    borderWidth: 1,
    borderColor: '#333',
    borderRadius: 6,
    marginBottom: 32,
    overflow: 'hidden',
  },
  picker: {
    color: '#fff',
  },
  button: {
    backgroundColor: '#00ffcc',
    padding: 16,
    borderRadius: 6,
    alignItems: 'center',
  },
  buttonText: {
    color: '#000',
    fontSize: 16,
    fontWeight: 'bold',
    letterSpacing: 1,
  },
});
