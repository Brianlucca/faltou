import { isNewer, readUpdate, releaseUrl } from './version';

const URL_OK = 'https://github.com/Brianlucca/faltou/releases/download/v1.2.0/faltou.apk';

test('compara número a número', () => {
  expect(isNewer('1.10.0', '1.9.0')).toBe(true);
  expect(isNewer('1.1', '1.1.0')).toBe(false);
  expect(isNewer('1.0.0', '1.1.0')).toBe(false);
  expect(isNewer('2.0.0-beta', '1.0.0')).toBe(false);
});

test.each([
  'http://github.com/Brianlucca/faltou/releases/latest',
  'https://github.com.evil.com/Brianlucca/faltou/releases/latest',
  'https://evil.com/Brianlucca/faltou/releases/latest',
  'https://user@github.com/Brianlucca/faltou/releases/latest',
  'https://github.com:8443/Brianlucca/faltou/releases/latest',
  'https://github.com/outro/faltou/releases/latest',
  'https://github.com/Brianlucca/faltou/releases/../../../outro',
  'isto não é endereço',
  null,
])('recusa %s', (url) => {
  expect(releaseUrl(url)).toBeNull();
});

test('só avisa versão mais nova com endereço confiável', () => {
  expect(readUpdate({ latest: '1.2.0', url: URL_OK }, '1.1.0')).toEqual({ version: '1.2.0', url: URL_OK });
  expect(readUpdate({ latest: '1.1.0', url: URL_OK }, '1.1.0')).toBeNull();
  expect(readUpdate({ latest: null, url: null }, '1.1.0')).toBeNull();
  expect(readUpdate('erro', '1.1.0')).toBeNull();
});
