import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Alert, SafeAreaView } from 'react-native';
import { DaemonBridge } from '../services/DaemonBridge';
import { Settings, Info, Palette } from 'lucide-react-native';

export default function SettingsScreen() {
  const [themeMode, setThemeMode] = useState<string>('static-minimal');

  useEffect(() => {
    const fetchTheme = async () => {
      try {
        const theme = await DaemonBridge.getTheme();
        setThemeMode(theme.themeMode || 'static-minimal');
      } catch (e) {
        console.warn("Nie udało się pobrać motywu", e);
      }
    };
    fetchTheme();
  }, []);

  const handleThemeChange = async (mode: string) => {
    try {
      const res = await DaemonBridge.setTheme(mode);
      if (res === "OK") {
        setThemeMode(mode);
        Alert.alert("Motyw", "Zmieniono motyw na: " + mode);
      } else {
        Alert.alert("Błąd", "Błąd zmiany motywu: " + res);
      }
    } catch (e) {
      Alert.alert("Błąd", "Wyjątek: " + e);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.headerTitle}>USTAWIENIA</Text>
        </View>

        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Palette size={20} color="#00ffcc" />
            <Text style={styles.sectionTitle}>WYGLĄD</Text>
          </View>
          <View style={styles.themeOptions}>
            <TouchableOpacity 
              style={[styles.themeBtn, themeMode === 'static-minimal' && styles.themeBtnActive]}
              onPress={() => handleThemeChange('static-minimal')}
            >
              <Text style={[styles.themeBtnText, themeMode === 'static-minimal' && styles.themeBtnTextActive]}>Minimalistyczny</Text>
            </TouchableOpacity>
            
            <TouchableOpacity 
              style={[styles.themeBtn, themeMode === 'rgb-pulse' && styles.themeBtnActive]}
              onPress={() => handleThemeChange('rgb-pulse')}
            >
              <Text style={[styles.themeBtnText, themeMode === 'rgb-pulse' && styles.themeBtnTextActive]}>RGB Pulse</Text>
            </TouchableOpacity>
            
            <TouchableOpacity 
              style={[styles.themeBtn, themeMode === 'cyber-matrix' && styles.themeBtnActive]}
              onPress={() => handleThemeChange('cyber-matrix')}
            >
              <Text style={[styles.themeBtnText, themeMode === 'cyber-matrix' && styles.themeBtnTextActive]}>Cyber Matrix</Text>
            </TouchableOpacity>
          </View>
        </View>

        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Info size={20} color="#00ffcc" />
            <Text style={styles.sectionTitle}>O APLIKACJI</Text>
          </View>
          <View style={styles.infoCard}>
            <Text style={styles.infoText}>Wersja: 1.0.0 (React Native)</Text>
            <Text style={styles.infoText}>Silnik: Vextro Daemon (Go Mobile)</Text>
            <Text style={styles.infoText}>Status dewelopera: Alpha (S2S)</Text>
          </View>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#0f0f11',
  },
  container: {
    flex: 1,
  },
  header: {
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#222',
    backgroundColor: '#16161a',
  },
  headerTitle: {
    color: '#00ffcc',
    fontSize: 18,
    fontWeight: 'bold',
    letterSpacing: 1,
  },
  section: {
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#222',
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  sectionTitle: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
    marginLeft: 8,
    letterSpacing: 1,
  },
  themeOptions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  themeBtn: {
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#333',
    backgroundColor: '#16161a',
  },
  themeBtnActive: {
    borderColor: '#00ffcc',
    backgroundColor: 'rgba(0, 255, 204, 0.1)',
  },
  themeBtnText: {
    color: '#888',
    fontWeight: 'bold',
  },
  themeBtnTextActive: {
    color: '#00ffcc',
  },
  infoCard: {
    backgroundColor: '#16161a',
    padding: 16,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#333',
  },
  infoText: {
    color: '#aaa',
    fontSize: 14,
    marginBottom: 8,
  },
});
