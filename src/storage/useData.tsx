import { createContext, use, useCallback, useEffect, useState, type ReactNode } from 'react';

import * as domain from '../domain/data';
import type { Data, MonthKey } from '../domain/types';
import { AuthProvider } from '../services/auth';
import { CloudSync } from '../services/CloudSync';
import { loadState, updateData } from './repository';

type DataStore = {
  /** `null` enquanto carrega ou se a leitura falhou. */
  data: Data | null;
  failed: boolean;
  /** Havia dado salvo ilegível; uma cópia foi guardada e a tela deve avisar. */
  recovered: boolean;
  reload: () => Promise<void>;
  /** Rejeita se não conseguir salvar. */
  update: (change: (data: Data) => Data) => Promise<void>;
  dismissMissing: (month: MonthKey, key: string) => Promise<void>;
  restoreMissing: (month: MonthKey, key: string) => Promise<void>;
};

const DataContext = createContext<DataStore | null>(null);

export function DataProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<Data | null>(null);
  const [failed, setFailed] = useState(false);

  const [recovered, setRecovered] = useState(false);

  const reload = useCallback(
    () =>
      loadState().then(
        (loaded) => {
          setData(loaded.data);
          setRecovered((previous) => previous || loaded.recovered);
          setFailed(false);
        },
        () => setFailed(true),
      ),
    [],
  );

  const update = useCallback(async (change: (current: Data) => Data) => {
    setData(await updateData(change));
  }, []);

  const dismissMissing = useCallback(
    (month: MonthKey, key: string) => update((current) => domain.dismissMissing(current, month, key)),
    [update],
  );
  const restoreMissing = useCallback(
    (month: MonthKey, key: string) => update((current) => domain.restoreMissing(current, month, key)),
    [update],
  );

  useEffect(() => {
    reload();
  }, [reload]);

  const store = { data, failed, recovered, reload, update, dismissMissing, restoreMissing };

  return (
    <DataContext value={store}>
      <AuthProvider>
        <CloudSync />
        {children}
      </AuthProvider>
    </DataContext>
  );
}

export function useData(): DataStore {
  const store = use(DataContext);
  if (!store) throw new Error('useData precisa de DataProvider');
  return store;
}
