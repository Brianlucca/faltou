import * as auth from 'firebase/auth';

import { firebaseCloud } from './cloud';

jest.mock('@react-native-async-storage/async-storage', () =>
  jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

const mockAuth: { languageCode?: string } = {};

jest.mock('./client', () => ({ getFirebase: () => ({ auth: mockAuth, db: {} }) }));
jest.mock('firebase/auth', () => ({ sendPasswordResetEmail: jest.fn(async () => undefined) }));
jest.mock('firebase/firestore', () => ({}));

const cloud = firebaseCloud()!;
const send = jest.mocked(auth.sendPasswordResetEmail);

test('envia o link em português', async () => {
  await cloud.resetPassword(' a@b.test ');
  expect(send).toHaveBeenCalledWith(mockAuth, 'a@b.test');
  expect(mockAuth.languageCode).toBe('pt-BR');
});

test('não revela que o e-mail não tem conta', async () => {
  send.mockRejectedValueOnce({ code: 'auth/user-not-found' });
  await expect(cloud.resetPassword('a@b.test')).resolves.toBeUndefined();
});

test.each([
  ['auth/network-request-failed', 'Sem internet'],
  ['auth/invalid-email', 'E-mail inválido'],
  ['auth/internal-error', 'Não consegui enviar o link agora'],
])('erro %s vira mensagem', async (code, message) => {
  send.mockRejectedValueOnce({ code });
  await expect(cloud.resetPassword('a@b.test')).rejects.toThrow(message);
});
