import * as auth from 'firebase/auth';
import * as firestore from 'firebase/firestore';

import { firebaseCloud } from './cloud';
import { syncData } from './sync';

jest.mock('@react-native-async-storage/async-storage', () =>
  jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

const mockUser = { uid: 'u1', reload: jest.fn(async () => undefined) };

jest.mock('./client', () => ({
  getFirebase: () => ({ auth: { currentUser: mockUser, authStateReady: async () => undefined }, db: {} }),
}));
jest.mock('./sync', () => ({ syncData: jest.fn(async () => false) }));
jest.mock('./listSync', () => ({ syncList: jest.fn(async () => false) }));
jest.mock('./pairsSync', () => ({ syncPairs: jest.fn(async () => false) }));
jest.mock('firebase/auth', () => ({ signOut: jest.fn(async () => undefined) }));
jest.mock('firebase/firestore', () => ({ collection: jest.fn(), doc: jest.fn(), onSnapshot: jest.fn(() => () => undefined) }));

const cloud = firebaseCloud()!;
let now = 0;

beforeEach(() => {
  jest.clearAllMocks();
  jest.spyOn(Date, 'now').mockImplementation(() => now);
  cloud.revalidate();
});

afterEach(() => jest.restoreAllMocks());

function listeners() {
  const stop = cloud.watch('u1', () => undefined);
  const [user] = jest.mocked(firestore.onSnapshot).mock.calls as unknown as [
    unknown,
    unknown,
    (snapshot: object) => void,
    (error: object) => void,
  ][];
  return { stop, next: user![2], fail: user![3] };
}

test('confere a conta uma vez e de novo só depois de dez minutos', async () => {
  await cloud.sync('u1');
  now += 9 * 60_000;
  await cloud.sync('u1');
  expect(mockUser.reload).toHaveBeenCalledTimes(1);
  now += 60_000;
  await cloud.sync('u1');
  expect(mockUser.reload).toHaveBeenCalledTimes(2);
});

test('falha de rede na conferência não vale como conferido', async () => {
  mockUser.reload.mockRejectedValueOnce({ code: 'auth/network-request-failed' });
  await expect(cloud.sync('u1')).rejects.toBeDefined();
  await cloud.sync('u1');
  expect(mockUser.reload).toHaveBeenCalledTimes(2);
});

test('permissão negada confere na hora e sai se a sessão foi revogada', async () => {
  await cloud.sync('u1');
  jest.mocked(syncData).mockRejectedValueOnce({ code: 'permission-denied' });
  mockUser.reload.mockRejectedValueOnce({ code: 'auth/user-token-expired' });
  await expect(cloud.sync('u1')).resolves.toMatchObject({ skipped: 'gone' });
  expect(auth.signOut).toHaveBeenCalled();
});

test('falha comum não força nova conferência', async () => {
  jest.mocked(syncData).mockRejectedValueOnce(new Error('caiu'));
  await expect(cloud.sync('u1')).resolves.toMatchObject({ failed: true });
  await cloud.sync('u1');
  expect(mockUser.reload).toHaveBeenCalledTimes(1);
});

test.each([
  ['documento da conta sumiu', (live: ReturnType<typeof listeners>) =>
    live.next({ metadata: { fromCache: false, hasPendingWrites: false }, data: () => undefined })],
  ['tempo real sem permissão', (live: ReturnType<typeof listeners>) => live.fail({ code: 'permission-denied' })],
])('%s: confere de novo', async (_name, happen) => {
  await cloud.sync('u1');
  const live = listeners();
  happen(live);
  await cloud.sync('u1');
  expect(mockUser.reload).toHaveBeenCalledTimes(2);
  live.stop();
});
