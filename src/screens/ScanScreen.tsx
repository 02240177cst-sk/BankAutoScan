import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { ActivityIndicator, Alert, Image, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppHeader, Btn, Chip, FieldBox, Screen, TickGroup } from '../components';
import { useStore } from '../store';
import { mergePage, nextSample, ocrText } from '../ocr';
import { FIELD_DEFS, fieldStatus, isReady, PAGE_COUNT, PAGE_NAMES, progress, REQUIRED_DEFS } from '../validation';
import { Draft, PageNo, RootStackParamList } from '../types';
import { C } from '../theme';

type Nav = NativeStackNavigationProp<RootStackParamList>;

const PAGES: PageNo[] = [1, 2, 3, 4, 5];

// Fake paper form with green highlight boxes, used in demo mode.
function SamplePaper({ draft }: { draft: Draft }) {
  const f = draft.fields;
  const rows: [string, string][] = [
    ['Branch', f.branch], ['Date', f.accDate], ['Name', f.accName],
    ['Account Type', f.accountType], ['Mode of Operation', f.modeOfOperation],
  ];
  return (
    <View style={s.previewBg}>
      <View style={s.paper}>
        <Text style={s.paperTitle}>SAVING ACCOUNT OPENING FORM</Text>
        {rows.map(([label, value]) => (
          <View key={label} style={{ marginTop: 5 }}>
            <Text style={s.paperLabel}>{label}</Text>
            <View style={s.paperBox}><Text style={s.paperValue} numberOfLines={1}>{value}</Text></View>
          </View>
        ))}
      </View>
      <View style={s.detected}><Chip text={`Form detected · Sample scan · ${PAGE_COUNT} pages`} /></View>
    </View>
  );
}

