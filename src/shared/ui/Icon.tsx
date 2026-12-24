import Feather from '@expo/vector-icons/Feather';
import type { ComponentProps } from 'react';

import { useColors, type Tone } from '@/shared/theme/theme';

export type IconName = ComponentProps<typeof Feather>['name'];

export function Icon({ name, tone = 'ink', size = 22 }: { name: IconName; tone?: Tone; size?: number }) {
  return <Feather name={name} size={size} color={useColors()[tone]} />;
}
