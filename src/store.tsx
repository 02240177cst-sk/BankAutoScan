import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { listForms, seedIfEmpty, upsertForm } from './db';
import { Draft, FormRecord, Settings, Status } from './types';

const defaults: Settings = { sample: true, endpoint: '', key: '' };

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
        console.log('STARTUP FAILED at', step, e?.message ?? e);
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
    await upsertForm(d, status);
    await refresh();
  };

  return (
    <StoreCtx.Provider value={{ ready, forms, settings, setSettings, scanDraft, setScanDraft, save }}>
      {children}
    </StoreCtx.Provider>
  );
}
