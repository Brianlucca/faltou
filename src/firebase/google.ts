import { Platform, TurboModuleRegistry } from 'react-native';

import { excuseNextLeave } from '../services/appLock';
import { CloudError } from './cloudError';

type GoogleModule = typeof import('@react-native-google-signin/google-signin');

/** `null` no Expo Go, na web ou sem o client ID: importar o pacote ali derrubaria o app. */
function loadGoogle(): GoogleModule | null {
  const webClientId = process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID;
  if (!webClientId || Platform.OS !== 'android' || !TurboModuleRegistry.get('RNGoogleSignin')) return null;
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const google: GoogleModule = require('@react-native-google-signin/google-signin');
  google.GoogleSignin.configure({ webClientId });
  return google;
}

export function hasGoogle(): boolean {
  return loadGoogle() !== null;
}

function failure(google: GoogleModule, error: unknown): CloudError {
  const code = (error as { code?: unknown } | null)?.code;
  if (code === google.statusCodes.PLAY_SERVICES_NOT_AVAILABLE) {
    return new CloudError('Este aparelho precisa do Google Play Services');
  }
  return new CloudError('Não consegui entrar com o Google');
}

/** `null` se a pessoa desistiu. */
export async function googleIdToken(): Promise<string | null> {
  const google = loadGoogle();
  if (!google) throw new CloudError('Entrar com Google não está disponível aqui');
  const { GoogleSignin } = google;
  try {
    await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });
    // Sem sair antes, o Google reaproveita a última conta sem perguntar qual.
    await GoogleSignin.signOut();
    excuseNextLeave();
    const response = await GoogleSignin.signIn();
    if (response.type !== 'success') return null;
    if (!response.data.idToken) throw new Error('Sem idToken');
    return response.data.idToken;
  } catch (error) {
    throw failure(google, error);
  }
}

export async function googleSignOut(): Promise<void> {
  try {
    await loadGoogle()?.GoogleSignin.signOut();
  } catch {
    // Sair do app não depende do Google.
  }
}
