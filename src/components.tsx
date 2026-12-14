// import React from 'react';
// import { ActivityIndicator, Alert, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
// import { SafeAreaView } from 'react-native-safe-area-context';
// import { Ionicons } from '@expo/vector-icons';
// import { C } from './theme';
// import { FieldStatus } from './validation';

// export function Screen({ children }: { children: React.ReactNode }) {
//   return (
//     <SafeAreaView edges={['top', 'left', 'right']} style={{ flex: 1, backgroundColor: C.bg }}>
//       {children}
//     </SafeAreaView>
//   );
// }

// export function AppHeader() {
//   return (
//     <View style={s.header}>
//       <View style={s.logo}><Ionicons name="scan-outline" size={22} color="#fff" /></View>
//       <View style={{ flex: 1, marginLeft: 10 }}>
//         <Text style={s.appName}>AutoScan</Text>
//         <Text style={s.appSub}>Mobile form scanner</Text>
//       </View>
//       <TouchableOpacity
//         onPress={() =>
//           Alert.alert('About AutoScan',
//             'Capture a paper registration form, let OCR extract the fields, validate them, then register the applicant.')}
//       >
//         <Ionicons name="information-circle-outline" size={24} color={C.sub} />
//       </TouchableOpacity>
//     </View>
//   );
// }

// export function Chip({ text, tone = 'ok' }: { text: string; tone?: 'ok' | 'warn' | 'muted' }) {
//   const bg = tone === 'warn' ? C.warnTint : tone === 'muted' ? '#EEF0EF' : C.tint;
//   const fg = tone === 'warn' ? C.warn : tone === 'muted' ? C.sub : C.primary;
//   return (
//     <View style={[s.chip, { backgroundColor: bg }]}>
//       <Text style={{ color: fg, fontSize: 12, fontWeight: '600' }}>{text}</Text>
//     </View>
//   );
// }

// export function Btn({ title, icon, onPress, kind = 'primary', disabled, loading }: {
//   title: string; icon?: string; onPress: () => void;
//   kind?: 'primary' | 'ghost'; disabled?: boolean; loading?: boolean;
// }) {
//   const primary = kind === 'primary';
//   const fg = primary ? '#fff' : C.text;
//   return (
//     <TouchableOpacity
//       onPress={onPress}
//       disabled={disabled || loading}
//       style={[s.btn, primary ? { backgroundColor: C.primary } : { borderWidth: 1, borderColor: C.border },
//         disabled && { opacity: 0.5 }]}
//     >
//       {loading ? <ActivityIndicator color={fg} /> : (
//         <>
//           {icon ? <Ionicons name={icon as any} size={18} color={fg} style={{ marginRight: 8 }} /> : null}
//           <Text style={{ color: fg, fontWeight: '600', fontSize: 15 }}>{title}</Text>
//         </>
//       )}
//     </TouchableOpacity>
//   );
// }

// export function SearchBox({ value, onChangeText }: { value: string; onChangeText: (t: string) => void }) {
//   return (
//     <TextInput
//       value={value}
//       onChangeText={onChangeText}
//       placeholder="Search name or form ID"
//       placeholderTextColor={C.sub}
//       style={s.search}
//     />
//   );
// }

// export function Note({ text }: { text: string }) {
//   return (
//     <View style={s.note}><Text style={{ color: C.primary }}>{text}</Text></View>
//   );
// }

// export function FieldBox({ label, icon, value, status }: {
//   label: string; icon: string; value: string; status: FieldStatus;
// }) {
//   const tone = status === 'ok' ? 'ok' : status === 'check' ? 'warn' : 'muted';
//   const text = status === 'ok' ? 'Verified' : status === 'check' ? 'Check' : 'Optional';
//   return (
//     <View style={s.fieldWrap}>
//       <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 4, flexWrap: 'wrap' }}>
//         <Ionicons name={icon as any} size={13} color={C.sub} />
//         <Text style={s.fieldLabel} numberOfLines={1}>{label}</Text>
//       </View>
//       <View style={[s.fieldValue, status === 'check' && { borderColor: C.warn }]}>
//         <Text style={{ color: C.text, fontSize: 14 }} numberOfLines={1}>{value || '—'}</Text>
//       </View>
//       <View style={{ flexDirection: 'row', marginTop: 4 }}>
//         <Chip text={text} tone={tone} />
//       </View>
//     </View>
//   );
// }

// const s = StyleSheet.create({
//   header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 10 },
//   logo: { width: 38, height: 38, borderRadius: 10, backgroundColor: C.primary, alignItems: 'center', justifyContent: 'center' },
//   appName: { fontSize: 17, fontWeight: '700', color: C.text },
//   appSub: { fontSize: 12, color: C.sub },
//   chip: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 10 },
//   btn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', padding: 14, borderRadius: 12, marginVertical: 5 },
//   search: { borderWidth: 1, borderColor: C.border, borderRadius: 10, padding: 12, fontSize: 15, color: C.text, marginVertical: 12 },
//   note: { backgroundColor: C.tint, padding: 14, borderRadius: 10 },
//   fieldWrap: { width: '48%', marginBottom: 10 },
//   fieldLabel: { color: C.sub, fontSize: 12, marginLeft: 4, flexShrink: 1 },
//   fieldValue: { borderWidth: 1, borderColor: C.border, backgroundColor: C.card, borderRadius: 8, padding: 10 },
// });
import React from 'react';
import { ActivityIndicator, Alert, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { C } from './theme';
import { FieldStatus } from './validation';

export function Screen({ children }: { children: React.ReactNode }) {
  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={{ flex: 1, backgroundColor: C.bg }}>
      {children}
    </SafeAreaView>
  );
}

