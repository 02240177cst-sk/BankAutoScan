import React, { useEffect, useRef, useState } from 'react';
import { Alert, Image, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { AppHeader, Btn, Chip, FieldBox, Screen } from '../components';
import { useStore } from '../store';
import { mergePage, nextSample, ocrText } from '../ocr';
import { FIELD_DEFS, fieldStatus, isReady, progress, REQUIRED_DEFS } from '../validation';
import { Draft, RootStackParamList } from '../types';
import { C } from '../theme';

type Nav = NativeStackNavigationProp<RootStackParamList>;

const PAGE_NAMES = ['Customer information', 'Spouse & income'];

// Fake paper form with green highlight boxes, used in demo mode.
function SamplePaper({ draft }: { draft: Draft }) {
  const f = draft.fields;
  const rows: [string, string][] = [
    ['Full Name', f.fullName], ['Date of Birth (DD/MM/YYYY)', f.dob],
    ['ID Number', f.cid], ['Mobile Number', `+975 ${f.phone}`], ['Email ID', f.email],
  ];
  return (
    <View style={s.previewBg}>
      <View style={s.paper}>
        <Text style={s.paperTitle}>CUSTOMER INFORMATION FORM (RETAIL)</Text>
        {rows.map(([label, value]) => (
          <View key={label} style={{ marginTop: 5 }}>
            <Text style={s.paperLabel}>{label}</Text>
            <View style={s.paperBox}><Text style={s.paperValue} numberOfLines={1}>{value}</Text></View>
          </View>
        ))}
      </View>
      <View style={s.detected}><Chip text="Form detected · Sample scan · 2 pages" /></View>
    </View>
  );
}

export default function ScanScreen() {
  const nav = useNavigation<Nav>();
  const { settings, scanDraft, setScanDraft, save } = useStore();
  const [perm, requestPerm] = useCameraPermissions();
  const camRef = useRef<CameraView>(null);
  const [busy, setBusy] = useState(false);
  const [showAll, setShowAll] = useState(false);

  // Demo mode: always keep a sample form loaded.
  useEffect(() => {
    if (settings.sample && !scanDraft) setScanDraft(nextSample());
  }, [settings.sample, scanDraft, setScanDraft]);

  const live = !settings.sample;
  const photos = scanDraft?.photos ?? [null, null];
  // Which page the camera should capture now (null = both pages captured).
  const page: 1 | 2 | null = !live ? null : !photos[0] ? 1 : !photos[1] ? 2 : null;
  const pagesDone = !!photos[0] && !!photos[1];

  const capture = async () => {
    if (!camRef.current || !page) return;
    setBusy(true);
    try {
      const pic = await camRef.current.takePictureAsync({ base64: true, quality: 0.3 });
      if (!pic?.base64) throw new Error('Camera returned no image');

      let text = '';
      if (settings.key) {
        try {
          text = await ocrText(pic.base64, settings.key);
        } catch (e: any) {
          Alert.alert(`Could not read page ${page}`, `${e?.message ?? e}\n\nYou can type the details in Review / Edit.`);
        }
      } else {
        Alert.alert('Photo captured', 'No OCR key in Settings, so type the details in Review / Edit.');
      }
      setScanDraft(mergePage(scanDraft, page, text, pic.uri));
    } catch (e: any) {
      Alert.alert('Capture failed', e?.message ?? String(e));
    } finally {
      setBusy(false);
    }
  };

  const retake = (p: 1 | 2) => {
    if (!scanDraft) return;
    const next = [...scanDraft.photos];
    next[p - 1] = null;
    setScanDraft({ ...scanDraft, photos: next });
  };

  const next = () => setScanDraft(null);

  const ready = !!scanDraft && pagesDone && isReady(scanDraft);
  const prog = scanDraft ? progress(scanDraft.fields) : { valid: 0, total: REQUIRED_DEFS.length };

  const register = async () => {
    if (!scanDraft) return;
    await save(scanDraft, ready ? 'registered' : 'pending');
    Alert.alert(ready ? 'Registered' : 'Saved to Pending', scanDraft.fields.fullName || scanDraft.formId);
    next();
  };

  const visible = showAll ? FIELD_DEFS : REQUIRED_DEFS;

  return (
    <Screen>
      <AppHeader />
      <ScrollView>
        {/* ---------- Preview area ---------- */}
        {!live && scanDraft ? (
          <View style={{ height: 300 }}><SamplePaper draft={scanDraft} /></View>
        ) : page !== null ? (
          <View style={{ height: 320 }}>
            {perm?.granted ? (
              <View style={{ flex: 1 }}>
                <CameraView ref={camRef} style={{ flex: 1 }} facing="back" />
                <View style={s.frame} pointerEvents="none" />
                <View style={s.banner}>
                  <Text style={s.bannerText}>Page {page} of 2 · {PAGE_NAMES[page - 1]}</Text>
                </View>
                <TouchableOpacity style={s.shutter} onPress={capture} disabled={busy}>
                  <Ionicons name={busy ? 'hourglass-outline' : 'camera'} size={28} color="#fff" />
                </TouchableOpacity>
              </View>
            ) : (
              <View style={[s.previewBg, { padding: 24 }]}>
                <Text style={{ color: '#fff', textAlign: 'center', marginBottom: 12 }}>
                  Camera access is needed to scan forms.
                </Text>
                <Btn title="Allow camera" onPress={requestPerm} />
              </View>
            )}
          </View>
        ) : (
          // Both pages captured: show the two photos so the staff member can verify them.
          <View style={s.thumbs}>
            {[0, 1].map((i) => (
              <View key={i} style={s.thumb}>
                {photos[i] ? <Image source={{ uri: photos[i]! }} style={{ flex: 1 }} resizeMode="cover" /> : null}
                <View style={s.thumbTag}><Text style={s.thumbTagText}>Page {i + 1}</Text></View>
              </View>
            ))}
          </View>
        )}

        {/* ---------- Results card ---------- */}
        <View style={s.card}>
          {!scanDraft ? (
            <Text style={{ color: C.sub, textAlign: 'center', padding: 16 }}>
              {busy ? 'Reading the page…' : 'Frame page 1 of the form (Customer Information) and tap the camera button.'}
            </Text>
          ) : (
            <>
              <View style={s.rowBetween}>
                <Text style={s.cardTitle}>Auto-extracted data</Text>
                <Chip
                  text={scanDraft.confidence === 0 ? 'Review needed' : `${(scanDraft.confidence * 100).toFixed(1)}% confidence`}
                  tone={scanDraft.confidence >= 0.95 ? 'ok' : 'warn'}
                />
              </View>
              <Text style={s.sub}>
                {prog.valid} of {prog.total} required fields valid
                {live ? ` · Page 1 ${photos[0] ? '✓' : '…'} · Page 2 ${photos[1] ? '✓' : '…'}` : ''}
              </Text>
              {live && page !== null && (
                <Text style={s.hint}>Now capture page {page} to finish this form.</Text>
              )}

              <View style={s.grid}>
                {visible.map((f) => (
                  <FieldBox key={f.key} label={f.label} icon={f.icon}
                    value={scanDraft.fields[f.key]} status={fieldStatus(f, scanDraft.fields[f.key])} />
                ))}
              </View>

              <TouchableOpacity onPress={() => setShowAll(!showAll)}>
                <Text style={{ color: C.primary, fontWeight: '600', marginBottom: 8 }}>
                  {showAll ? 'Show required fields only' : 'See all fields ›'}
                </Text>
              </TouchableOpacity>

              <Btn
                title={ready ? 'Register applicant' : 'Save to pending'}
                icon="archive-outline"
                onPress={register}
                disabled={!pagesDone}
              />
              <View style={{ flexDirection: 'row', gap: 8 }}>
                <View style={{ flex: 1 }}>
                  <Btn kind="ghost" title="Review / Edit" icon="create-outline"
                    onPress={() => nav.navigate('Review', { draft: scanDraft, source: 'scan' })} />
                </View>
                <View style={{ flex: 1 }}>
                  <Btn kind="ghost" title="Scan next form" icon="scan-outline" onPress={next} />
                </View>
              </View>
              {live && (
                <View style={{ flexDirection: 'row', gap: 8 }}>
                  <View style={{ flex: 1 }}>
                    <Btn kind="ghost" title="Retake page 1" onPress={() => retake(1)} disabled={!photos[0]} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Btn kind="ghost" title="Retake page 2" onPress={() => retake(2)} disabled={!photos[1]} />
                  </View>
                </View>
              )}
            </>
          )}
        </View>
      </ScrollView>
    </Screen>
  );
}

const s = StyleSheet.create({
  previewBg: { flex: 1, backgroundColor: '#5B4A3A', alignItems: 'center', justifyContent: 'center' },
  paper: { width: 240, backgroundColor: '#F4F1E6', borderRadius: 6, padding: 12, transform: [{ rotate: '-2deg' }] },
  paperTitle: { fontWeight: '800', fontSize: 10, color: '#223', textAlign: 'center', marginBottom: 2 },
  paperLabel: { fontSize: 9, color: '#556' },
  paperBox: { borderWidth: 1.5, borderColor: '#2FBF86', backgroundColor: '#E3F6EC', paddingHorizontal: 4, paddingVertical: 2, borderRadius: 3 },
  paperValue: { fontSize: 10, color: '#14614B' },
  detected: { position: 'absolute', bottom: 8, alignSelf: 'center' },
  frame: { position: 'absolute', top: 40, bottom: 24, left: 20, right: 20, borderWidth: 3, borderColor: '#2FBF86', borderRadius: 12 },
  banner: { position: 'absolute', top: 8, alignSelf: 'center', backgroundColor: 'rgba(0,0,0,0.6)', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 14 },
  bannerText: { color: '#fff', fontWeight: '600', fontSize: 13 },
  shutter: { position: 'absolute', bottom: 12, alignSelf: 'center', backgroundColor: C.primary, width: 56, height: 56, borderRadius: 28, alignItems: 'center', justifyContent: 'center' },
  thumbs: { flexDirection: 'row', gap: 8, padding: 12, height: 240, backgroundColor: '#1d2420' },
  thumb: { flex: 1, borderRadius: 8, overflow: 'hidden', backgroundColor: '#333' },
  thumbTag: { position: 'absolute', top: 6, left: 6, backgroundColor: 'rgba(0,0,0,0.65)', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 10 },
  thumbTagText: { color: '#fff', fontSize: 12, fontWeight: '600' },
  card: { backgroundColor: C.bg, marginTop: -16, borderTopLeftRadius: 20, borderTopRightRadius: 20, padding: 16, minHeight: 300 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  cardTitle: { fontSize: 16, fontWeight: '700', color: C.text },
  sub: { color: C.sub, marginTop: 2, marginBottom: 8, fontSize: 13 },
  hint: { color: C.warn, marginBottom: 8, fontSize: 13, fontWeight: '600' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' },
});