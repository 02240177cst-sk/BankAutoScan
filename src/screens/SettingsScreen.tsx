import React from 'react';
import { Alert, ScrollView, Switch, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { AppHeader, Screen } from '../components';
import { useStore } from '../store';
import { C } from '../theme';

const box = { borderWidth: 1, borderColor: C.border, borderRadius: 10, padding: 12, marginBottom: 12 } as const;

export default function SettingsScreen() {
  const { settings, setSettings, setScanDraft } = useStore();

  return (
    <Screen>
      <AppHeader />
      <ScrollView contentContainerStyle={{ paddingHorizontal: 16 }}>
        <Text style={{ fontSize: 22, fontWeight: '700', color: C.text }}>Settings</Text>
        <Text style={{ color: C.sub, marginBottom: 14 }}>Customize the scanner preview.</Text>

        <View style={[box, { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }]}>
          <Text style={{ fontWeight: '600', color: C.text }}>Sample scan highlights</Text>
          <Switch
            value={settings.sample}
            trackColor={{ true: C.primary }}
            onValueChange={(v) => { setSettings({ sample: v }); setScanDraft(null); }}
          />
        </View>

        <TouchableOpacity
          style={[box, { flexDirection: 'row', justifyContent: 'center', alignItems: 'center' }]}
          onPress={() => Alert.alert('About demo mode',
            'Demo mode loads built-in sample forms so you can try the flow without a camera or Azure account. Turn it off to scan real forms with Azure OCR.')}
        >
          <Text style={{ fontWeight: '600', color: C.text, marginRight: 6 }}>About demo mode</Text>
          <Ionicons name="information-circle-outline" size={16} color={C.sub} />
        </TouchableOpacity>

                {!settings.sample && (
          <>
            <Text style={{ color: C.sub, marginBottom: 4 }}>OCR.space API key</Text>
            <TextInput
              value={settings.key}
              onChangeText={(t) => setSettings({ key: t.trim() })}
              placeholder="Paste the key from your email"
              placeholderTextColor={C.sub}
              autoCapitalize="none"
              secureTextEntry
              style={box}
            />
          </>
        )}
      </ScrollView>
    </Screen>
  );
}
