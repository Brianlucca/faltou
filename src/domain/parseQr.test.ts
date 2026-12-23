import { parseQr } from './parseQr';

const key = '2'.repeat(44);
const path = `nfe.sefaz.ba.gov.br/servicos/nfce/qrcode.aspx?p=${key}|2|1|1|ABC`;

test('força https e lê a chave de acesso', () => {
  const link = parseQr(` http://${path} `);
  expect(link?.url.startsWith('https://nfe.sefaz.ba.gov.br/')).toBe(true);
  expect(link?.accessKey).toBe(key);
});

test.each([
  'https://www.nfce.fazenda.sp.gov.br/qrcode?p=1',
  'http://www4.fazenda.rj.gov.br/consultaNFCe/QRCode?p=1',
  'https://portalsped.fazenda.mg.gov.br/portalnfce/sistema/qrcode.xhtml?p=1',
  'https://www.sefaz.rs.gov.br/NFCE/NFCE-COM.aspx?p=1',
  'https://dfe-portal.svrs.rs.gov.br/Dfe/QrCodeNFce?p=1',
  'http://nfce.sefaz.pe.gov.br/nfce/consulta?p=1',
  'http://www.nfce.se.gov.br/nfce/qrcode?p=1',
  'HTTPS://NFE.SEFAZ.BA.GOV.BR/servicos/nfce/qrcode.aspx?p=1',
])('aceita %s', (text) => {
  expect(parseQr(text)?.url.startsWith('https://')).toBe(true);
});

test.each([
  '7891000100103',
  'https://gov.br.exemplo.com/?p=1',
  'https://falsogov.br/',
  'https://sefaz.sp.gov.br.co/',
  'https://exemplo.com/sefaz.sp.gov.br',
  'https://exemplo.com?u=.gov.br',
  'https://exemplo.com#.gov.br',
  'https://sefaz.sp.gov.br:8443/',
  'https://user:senha@sefaz.sp.gov.br/',
  'ftp://sefaz.sp.gov.br/',
  'intent://sefaz.sp.gov.br/',
  'https://sefaz.ba.gov.br.exemplo.com/?p=1',
  'https://sefaz.ba.gov.br@exemplo.com/',
  'https://exemplo.com\\@sefaz.ba.gov.br/',
  'javascript:alert(1)',
])('recusa %s', (text) => {
  expect(parseQr(text)).toBeNull();
});
