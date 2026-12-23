import { Linking } from 'react-native';

import { excuseNextLeave } from '../services/appLock';

export function openOutside(url: string): void {
  excuseNextLeave();
  Linking.openURL(url);
}
