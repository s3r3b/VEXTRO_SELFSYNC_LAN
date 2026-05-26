import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, ScrollView, Alert, SafeAreaView } from 'react-native';
import { DaemonBridge, NodeInfo, SavedDeviceInfo } from '../services/DaemonBridge';
import { FileUp, Save } from 'lucide-react-native';
import DocumentPicker from 'react-native-document-picker';

export default function NodesScreen() {
  const [nodes, setNodes] = useState<NodeInfo[]>([]);
  const [savedDevices, setSavedDevices] = useState<SavedDeviceInfo[]>([]);

  const fetchNodes = async () => {
    try {
      const active = await DaemonBridge.getNodes();
      setNodes(active);
    } catch (e) {
      console.error(e);
    }
  };

  const fetchSaved = async () => {
    try {
      const saved = await DaemonBridge.getSavedDevices();
      setSavedDevices(saved);
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    fetchNodes();
    fetchSaved();
    const intervalId = setInterval(fetchNodes, 3000);
    return () => clearInterval(intervalId);
  }, []);

  const handleSendFile = async (targetId: string) => {
    try {
      const res = await DocumentPicker.pick({
        type: [DocumentPicker.types.allFiles],
      });
      if (res && res.length > 0) {
        // DocumentPicker returns content:// URIs on Android, which need to be resolved to absolute paths.
        // For the sake of this mock, we assume the daemon handles content:// or we would use a real path.
        const fileUri = res[0].uri;
        const result = await DaemonBridge.sendFile(targetId, fileUri);
        if (result === "TRANSFER_STARTED") {
          Alert.alert("Sukces", "Rozpoczęto transfer pliku.");
        } else {
          Alert.alert("Błąd", "Błąd transferu: " + result);
        }
      }
    } catch (err) {
      if (!DocumentPicker.isCancel(err)) {
        Alert.alert("Błąd", "Nie udało się wybrać pliku: " + err);
      }
    }
  };

  const handleSaveDevice = async (node: NodeInfo) => {
    try {
      const res = await DaemonBridge.saveDevice(node.device_id, node.device_type);
      if (res === "OK") {
        Alert.alert("Sukces", "Urządzenie zapisane pomyślnie.");
        fetchSaved();
      } else {
        Alert.alert("Błąd", "Nie udało się zapisać urządzenia: " + res);
      }
    } catch (e) {
      Alert.alert("Błąd", "Wyjątek: " + e);
    }
  };

  const renderNodeItem = ({ item }: { item: NodeInfo }) => {
    const isOnline = item.status === 'online';
    return (
      <View style={styles.nodeCard}>
        <View style={styles.nodeHeader}>
          <Text style={styles.nodeTitle}>{item.device_id}</Text>
          <View style={[styles.statusBadge, { backgroundColor: isOnline ? '#00ffcc' : '#555' }]}>
            <Text style={styles.statusText}>{isOnline ? 'ONLINE' : 'OFFLINE'}</Text>
          </View>
        </View>
        <Text style={styles.nodeDetail}>Typ: {item.device_type}</Text>
        <Text style={styles.nodeDetail}>IP: {item.ip}:{item.port}</Text>
        <Text style={styles.nodeDetail}>Widziano: {new Date(item.last_seen * 1000).toLocaleTimeString()}</Text>
        
        <View style={styles.nodeActions}>
          <TouchableOpacity style={styles.actionBtn} onPress={() => handleSendFile(item.device_id)}>
            <FileUp size={18} color="#00ffcc" />
            <Text style={styles.actionBtnText}>Wyślij Plik</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.actionBtnSecondary} onPress={() => handleSaveDevice(item)}>
            <Save size={18} color="#fff" />
            <Text style={styles.actionBtnTextSecondary}>Zapisz</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  };

  const renderSavedItem = ({ item }: { item: SavedDeviceInfo }) => {
    return (
      <View style={styles.savedCard}>
        <Text style={styles.savedTitle}>{item.device_id}</Text>
        <Text style={styles.savedDetail}>Typ: {item.device_type}</Text>
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.headerTitle}>URZĄDZENIA LAN</Text>
        </View>
        
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Aktywne w sieci</Text>
          {nodes.length === 0 ? (
            <Text style={styles.emptyText}>Nie znaleziono innych urządzeń...</Text>
          ) : (
            <FlatList
              data={nodes}
              keyExtractor={item => item.device_id}
              renderItem={renderNodeItem}
              scrollEnabled={false}
            />
          )}
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Zapisane urządzenia (Zaufane)</Text>
          {savedDevices.length === 0 ? (
            <Text style={styles.emptyText}>Brak zapisanych urządzeń.</Text>
          ) : (
            <FlatList
              data={savedDevices}
              keyExtractor={item => item.device_id}
              renderItem={renderSavedItem}
              scrollEnabled={false}
            />
          )}
        </View>
      </ScrollView>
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
  },
  sectionTitle: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 12,
  },
  emptyText: {
    color: '#555',
    fontStyle: 'italic',
  },
  nodeCard: {
    backgroundColor: '#16161a',
    padding: 16,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#333',
    marginBottom: 12,
  },
  nodeHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  nodeTitle: {
    color: '#00ffcc',
    fontSize: 16,
    fontWeight: 'bold',
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 12,
  },
  statusText: {
    color: '#000',
    fontSize: 10,
    fontWeight: 'bold',
  },
  nodeDetail: {
    color: '#aaa',
    fontSize: 12,
    marginBottom: 2,
  },
  nodeActions: {
    flexDirection: 'row',
    marginTop: 12,
  },
  actionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#0f0f11',
    borderWidth: 1,
    borderColor: '#00ffcc',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 6,
    marginRight: 8,
  },
  actionBtnText: {
    color: '#00ffcc',
    fontSize: 12,
    fontWeight: 'bold',
    marginLeft: 6,
  },
  actionBtnSecondary: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#222',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 6,
  },
  actionBtnTextSecondary: {
    color: '#fff',
    fontSize: 12,
    fontWeight: 'bold',
    marginLeft: 6,
  },
  savedCard: {
    backgroundColor: '#16161a',
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#333',
    marginBottom: 8,
  },
  savedTitle: {
    color: '#fff',
    fontSize: 14,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  savedDetail: {
    color: '#aaa',
    fontSize: 12,
  },
});
