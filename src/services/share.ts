import { Share } from 'react-native';

import { excuseNextLeave } from './appLock';

export async function shareText(message: string): Promise<void> {
  excuseNextLeave();
  await Share.share({ message });
}
