import React, { useMemo, useState } from 'react';
import { FlatList, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { AppHeader, Note, Screen, SearchBox } from '../components';
import { useStore } from '../store';
import { FormRecord, RootStackParamList, Status } from '../types';
import { C } from '../theme';

type Nav = NativeStackNavigationProp<RootStackParamList>;

function FormList({ status, title, noun, empty }: {
  status: Status; title: string; noun: string; empty: string;
}) {
  const nav = useNavigation<Nav>();
  const { forms } = useStore();
  const [q, setQ] = useState('');

  const items = useMemo(() => {
    const term = q.trim().toLowerCase();
    return forms
      .filter((f) => f.status === status)
      .filter((f) =>
        !term ||
        f.fields.fullName.toLowerCase().includes(term) ||
        (f.fields.cid || f.formId).toLowerCase().includes(term))
      .sort((a, b) =>
        status === 'registered'
          ? (b.registeredAt ?? 0) - (a.registeredAt ?? 0)
          : a.createdAt - b.createdAt);
  }, [forms, q, status]);

  const total = forms.filter((f) => f.status === status).length;

  const open = (f: FormRecord) =>
    nav.navigate('Review', {
      draft: { formId: f.formId, confidence: f.confidence, fields: f.fields, photos: f.photos },
      source: status,
    });

  return (
    <Screen>
      <AppHeader />
      <View style={{ paddingHorizontal: 16, flex: 1 }}>
        <Text style={{ fontSize: 22, fontWeight: '700', color: C.text }}>{title}</Text>
        <Text style={{ color: C.sub, marginTop: 2 }}>{total} {noun}</Text>
        <SearchBox value={q} onChangeText={setQ} />
        {total === 0 ? (
          <Note text={empty} />
        ) : (
          <FlatList
            data={items}
            keyExtractor={(f) => f.formId}
            renderItem={({ item }) => (
              <TouchableOpacity onPress={() => open(item)}
                style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 14,
                  borderBottomWidth: 1, borderBottomColor: C.border }}>
                <View style={{ width: 34, height: 34, borderRadius: 8, backgroundColor: C.tint,
                  alignItems: 'center', justifyContent: 'center', marginRight: 12 }}>
                  <Ionicons name="document-text-outline" size={18} color={C.primary} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontWeight: '600', color: C.text }}>{item.fields.fullName}</Text>
                  <Text style={{ color: C.sub, fontSize: 12 }}>{item.fields.cid || item.formId}</Text>
                </View>
                <Ionicons name="chevron-forward" size={18} color={C.sub} />
              </TouchableOpacity>
            )}
          />
        )}
      </View>
    </Screen>
  );
}

export const PendingScreen = () => (
  <FormList status="pending" title="Pending forms" noun="awaiting registration"
    empty="Nothing waiting. Forms that need review appear here." />
);

export const RegisteredScreen = () => (
  <FormList status="registered" title="Registered applicants" noun="registered this session"
    empty="No registered applicants yet. Open the Scan tab to register a form." />
);