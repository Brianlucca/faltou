import { readConfig } from './config';
import { authMessage } from './authMessage';

test('traduz o erro do Firebase', () => {
  expect(authMessage({ code: 'auth/invalid-credential' })).toBe('E-mail ou senha incorretos');
  expect(authMessage(new Error('x'))).toBe('Não consegui entrar agora');
});

test('sem variáveis, a nuvem fica desligada', () => {
  expect(readConfig({})).toBeNull();
  expect(readConfig({ apiKey: 'a', authDomain: 'b', projectId: 'c', appId: 'd' })).toMatchObject({ projectId: 'c' });
});