export default function ScanScreen() {
  const nav = useNavigation<Nav>();
  const tabNav = useNavigation<any>();
  const insets = useSafeAreaInsets();
  const { settings, scanDraft, setScanDraft, save } = useStore();
  const [perm, requestPerm] = useCameraPermissions();
  const camRef = useRef<CameraView>(null);
  const [busy, setBusy] = useState(false);
  const [showAll, setShowAll] = useState(false);
  const [capturing, setCapturing] = useState<PageNo | null>(null);   // set when retaking a page

  // Demo mode: always keep a sample form loaded.
  useEffect(() => {
    if (settings.sample && !scanDraft) setScanDraft(nextSample());
  }, [settings.sample, scanDraft, setScanDraft]);

  const live = !settings.sample;
  const photos = scanDraft?.photos ?? PAGES.map(() => null);
  const pagesDone = PAGES.every((p) => !!photos[p - 1]);
  const firstMissing = PAGES.find((p) => !photos[p - 1]) ?? null;
  // Which page the full-screen camera is capturing (null = show the results).
  const target: PageNo | null = !live ? null : (capturing ?? firstMissing);

  // Hide the bottom tabs while a form is half-scanned, so the camera is truly full screen.
  useLayoutEffect(() => {
    tabNav.setOptions({ tabBarStyle: target !== null && !!scanDraft ? { display: 'none' } : undefined });
  }, [tabNav, target, scanDraft]);

  const capture = async () => {
    if (!camRef.current || target === null) return;
    const p = target;
    setBusy(true);
    try {
      const pic = await camRef.current.takePictureAsync({ base64: true, quality: 0.3 });
      if (!pic?.base64) throw new Error('Camera returned no image');

      let text = '';
      if (settings.key) {
        try {
          text = await ocrText(pic.base64, settings.key);
        } catch (e: any) {
          Alert.alert(`Could not read page ${p}`, `${e?.message ?? e}\n\nYou can type the details in Review / Edit.`);
        }
      } else {
        Alert.alert('Photo captured', 'No OCR key in Settings, so type the details in Review / Edit.');
      }
      setScanDraft(mergePage(scanDraft, p, text, pic.uri));
      setCapturing(null);          // next: the next missing page, or the results
    } catch (e: any) {
      Alert.alert('Capture failed', e?.message ?? String(e));
    } finally {
      setBusy(false);
    }
  };

  const cancelCapture = () => {
    if (pagesDone) { setCapturing(null); return; }
    Alert.alert('Discard this form?', 'The photos and data of this half-scanned form will be removed.', [
      { text: 'Keep scanning', style: 'cancel' },
      { text: 'Discard', style: 'destructive', onPress: () => { setScanDraft(null); setCapturing(null); } },
    ]);
  };

  const next = () => { setCapturing(null); setScanDraft(null); };

  const setField = (key: string, value: string) => {
    if (scanDraft) setScanDraft({ ...scanDraft, fields: { ...scanDraft.fields, [key]: value } });
  };

  const ready = !!scanDraft && pagesDone && isReady(scanDraft);
  const prog = scanDraft ? progress(scanDraft.fields) : { valid: 0, total: REQUIRED_DEFS.length };

  const register = async () => {
    if (!scanDraft) return;
    await save(scanDraft, ready ? 'registered' : 'pending');
    Alert.alert(ready ? 'Registered' : 'Saved to Pending', scanDraft.fields.fullName || scanDraft.fields.accName || scanDraft.formId);
    next();
  };

  // ======================= FULL-SCREEN CAMERA =======================
  if (target !== null) {
    const bottomPad = scanDraft ? insets.bottom : 0;
    return (
      <View style={{ flex: 1, backgroundColor: '#000' }}>
        <StatusBar style="light" />
        {perm?.granted ? (
          <>
            <CameraView ref={camRef} style={StyleSheet.absoluteFill} facing="back" />
            <View pointerEvents="none" style={[s.fullFrame, { top: insets.top + 64, bottom: 150 + bottomPad }]} />

            <View style={[s.topBar, { top: insets.top + 8 }]}>
              {scanDraft ? (
                <TouchableOpacity style={s.closeBtn} onPress={cancelCapture}>
                  <Ionicons name="close" size={22} color="#fff" />
                </TouchableOpacity>
              ) : <View style={{ width: 40 }} />}
              <View style={s.banner}>
                <Text style={s.bannerText}>Page {target} of {PAGE_COUNT} · {PAGE_NAMES[target - 1]}</Text>
              </View>
              <View style={{ width: 40 }} />
            </View>

            <View style={[s.bottomBar, { bottom: 24 + bottomPad }]}>
              
              <Text style={s.tip}>{target === 5 ? 'Keep the signature clear and inside the frame' : 'Fit the whole page inside the green frame'}</Text>
              <TouchableOpacity style={s.shutterBig} onPress={capture} disabled={busy}>
                {busy ? <ActivityIndicator color="#fff" /> : <Ionicons name="camera" size={32} color="#fff" />}
              </TouchableOpacity>
              <Text style={s.tip}>{busy ? 'Reading the page…' : `Tap to capture page ${target}`}</Text>
            </View>
          </>
        ) : (
          <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 }}>
            <Text style={{ color: '#fff', textAlign: 'center', marginBottom: 12 }}>
              Camera access is needed to scan forms.
            </Text>
            <Btn title="Allow camera" onPress={requestPerm} />
          </View>
        )}
      </View>
    );
  }

  // ======================= RESULTS =======================
  const visible = showAll ? FIELD_DEFS : REQUIRED_DEFS;

  return (
    <Screen>
      <AppHeader />
      <ScrollView>
        {live ? (
          // All pages captured: show the photos so the staff member can verify them.
          <View style={s.thumbs}>
            {PAGES.map((p) => (
              <View key={p} style={s.thumb}>
                {photos[p - 1] ? <Image source={{ uri: photos[p - 1]! }} style={{ flex: 1 }} resizeMode="cover" /> : null}
                <View style={s.thumbTag}><Text style={s.thumbTagText}>Page {p}</Text></View>
              </View>
            ))}
          </View>
        ) : scanDraft ? (
          <View style={{ height: 300 }}><SamplePaper draft={scanDraft} /></View>
        ) : <View style={{ height: 300 }} />}

        <View style={s.card}>
          {!scanDraft ? (
            <Text style={{ color: C.sub, textAlign: 'center', padding: 16 }}>Loading…</Text>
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
                {prog.valid} of {prog.total} required fields valid{live ? ` · ${PAGE_COUNT} pages captured ✓` : ''}
              </Text>

              <View style={s.grid}>
                {visible.map((f) =>
                  f.options ? (
                    <View key={f.key} style={{ width: '100%', marginBottom: 12 }}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 4 }}>
                        <Ionicons name={f.icon as any} size={13} color={C.sub} />
                        <Text style={{ color: C.sub, fontSize: 12, flexShrink: 1 }}>{f.label}{f.required ? ' *' : ''}</Text>
                        <Chip text={scanDraft.fields[f.key] ? 'Ticked' : 'Not ticked'}
                          tone={scanDraft.fields[f.key] ? 'ok' : f.required ? 'warn' : 'muted'} />
                      </View>
                      <TickGroup options={f.options} value={scanDraft.fields[f.key] ?? ''} onChange={(v) => setField(f.key, v)} />
                    </View>
                  ) : (
                    <FieldBox key={f.key} label={f.label} icon={f.icon}
                      value={scanDraft.fields[f.key]} status={fieldStatus(f, scanDraft.fields[f.key])} />
                  ))}
              </View>

              <TouchableOpacity onPress={() => setShowAll(!showAll)}>
                <Text style={{ color: C.primary, fontWeight: '600', marginBottom: 8 }}>
                  {showAll ? 'Show required fields only' : 'See all fields and tick options ›'}
                </Text>
              </TouchableOpacity>

              <Btn
                title={ready ? 'Register applicant' : 'Save to pending'}
                icon="archive-outline"
                onPress={register}
                disabled={live && !pagesDone}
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
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                  {PAGES.map((p) => (
                    <View key={p} style={{ width: '48.5%' }}>
                      <Btn kind="ghost" title={`Retake page ${p}`} icon="camera-outline" onPress={() => setCapturing(p)} />
                    </View>
                  ))}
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

  fullFrame: { position: 'absolute', left: 18, right: 18, borderWidth: 3, borderColor: '#a10303', borderRadius: 12 },
  topBar: { position: 'absolute', left: 12, right: 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  closeBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: 'rgba(0,0,0,0.55)', alignItems: 'center', justifyContent: 'center' },
  banner: { backgroundColor: 'rgba(0,0,0,0.6)', paddingHorizontal: 14, paddingVertical: 7, borderRadius: 16 },
  bannerText: { color: '#fff', fontWeight: '700', fontSize: 14 },
  bottomBar: { position: 'absolute', left: 0, right: 0, alignItems: 'center' },
  shutterBig: { width: 72, height: 72, borderRadius: 36, backgroundColor: C.primary, borderWidth: 4, borderColor: '#fff', alignItems: 'center', justifyContent: 'center', marginVertical: 8 },
  tip: { color: '#fff', fontSize: 13, backgroundColor: 'rgba(0,0,0,0.5)', paddingHorizontal: 10, paddingVertical: 3, borderRadius: 10, overflow: 'hidden' },

  thumbs: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, padding: 12, paddingBottom: 28, backgroundColor: '#1d2420' },
  thumb: { width: '48.5%', height: 150, borderRadius: 8, overflow: 'hidden', backgroundColor: '#333' },
  thumbTag: { position: 'absolute', top: 6, left: 6, backgroundColor: 'rgba(0,0,0,0.65)', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 10 },
  thumbTagText: { color: '#fff', fontSize: 12, fontWeight: '600' },
  card: { backgroundColor: C.bg, marginTop: -16, borderTopLeftRadius: 20, borderTopRightRadius: 20, padding: 16, minHeight: 300 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  cardTitle: { fontSize: 16, fontWeight: '700', color: C.text },
  sub: { color: C.sub, marginTop: 2, marginBottom: 10, fontSize: 13 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' },
});