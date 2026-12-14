import React, { useState } from 'react';
import { Image, Modal, ScrollView, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Btn, Chip } from '../components';
import { useStore } from '../store';
import { FIELD_GROUPS, fieldStatus, problems, progress } from '../validation';
import { Draft, Fields, RootStackParamList } from '../types';
import { C } from '../theme';

const PAGE_TITLES = { 1: 'Page 1 · Customer information', 2: 'Page 2 · Spouse & income' };

export default function ReviewScreen({ route, navigation }: NativeStackScreenProps<RootStackParamList, 'Review'>) {
  const { draft, source } = route.params;
  const { save, setScanDraft } = useStore();
  const [fields, setFields] = useState<Fields>(draft.fields);
  const [zoom, setZoom] = useState<string | null>(null);

  const readOnly = source === 'registered';
  const edited: Draft = { ...draft, fields };
  const prog = progress(fields);
  const bad = problems(fields);
  const bothPages = !!draft.photos[0] && !!draft.photos[1];
  const canRegister = bad === 0 && bothPages;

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

        {/* Photos of the two pages, to compare against the fields below */}
        <View style={{ flexDirection: 'row', gap: 8, marginBottom: 12 }}>
          {[0, 1].map((i) => {
            const uri = draft.photos[i];
            const real = uri && uri !== 'demo';
            return (
              <TouchableOpacity key={i} disabled={!real} onPress={() => real && setZoom(uri!)}
                style={{ flex: 1, height: 110, borderRadius: 8, overflow: 'hidden', backgroundColor: C.card,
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
                  {PAGE_TITLES[g.page]}
                </Text>
              )}
              <Text style={{ fontSize: 14, fontWeight: '700', color: C.text, marginTop: 12, marginBottom: 6 }}>
                {g.section}
              </Text>

              {g.defs.map((f) => {
                const status = fieldStatus(f, fields[f.key]);
                return (
                  <View key={f.key} style={{ marginBottom: 12 }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 4, gap: 6 }}>
                      <Text style={{ color: C.sub, fontSize: 12, flexShrink: 1 }}>{f.label}{f.required ? ' *' : ''}</Text>
                      <Chip text={status === 'ok' ? 'Verified' : status === 'check' ? 'Check' : 'Optional'}
                        tone={status === 'ok' ? 'ok' : status === 'check' ? 'warn' : 'muted'} />
                    </View>

                    {f.options ? (
                      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
                        {f.options.map((o) => {
                          const on = fields[f.key] === o;
                          return (
                            <TouchableOpacity key={o} disabled={readOnly}
                              onPress={() => set(f.key, on ? '' : o)}
                              style={{ paddingHorizontal: 12, paddingVertical: 8, borderRadius: 16, borderWidth: 1,
                                borderColor: on ? C.primary : C.border, backgroundColor: on ? C.tint : C.bg }}>
                              <Text style={{ color: on ? C.primary : C.text, fontWeight: on ? '700' : '400', fontSize: 13 }}>{o}</Text>
                            </TouchableOpacity>
                          );
                        })}
                      </View>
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
            {!bothPages && (
              <Text style={{ color: C.warn, marginVertical: 6 }}>Both pages must be captured before registering.</Text>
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