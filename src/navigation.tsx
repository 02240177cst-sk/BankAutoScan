import React from 'react';
import { ActivityIndicator, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import ScanScreen from './screens/ScanScreen';
import { PendingScreen, RegisteredScreen } from './screens/ListScreens';
import SettingsScreen from './screens/SettingsScreen';
import ReviewScreen from './screens/ReviewScreen';
import { useStore } from './store';
import { RootStackParamList } from './types';
import { C } from './theme';

const Tab = createBottomTabNavigator();
const Stack = createNativeStackNavigator<RootStackParamList>();

const ICONS: Record<string, keyof typeof Ionicons.glyphMap> = {
  Scan: 'scan-outline',
  Pending: 'time-outline',
  Registered: 'archive-outline',
  Settings: 'settings-outline',
};

function Tabs() {
  const { forms } = useStore();
  const pending = forms.filter((f) => f.status === 'pending').length;

  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarActiveTintColor: C.primary,
        tabBarInactiveTintColor: C.sub,
        tabBarIcon: ({ color, size }) => <Ionicons name={ICONS[route.name]} size={size} color={color} />,
      })}
    >
      <Tab.Screen name="Scan" component={ScanScreen} />
      <Tab.Screen
        name="Pending"
        component={PendingScreen}
        options={{ tabBarBadge: pending > 0 ? pending : undefined, tabBarBadgeStyle: { backgroundColor: C.primary } }}
      />
      <Tab.Screen name="Registered" component={RegisteredScreen} />
      <Tab.Screen name="Settings" component={SettingsScreen} />
    </Tab.Navigator>
  );
}

export default function Navigation() {
  const { ready } = useStore();
  if (!ready) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
        <ActivityIndicator color={C.primary} />
      </View>
    );
  }
  return (
    <Stack.Navigator>
      <Stack.Screen name="Tabs" component={Tabs} options={{ headerShown: false }} />
      <Stack.Screen name="Review" component={ReviewScreen}
        options={{ title: 'Review form', headerTintColor: C.primary }} />
    </Stack.Navigator>
  );
}
