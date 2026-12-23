import { Share } from 'react-native';

import { excuseNextLeave } from './appLock';

/** Abre o compartilhamento do aparelho (WhatsApp etc.). */
export async function shareText(message: string): Promise<void> {
  excuseNextLeave();
  await Share.share({ message });
}
