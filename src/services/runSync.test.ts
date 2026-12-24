import type { Cloud } from './cloud';
import { runSync } from './CloudSync';
import { getSyncStatus, resetSyncStatus } from './syncStatus';

jest.mock('../storage/useData', () => ({ useData: jest.fn() }));
jest.mock('./auth', () => ({ useAuth: jest.fn() }));
jest.mock('./cloud', () => ({ getCloud: () => null }));

beforeEach(resetSyncStatus);

test('conferência sem nada a enviar não aparece como cópia', async () => {
  const seen: boolean[] = [];
  const sync = jest.fn(async () => {
    seen.push(getSyncStatus().syncing);
    return { changed: false, failed: false };
  });
  await runSync({ sync } as unknown as Cloud, 'u1', async () => undefined);
  expect(seen).toEqual([false]);
});

test('envio real aparece como cópia e termina desligado', async () => {
  const seen: boolean[] = [];
  const sync = jest.fn(async (_uid: string, onTransfer?: () => void) => {
    onTransfer?.();
    seen.push(getSyncStatus().syncing);
    return { changed: false, failed: false };
  });
  await runSync({ sync } as unknown as Cloud, 'u1', async () => undefined);
  expect(seen).toEqual([true]);
  expect(getSyncStatus().syncing).toBe(false);
});
