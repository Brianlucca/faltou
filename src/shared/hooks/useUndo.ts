import { useCallback, useEffect, useState } from 'react';

const DURATION = 5000;

export type UndoNotice = { message: string; undo: () => void };

export function useUndo() {
  const [notice, setNotice] = useState<UndoNotice | null>(null);

  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(null), DURATION);
    return () => clearTimeout(timer);
  }, [notice]);

  const show = useCallback((message: string, undo: () => Promise<void>) => {
    setNotice({
      message,
      undo: () => {
        setNotice(null);
        undo().catch(() => setNotice({ message: 'Não consegui desfazer', undo: () => setNotice(null) }));
      },
    });
  }, []);

  return { notice, show };
}
