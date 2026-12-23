const fs = require('fs');
const path = require('path');
const { withAndroidManifest, withDangerousMod } = require('expo/config-plugins');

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
