import { Text, View } from 'react-native';

import { monthsBefore } from '@/domain/month';
import type { MonthKey } from '@/domain/types';
import { Chip } from '@/shared/ui/Chip';
import { monthTitle } from '@/shared/lib/format';
import { IconButton } from '@/shared/ui/IconButton';
import { Sheet } from '@/shared/ui/Sheet';

type Props = { current: MonthKey; onPick: (month: MonthKey) => void; onClose: () => void };

export function PastMonthSheet({ current, onPick, onClose }: Props) {
  const header = (
    <View className="flex-row items-center justify-between gap-2">
      <Text accessibilityRole="header" className="flex-1 text-heading font-extrabold text-ink">Qual mês?</Text>
      <IconButton name="x" label="Fechar" onPress={onClose} />
    </View>
  );
  return (
    <Sheet onClose={onClose} header={header}>
      <View className="flex-row flex-wrap gap-2">
        {monthsBefore(current, 12).map((month) => (
          <Chip key={month} label={`${monthTitle(month)} ${month.slice(0, 4)}`} onPress={() => onPick(month)} />
        ))}
      </View>
    </Sheet>
  );
}
