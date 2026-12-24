import { Linking } from 'react-native';

import { excuseNextLeave } from './appLock';

export function openOutside(url: string): void {
  excuseNextLeave();
  Linking.openURL(url);
}
