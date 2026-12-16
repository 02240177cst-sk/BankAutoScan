import React, { useState } from 'react';
import { Image, Modal, ScrollView, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Btn, Chip, TickGroup } from '../components';
import { useStore } from '../store';
import { FIELD_GROUPS, fieldStatus, PAGE_COUNT, PAGE_NAMES, problems, progress } from '../validation';
import { Draft, Fields, RootStackParamList } from '../types';
import { C } from '../theme';

const PAGES = Array.from({ length: PAGE_COUNT }, (_, i) => i);

export default function ReviewScreen({ route, navigation }: NativeStackScreenProps<RootStackParamList, 'Review'>) {
  const { draft, source } = route.params;
  const { save, setScanDraft } = useStore();
  const [fields, setFields] = useState<Fields>(draft.fields);
  const [zoom, setZoom] = useState<string | null>(null);

  const readOnly = source === 'registered';
  const edited: Draft = { ...draft, fields };
  const prog = progress(fields);
  const bad = problems(fields);
  const allPages = PAGES.every((i) => !!draft.photos[i]);
  const canRegister = bad === 0 && allPages;

  const onSave = async () => {
    if (source === 'scan') setScanDraft(edited);   // just update the scan card
    else await save(edited, 'pending');
    navigation.goBack();
  };

  const onRegister = async () => {
    await save(edited, 'registered');              // a person has checked every field
    if (source === 'scan') setScanDraft(null);
    navigation.goBack();
  };

  const set = (key: string, value: string) => setFields({ ...fields, [key]: value });

  let lastPage = 0;

  return (
    <>
      <ScrollView style={{ flex: 1, backgroundColor: C.bg }} contentContainerStyle={{ padding: 16 }}>
        <Text style={{ color: C.sub, marginBottom: 10 }}>
          {draft.formId} · {prog.valid} of {prog.total} required fields valid
        </Text>

        {/* Photos of the pages, to compare against the fields below */}
        <View style={{ flexDirection: 'row', gap: 8, marginBottom: 12 }}>
          {PAGES.map((i) => {
            const uri = draft.photos[i];
            const real = uri && uri !== 'demo';
            return (
              <TouchableOpacity key={i} disabled={!real} onPress={() => real && setZoom(uri!)}
                style={{ flex: 1, height: 120, borderRadius: 8, overflow: 'hidden', backgroundColor: C.card,
                  borderWidth: 1, borderColor: C.border, alignItems: 'center', justifyContent: 'center' }}>
                {real ? <Image source={{ uri: uri! }} style={{ width: '100%', height: '100%' }} resizeMode="cover" />
                  : <Text style={{ color: C.sub, fontSize: 12 }}>{uri === 'demo' ? 'Demo page' : 'Not captured'}</Text>}
                <View style={{ position: 'absolute', top: 4, left: 4 }}><Chip text={`Page ${i + 1}`} tone="muted" /></View>
              </TouchableOpacity>
            );
          })}
        </View>

        {FIELD_GROUPS.map((g) => {
          const header = g.page !== lastPage;
          lastPage = g.page;
          return (
            <View key={g.page + g.section}>
              {header && (
                <Text style={{ fontSize: 17, fontWeight: '700', color: C.primary, marginTop: 14, marginBottom: 4 }}>
                  Page {g.page} · {PAGE_NAMES[g.page - 1]}
                </Text>
              )}
              <Text style={{ fontSize: 14, fontWeight: '700', color: C.text, marginTop: 12, marginBottom: 6 }}>
                {g.section}
              </Text>

              {/* Page 5: show the signature page photo large, so staff can check the signature */}
              {g.page === 5 && draft.photos[4] && draft.photos[4] !== 'demo' ? (
                <TouchableOpacity onPress={() => setZoom(draft.photos[4]!)}
                  style={{ height: 170, borderRadius: 8, overflow: 'hidden', borderWidth: 1, borderColor: C.border, marginBottom: 12, backgroundColor: C.card }}>
                  <Image source={{ uri: draft.photos[4]! }} style={{ width: '100%', height: '100%' }} resizeMode="contain" />
                  <View style={{ position: 'absolute', top: 6, left: 6 }}><Chip text="Signature page · tap to enlarge" tone="muted" /></View>
                </TouchableOpacity>
              ) : null}

              {g.defs.map((f) => {
                const status = fieldStatus(f, fields[f.key]);
                return (
                  <View key={f.key} style={{ marginBottom: 12 }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 4, gap: 6 }}>
                      <Text style={{ color: C.sub, fontSize: 12, flexShrink: 1 }}>{f.label}{f.required ? ' *' : ''}</Text>
                      {f.options ? (
                        <Chip text={fields[f.key] ? 'Ticked' : 'Not ticked'}
                          tone={fields[f.key] ? 'ok' : f.required ? 'warn' : 'muted'} />
                      ) : (
                        <Chip text={status === 'ok' ? 'Verified' : status === 'check' ? 'Check' : 'Optional'}
                          tone={status === 'ok' ? 'ok' : status === 'check' ? 'warn' : 'muted'} />
                      )}
                    </View>

                    {f.options ? (
                      <TickGroup options={f.options} value={fields[f.key] ?? ''} disabled={readOnly}
                        onChange={(v) => set(f.key, v)} />
                    ) : (
                      <TextInput
                        value={fields[f.key] ?? ''}
                        editable={!readOnly}
                        keyboardType={f.keyboard ?? 'default'}
                        autoCapitalize="none"
                        onChangeText={(t) => set(f.key, t)}
                        style={{ borderWidth: 1, borderColor: status === 'check' ? C.warn : C.border, borderRadius: 8,
                          padding: 12, fontSize: 15, color: C.text, backgroundColor: readOnly ? C.card : C.bg }}
                      />
                    )}
                  </View>
                );
              })}
            </View>
          );
        })}

        {!readOnly && (
          <>
            {!allPages && (
              <Text style={{ color: C.warn, marginVertical: 6 }}>All {PAGE_COUNT} pages must be captured before registering.</Text>
            )}
            {bad > 0 && (
              <Text style={{ color: C.warn, marginVertical: 6 }}>{bad} field(s) marked “Check” need fixing before registering.</Text>
            )}
            <Btn title="Register applicant" icon="archive-outline" onPress={onRegister} disabled={!canRegister} />
            <Btn kind="ghost" title={source === 'scan' ? 'Apply changes' : 'Save as pending'} onPress={onSave} />
          </>
        )}
      </ScrollView>

      <Modal visible={!!zoom} transparent animationType="fade" onRequestClose={() => setZoom(null)}>
        <TouchableOpacity activeOpacity={1} onPress={() => setZoom(null)}
          style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.92)', justifyContent: 'center' }}>
          {zoom ? <Image source={{ uri: zoom }} style={{ width: '100%', height: '90%' }} resizeMode="contain" /> : null}
        </TouchableOpacity>
      </Modal>
    </>
  );
}