export function AppHeader() {
  return (
    <View style={s.header}>
      <View style={s.logo}><Ionicons name="scan-outline" size={22} color="#fff" /></View>
      <View style={{ flex: 1, marginLeft: 10 }}>
        <Text style={s.appName}>AutoScan</Text>
        <Text style={s.appSub}>Mobile form scanner</Text>
      </View>
      <TouchableOpacity
        onPress={() =>
          Alert.alert('About AutoScan',
            'Capture a paper registration form, let OCR extract the fields, validate them, then register the applicant.')}
      >
        <Ionicons name="information-circle-outline" size={24} color={C.sub} />
      </TouchableOpacity>
    </View>
  );
}

export function Chip({ text, tone = 'ok' }: { text: string; tone?: 'ok' | 'warn' | 'muted' }) {
  const bg = tone === 'warn' ? C.warnTint : tone === 'muted' ? '#EEF0EF' : C.tint;
  const fg = tone === 'warn' ? C.warn : tone === 'muted' ? C.sub : C.primary;
  return (
    <View style={[s.chip, { backgroundColor: bg }]}>
      <Text style={{ color: fg, fontSize: 12, fontWeight: '600' }}>{text}</Text>
    </View>
  );
}

export function Btn({ title, icon, onPress, kind = 'primary', disabled, loading }: {
  title: string; icon?: string; onPress: () => void;
  kind?: 'primary' | 'ghost'; disabled?: boolean; loading?: boolean;
}) {
  const primary = kind === 'primary';
  const fg = primary ? '#fff' : C.text;
  return (
    <TouchableOpacity
      onPress={onPress}
      disabled={disabled || loading}
      style={[s.btn, primary ? { backgroundColor: C.primary } : { borderWidth: 1, borderColor: C.border },
        disabled && { opacity: 0.5 }]}
    >
      {loading ? <ActivityIndicator color={fg} /> : (
        <>
          {icon ? <Ionicons name={icon as any} size={18} color={fg} style={{ marginRight: 8 }} /> : null}
          <Text style={{ color: fg, fontWeight: '600', fontSize: 15 }}>{title}</Text>
        </>
      )}
    </TouchableOpacity>
  );
}

export function SearchBox({ value, onChangeText }: { value: string; onChangeText: (t: string) => void }) {
  return (
    <TextInput
      value={value}
      onChangeText={onChangeText}
      placeholder="Search name or form ID"
      placeholderTextColor={C.sub}
      style={s.search}
    />
  );
}

export function Note({ text }: { text: string }) {
  return (
    <View style={s.note}><Text style={{ color: C.primary }}>{text}</Text></View>
  );
}

export function FieldBox({ label, icon, value, status }: {
  label: string; icon: string; value: string; status: FieldStatus;
}) {
  const tone = status === 'ok' ? 'ok' : status === 'check' ? 'warn' : 'muted';
  const text = status === 'ok' ? 'Verified' : status === 'check' ? 'Check' : 'Optional';
  return (
    <View style={s.fieldWrap}>
      <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 4, flexWrap: 'wrap' }}>
        <Ionicons name={icon as any} size={13} color={C.sub} />
        <Text style={s.fieldLabel} numberOfLines={1}>{label}</Text>
      </View>
      <View style={[s.fieldValue, status === 'check' && { borderColor: C.warn }]}>
        <Text style={{ color: C.text, fontSize: 14 }} numberOfLines={1}>{value || '—'}</Text>
      </View>
      <View style={{ flexDirection: 'row', marginTop: 4 }}>
        <Chip text={text} tone={tone} />
      </View>
    </View>
  );
}

// Tick-box list: tap an option to tick it (tap again to untick). Only one can be ticked.
export function TickGroup({ options, value, onChange, disabled }: {
  options: string[]; value: string; onChange?: (v: string) => void; disabled?: boolean;
}) {
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
      {options.map((o) => {
        const on = value === o;
        return (
          <TouchableOpacity
            key={o}
            activeOpacity={0.7}
            disabled={disabled || !onChange}
            onPress={() => onChange?.(on ? '' : o)}
            style={[s.tickRow, on && { backgroundColor: C.tint, borderColor: C.primary }]}
          >
            <Ionicons name={on ? 'checkbox' : 'square-outline'} size={24} color={on ? C.primary : C.sub} />
            <Text style={{ marginLeft: 8, flexShrink: 1, fontSize: 14, color: on ? C.primary : C.text, fontWeight: on ? '700' : '400' }}>
              {o}
            </Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

const s = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 10 },
  logo: { width: 38, height: 38, borderRadius: 10, backgroundColor: C.primary, alignItems: 'center', justifyContent: 'center' },
  appName: { fontSize: 17, fontWeight: '700', color: C.text },
  appSub: { fontSize: 12, color: C.sub },
  chip: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 10 },
  btn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', padding: 14, borderRadius: 12, marginVertical: 5 },
  search: { borderWidth: 1, borderColor: C.border, borderRadius: 10, padding: 12, fontSize: 15, color: C.text, marginVertical: 12 },
  note: { backgroundColor: C.tint, padding: 14, borderRadius: 10 },
  fieldWrap: { width: '48%', marginBottom: 10 },
  fieldLabel: { color: C.sub, fontSize: 12, marginLeft: 4, flexShrink: 1 },
  tickRow: { width: '50%', flexDirection: 'row', alignItems: 'center', paddingVertical: 8, paddingHorizontal: 8, borderRadius: 10, borderWidth: 1, borderColor: 'transparent' },
  fieldValue: { borderWidth: 1, borderColor: C.border, backgroundColor: C.card, borderRadius: 8, padding: 10 },
});