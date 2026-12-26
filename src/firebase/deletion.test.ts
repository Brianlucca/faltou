import AsyncStorage from '@react-native-async-storage/async-storage';
import * as auth from 'firebase/auth';
import * as firestore from 'firebase/firestore';

import { STORAGE_KEY } from '../storage/repository';
import { expireAccountCheck } from './accountCheck';
import { firebaseCloud } from './cloud';
import { DELETING_KEY } from './deletion';
import { syncList } from './listSync';
import { syncData } from './sync';

jest.mock('@react-native-async-storage/async-storage', () =>
  jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

const mockUser = {
  uid: 'u1',
  email: 'a@b.test',
  reload: jest.fn(async () => undefined),
};

jest.mock('./client', () => ({
  getFirebase: () => ({ auth: { currentUser: mockUser, authStateReady: async () => undefined }, db: {} }),
}));
jest.mock('./sync', () => ({ syncData: jest.fn(async () => false) }));
jest.mock('./listSync', () => ({ syncList: jest.fn(async () => false) }));
jest.mock('./pairsSync', () => ({ syncPairs: jest.fn(async () => false) }));
jest.mock('firebase/auth', () => ({
  EmailAuthProvider: { credential: jest.fn(() => ({})) },
  reauthenticateWithCredential: jest.fn(async () => undefined),
  deleteUser: jest.fn(async () => undefined),
  signOut: jest.fn(async () => undefined),
}));

const mockBatch = { delete: jest.fn(), commit: jest.fn(async () => undefined) };

jest.mock('firebase/firestore', () => ({
  collection: jest.fn(),
  doc: jest.fn(() => 'user'),
  getDocsFromServer: jest.fn(async () => ({ docs: [{ ref: '2026-08' }, { ref: 'lista' }] })),
  waitForPendingWrites: jest.fn(async () => undefined),
  writeBatch: () => mockBatch,
}));

const cloud = firebaseCloud()!;
const reauthenticate = jest.mocked(auth.reauthenticateWithCredential);
const deleteUser = jest.mocked(auth.deleteUser);

beforeEach(async () => {
  jest.clearAllMocks();
  expireAccountCheck();
  await AsyncStorage.clear();
  await AsyncStorage.setItem(STORAGE_KEY, 'compras');
});

test('reautentica, apaga a nuvem, apaga a conta por último e mantém o aparelho', async () => {
  await expect(cloud.deleteAccount('senha-de-teste')).resolves.toBeUndefined();
  expect(mockBatch.delete.mock.calls.flat()).toEqual(['2026-08', 'lista', 'user']);
  const order = [reauthenticate, mockBatch.delete, mockBatch.commit, deleteUser].map(
    (mock) => jest.mocked(mock as jest.Mock).mock.invocationCallOrder[0]!,
  );
  expect(order).toEqual([...order].sort((a, b) => a - b));
  expect(await AsyncStorage.getItem(STORAGE_KEY)).toBe('compras');
  expect(await AsyncStorage.getItem(DELETING_KEY)).toBeNull();
});

test('sem internet ou com senha errada não apaga nada', async () => {
  reauthenticate.mockRejectedValueOnce({ code: 'auth/network-request-failed' });
  await expect(cloud.deleteAccount('senha-de-teste')).rejects.toThrow('Sem internet');
  expect(firestore.getDocsFromServer).not.toHaveBeenCalled();
  expect(deleteUser).not.toHaveBeenCalled();
  expect(await AsyncStorage.getItem(DELETING_KEY)).toBeNull();
});

test('sem senha não apaga conta de senha', async () => {
  await expect(cloud.deleteAccount('')).rejects.toThrow('Digite a senha');
  expect(reauthenticate).not.toHaveBeenCalled();
});

test('falha no meio pausa a sincronização e pode ser repetida', async () => {
  mockBatch.commit.mockRejectedValueOnce(new Error('caiu'));
  await expect(cloud.deleteAccount('senha-de-teste')).rejects.toThrow('Não consegui excluir');
  expect(deleteUser).not.toHaveBeenCalled();
  expect(await cloud.deletionPending()).toBe(true);
  await expect(cloud.sync('u1')).resolves.toMatchObject({ skipped: 'deleting' });
  expect(syncData).not.toHaveBeenCalled();
  expect(syncList).not.toHaveBeenCalled();
  await expect(cloud.deleteAccount('senha-de-teste')).resolves.toBeUndefined();
  expect(await cloud.deletionPending()).toBe(false);
});

test('conta que sumiu não recebe gravação', async () => {
  mockUser.reload.mockRejectedValueOnce({ code: 'auth/user-not-found' });
  await expect(cloud.sync('u1')).resolves.toMatchObject({ skipped: 'gone' });
  expect(auth.signOut).toHaveBeenCalled();
  expect(syncData).not.toHaveBeenCalled();
  expect(syncList).not.toHaveBeenCalled();
});
