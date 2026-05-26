import React, { useEffect, useState } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { MessageSquare, Server, Settings as SettingsIcon } from 'lucide-react-native';

import { DaemonBridge } from './services/DaemonBridge';
import SetupScreen from './screens/SetupScreen';
import ChatScreen from './screens/ChatScreen';
import NodesScreen from './screens/NodesScreen';
import SettingsScreen from './screens/SettingsScreen';

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

function MainTabs() {
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        tabBarIcon: ({ color, size }) => {
          if (route.name === 'Chat') {
            return <MessageSquare size={size} color={color} />;
          } else if (route.name === 'Urządzenia') {
            return <Server size={size} color={color} />;
          } else if (route.name === 'Ustawienia') {
            return <SettingsIcon size={size} color={color} />;
          }
        },
        tabBarActiveTintColor: '#00ffcc',
        tabBarInactiveTintColor: '#888',
        tabBarStyle: { backgroundColor: '#16161a', borderTopColor: '#222' },
        headerShown: false,
      })}
    >
      <Tab.Screen name="Chat" component={ChatScreen} />
      <Tab.Screen name="Urządzenia" component={NodesScreen} />
      <Tab.Screen name="Ustawienia" component={SettingsScreen} />
    </Tab.Navigator>
  );
}

export default function App() {
  const [isReady, setIsReady] = useState<boolean | null>(null);

  useEffect(() => {
    const initApp = async () => {
      try {
        // Zgodnie z roadmapą, `mobileInit` z appDataPath. Tutaj używamy RN.
        // Konfiguracja i check statusu:
        const status = await DaemonBridge.getStatus();
        if (status.state === 'READY') {
          setIsReady(true);
        } else {
          setIsReady(false);
        }
      } catch (e) {
        console.error("Init Error", e);
        setIsReady(false);
      }
    };
    
    // In production we would call DaemonBridge.init(...) first in index.js, but let's assume it's done.
    initApp();
  }, []);

  if (isReady === null) return null; // loading state

  return (
    <NavigationContainer>
      <Stack.Navigator screenOptions={{ headerShown: false }}>
        {!isReady ? (
          <Stack.Screen name="Setup" component={SetupScreen} initialParams={{ setIsReady }} />
        ) : (
          <Stack.Screen name="Main" component={MainTabs} />
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
}
