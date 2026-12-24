const { withAppBuildGradle } = require('expo/config-plugins');

const BUNDLED = 'com.google.mlkit:text-recognition:16.0.1';

const BLOCK = `
dependencies {
    implementation '${BUNDLED}'
}
`;

module.exports = (expoConfig) =>
  withAppBuildGradle(expoConfig, (mod) => {
    if (!mod.modResults.contents.includes(BUNDLED)) mod.modResults.contents += BLOCK;
    return mod;
  });
