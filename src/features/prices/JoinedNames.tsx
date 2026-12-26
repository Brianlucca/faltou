import { Text, View } from 'react-native';

import type { ProductName } from '@/domain/prices';
import type { Candidate } from '@/domain/similar';
import { JOINED_HELP } from '@/features/sameProduct/joinedHelp';
import { displayName } from '@/shared/lib/displayName';
import { HelpButton } from '@/shared/ui/HelpButton';
import { TextLink } from '@/shared/ui/TextLink';

import { PriceMeta, spokenMeta } from './PriceMeta';

type Props = { names: ProductName[]; known: Map<string, Candidate>; onSeparate: (name: ProductName) => void };

export function JoinedNames({ names, known, onSeparate }: Props) {
  if (!names.length) return null;
  return (
    <View>
      <View className="flex-row items-center gap-1">
        <Text accessibilityRole="header" className="text-caption font-bold text-ink">Junto com</Text>
        <HelpButton title="Nomes juntos" topics={JOINED_HELP} />
      </View>
      {names.map((name) => (
        <View key={name.key} className="flex-row items-center gap-2 border-b border-line py-1">
          <Joined name={displayName(name.name)} last={known.get(name.key)} />
          <TextLink label="Separar" accessibilityLabel={`Separar ${displayName(name.name)}`} onPress={() => onSeparate(name)} />
        </View>
      ))}
    </View>
  );
}

function Joined({ name, last }: { name: string; last?: Candidate }) {
  const meta = last && { unitCents: last.unitCents, unit: last.unit, month: last.lastMonth, priceMonth: last.month };
  return (
    <View accessible accessibilityLabel={meta ? `${name}, ${spokenMeta(meta)}` : name} className="flex-1 flex-row items-center gap-2">
      <Text className="flex-1 text-body text-ink">{name}</Text>
      {meta && <PriceMeta {...meta} />}
    </View>
  );
}
