import { checkNavigation, describeLoadError } from './pageRules';

const none = new Set<string>();

test('segue entre hosts gov.br', () => {
  expect(checkNavigation('https://dfe-portal.svrs.rs.gov.br/x', none)).toEqual({ allow: true });
});

test('troca http por https uma única vez', () => {
  const next = 'http://www.sefaz.pe.gov.br/x';
  const upgradeTo = 'https://www.sefaz.pe.gov.br/x';
  expect(checkNavigation(next, none)).toMatchObject({ allow: false, upgradeTo });
  expect(checkNavigation(next, new Set([upgradeTo]))).not.toHaveProperty('upgradeTo');
});

test.each(['https://gov.br.exemplo.com/', 'http://exemplo.com/', 'intent://abrir'])('bloqueia %s com motivo', (next) => {
  expect(checkNavigation(next, none)).toMatchObject({ allow: false, reason: expect.stringContaining('Bloqueei') });
});

test('quadros internos só em https', () => {
  expect(checkNavigation('https://captcha.exemplo.com/', none, false)).toEqual({ allow: true });
  expect(checkNavigation('http://captcha.exemplo.com/', none, false).allow).toBe(false);
});

test('mostra código e descrição do erro de certificado', () => {
  const message = describeLoadError(3, 'SSL error: The certificate authority is not trusted');
  expect(message).toContain('certificado');
  expect(message).toContain('código 3');
});
