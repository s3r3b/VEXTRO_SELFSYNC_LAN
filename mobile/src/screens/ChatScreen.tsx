import React, { useEffect, useState, useRef } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, FlatList, KeyboardAvoidingView, Platform, SafeAreaView } from 'react-native';
import { DaemonBridge, ChatMessage } from '../services/DaemonBridge';
import { Send } from 'lucide-react-native';

export default function ChatScreen() {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputText, setInputText] = useState('');
  const [localId, setLocalId] = useState('');
  const flatListRef = useRef<FlatList>(null);

  useEffect(() => {
    // Fetch local device ID first
    const fetchStatus = async () => {
      try {
        const status = await DaemonBridge.getStatus();
        setLocalId(status.id);
      } catch (e) {
        console.error("Błąd pobierania ID urządzenia:", e);
      }
    };
    fetchStatus();

    // Polling 1500ms
    const fetchChat = async () => {
      try {
        const chat = await DaemonBridge.getChat();
        setMessages(chat);
      } catch (e) {
        console.error("Błąd pobierania czatu:", e);
      }
    };

    fetchChat(); // initial fetch
    const intervalId = setInterval(fetchChat, 1500);
    return () => clearInterval(intervalId);
  }, []);

  const handleSend = async () => {
    if (!inputText.trim()) return;
    try {
      const res = await DaemonBridge.sendMessage(inputText.trim());
      if (res === "OK") {
        setInputText('');
      } else {
        console.warn("Błąd wysyłania:", res);
      }
    } catch (e) {
      console.error("Exception during send:", e);
    }
  };

  const renderItem = ({ item }: { item: ChatMessage }) => {
    const isMe = item.senderId === localId;
    return (
      <View style={[styles.bubbleContainer, isMe ? styles.bubbleContainerMe : styles.bubbleContainerOther]}>
        {!isMe && <Text style={styles.senderName}>{item.senderId}</Text>}
        <View style={[styles.bubble, isMe ? styles.bubbleMe : styles.bubbleOther]}>
          <Text style={[styles.bubbleText, isMe ? styles.bubbleTextMe : styles.bubbleTextOther]}>{item.content}</Text>
        </View>
        <Text style={styles.timestamp}>{new Date(item.timestamp).toLocaleTimeString()}</Text>
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <KeyboardAvoidingView 
        style={styles.container} 
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View style={styles.header}>
          <Text style={styles.headerTitle}>CZAT LAN</Text>
        </View>
        <FlatList
          ref={flatListRef}
          data={messages}
          keyExtractor={(item, index) => item.timestamp + index}
          renderItem={renderItem}
          contentContainerStyle={styles.listContent}
          onContentSizeChange={() => flatListRef.current?.scrollToEnd({ animated: true })}
          onLayout={() => flatListRef.current?.scrollToEnd({ animated: true })}
        />
        <View style={styles.inputContainer}>
          <TextInput
            style={styles.input}
            value={inputText}
            onChangeText={setInputText}
            placeholder="Napisz wiadomość..."
            placeholderTextColor="#555"
            onSubmitEditing={handleSend}
          />
          <TouchableOpacity style={styles.sendButton} onPress={handleSend}>
            <Send size={24} color="#0f0f11" />
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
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
  listContent: {
    padding: 16,
    flexGrow: 1,
    justifyContent: 'flex-end',
  },
  bubbleContainer: {
    marginBottom: 16,
    maxWidth: '80%',
  },
  bubbleContainerMe: {
    alignSelf: 'flex-end',
  },
  bubbleContainerOther: {
    alignSelf: 'flex-start',
  },
  senderName: {
    color: '#888',
    fontSize: 12,
    marginBottom: 4,
    marginLeft: 4,
  },
  bubble: {
    padding: 12,
    borderRadius: 12,
  },
  bubbleMe: {
    backgroundColor: '#00ffcc',
    borderBottomRightRadius: 2,
  },
  bubbleOther: {
    backgroundColor: '#1e1e24',
    borderBottomLeftRadius: 2,
  },
  bubbleText: {
    fontSize: 16,
  },
  bubbleTextMe: {
    color: '#0f0f11',
  },
  bubbleTextOther: {
    color: '#fff',
  },
  timestamp: {
    color: '#555',
    fontSize: 10,
    marginTop: 4,
    alignSelf: 'flex-end',
  },
  inputContainer: {
    flexDirection: 'row',
    padding: 12,
    backgroundColor: '#16161a',
    borderTopWidth: 1,
    borderTopColor: '#222',
  },
  input: {
    flex: 1,
    backgroundColor: '#0f0f11',
    color: '#fff',
    borderRadius: 24,
    paddingHorizontal: 16,
    paddingVertical: 10,
    fontSize: 16,
    borderWidth: 1,
    borderColor: '#333',
  },
  sendButton: {
    backgroundColor: '#00ffcc',
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 12,
  },
});
