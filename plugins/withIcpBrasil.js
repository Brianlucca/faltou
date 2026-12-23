const fs = require('fs');
const path = require('path');
const { withAndroidManifest, withDangerousMod } = require('expo/config-plugins');

// SEFAZ portals use ICP-Brasil certificates, which Android does not trust by default.
// The extra root is trusted only for *.gov.br.
// Source: https://acraiz.icpbrasil.gov.br/credenciadas/RAIZ/ICP-Brasilv10.crt
// SHA-256 6E:0B:FF:06:9A:26:99:4C:15:DE:2C:48:88:CC:54:AF:84:88:2E:54:95:B7:FB:F6:6B:E9:CC:FF:EC:74:89:F6
const config = (cleartext) => `<?xml version="1.0" encoding="utf-8"?>
<network-security-config>
  <base-config cleartextTrafficPermitted="${cleartext}" />
  <domain-config cleartextTrafficPermitted="false">
    <domain includeSubdomains="true">gov.br</domain>
    <trust-anchors>
      <certificates src="system" />
      <certificates src="@raw/icp_brasil_v10" />
    </trust-anchors>
  </domain-config>
</network-security-config>
`;

function write(file, content) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, content);
}

const withFiles = (expoConfig) =>
  withDangerousMod(expoConfig, [
    'android',
    (mod) => {
      const src = path.join(mod.modRequest.platformProjectRoot, 'app', 'src');
      const cert = path.join(mod.modRequest.projectRoot, 'certs', 'icp_brasil_v10.pem');
      write(path.join(src, 'main', 'res', 'raw', 'icp_brasil_v10.pem'), fs.readFileSync(cert));
      write(path.join(src, 'main', 'res', 'xml', 'network_security_config.xml'), config(false));
      // Debug builds load the bundle from Metro over plain HTTP.
      write(path.join(src, 'debug', 'res', 'xml', 'network_security_config.xml'), config(true));
      return mod;
    },
  ]);

module.exports = (expoConfig) =>
  withAndroidManifest(withFiles(expoConfig), (mod) => {
    mod.modResults.manifest.application[0].$['android:networkSecurityConfig'] =
      '@xml/network_security_config';
    return mod;
  });
