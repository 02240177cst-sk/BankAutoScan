import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { Alert } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { listForms, seedIfEmpty, upsertForm } from './db';
import { Draft, FormRecord, Settings, Status } from './types';

const defaults: Settings = { sample: true, endpoint: '', key: '' };   // endpoint = server URL

type Ctx = {
  ready: boolean;
  forms: FormRecord[];
  settings: Settings;
  setSettings: (p: Partial<Settings>) => void;
  scanDraft: Draft | null;
  setScanDraft: (d: Draft | null) => void;
  save: (d: Draft, status: Status) => Promise<void>;
};

const StoreCtx = createContext<Ctx>(null as unknown as Ctx);
export const useStore = () => useContext(StoreCtx);

// Reads a photo file and returns it as base64 text (so it can travel inside the JSON).
async function fileToBase64(uri: string): Promise<string> {
  const blob = await (await fetch(uri)).blob();
  return new Promise<string>((resolve, reject) => {
    const r = new FileReader();
    r.onloadend = () => resolve(String(r.result).split(',')[1] ?? '');
    r.onerror = () => reject(new Error('could not read the signature photo'));
    r.readAsDataURL(blob);
  });
}

// Sends one registered applicant, with the signature page photo, to the central database.
async function sendToServer(d: Draft, status: Status, baseUrl: string) {
  const sigUri = d.photos[4];                                   // page 5 = name, date & signature
  const signatureImage = sigUri && sigUri !== 'demo' ? await fileToBase64(sigUri) : undefined;

  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 20000);          // give up after 20 seconds
  try {
    const res = await fetch(`${baseUrl.replace(/\/+$/, '')}/forms`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ formId: d.formId, status, confidence: d.confidence, fields: d.fields, signatureImage }),
      signal: ctrl.signal,
    });
    if (!res.ok) throw new Error(`server answered ${res.status}`);
  } finally {
    clearTimeout(timer);
  }
}

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  const [forms, setForms] = useState<FormRecord[]>([]);
  const [settings, setSettingsState] = useState<Settings>(defaults);
  const [scanDraft, setScanDraft] = useState<Draft | null>(null);

  const refresh = useCallback(async () => setForms(await listForms()), []);

  useEffect(() => {
    (async () => {
      let step = 'seed';
      try {
        await seedIfEmpty();
        step = 'settings';
        const s = await AsyncStorage.getItem('settings');
        if (s) setSettingsState({ ...defaults, ...JSON.parse(s) });
        step = 'refresh';
        await refresh();
      } catch (e: any) {
        console.log('STARTUP FAILED at', step, String(e), e?.stack);
      } finally {
        setReady(true);
      }
    })();
  }, [refresh]);

  const setSettings = (p: Partial<Settings>) =>
    setSettingsState((prev) => {
      const next = { ...prev, ...p };
      AsyncStorage.setItem('settings', JSON.stringify(next));
      return next;
    });

  const save = async (d: Draft, status: Status) => {
    await upsertForm(d, status);                 // 1) always keep a copy on the phone
    await refresh();
    if (status === 'registered' && settings.endpoint.trim()) {   // 2) send to the central database
      try {
        await sendToServer(d, status, settings.endpoint.trim());
      } catch (e: any) {
        Alert.alert('Saved on this phone only',
          `Could not reach the server (${e?.message ?? e}).\nCheck the Server URL in Settings and that server.py is running.`);
      }
    }
  };

  return (
    <StoreCtx.Provider value={{ ready, forms, settings, setSettings, scanDraft, setScanDraft, save }}>
      {children}
    </StoreCtx.Provider>
  );
}