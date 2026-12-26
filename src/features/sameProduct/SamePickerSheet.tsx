import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import { plainText } from '@/domain/normalize';
import { sortChoices, type Blocked, type Choice } from '@/domain/similar';
import { PriceMeta, spokenMeta } from '@/features/prices/PriceMeta';
import { displayName } from '@/shared/lib/displayName';
import { Button } from '@/shared/ui/Button';
import { Field } from '@/shared/ui/Field';
import { IconButton } from '@/shared/ui/IconButton';
import { Sheet } from '@/shared/ui/Sheet';
import { TextLink } from '@/shared/ui/TextLink';

const REASONS: Record<Blocked, string> = {
  unit: 'Vendido em outra unidade',
  size: 'Tamanho diferente',
  nosize: 'Sem tamanho no nome',
};

type Props = { name: string; choices: Choice[]; onPick: (choice: Choice) => void; onClose: () => void; back?: boolean };

export function useSamePicker({ name, choices, onPick, onClose, back }: Props) {
  const [query, setQuery] = useState('');
  const [showBlocked, setShowBlocked] = useState(false);
  const [pending, setPending] = useState<Choice | null>(null);
  const wanted = plainText(query.trim());
  const shown = sortChoices(choices.filter((choice) => plainText(choice.name).includes(wanted)));
  const blocked = shown.filter((choice) => choice.blocked);
  const open = shown.filter((choice) => !choice.blocked);
  const similar = open.filter((choice) => choice.similar);
  const others = open.filter((choice) => !choice.similar);
  const row = (choice: Choice) => <ChoiceRow key={choice.key} choice={choice} onPress={() => setPending(choice)} />;
  const reset = () => {
    setQuery('');
    setShowBlocked(false);
    setPending(null);
  };

  const header = (
    <View className="gap-2">
      <View className="flex-row items-center gap-3">
        {back && <IconButton name="arrow-left" label="Voltar" onPress={onClose} />}
        <View className="flex-1">
          <Text accessibilityRole="header" className="text-heading font-extrabold text-ink">
            Juntar com outro nome
          </Text>
          {!pending && <Text className="text-caption text-muted">Toque no que for o mesmo que {displayName(name)}.</Text>}
        </View>
        {!back && <IconButton name="x" label="Fechar" onPress={onClose} />}
      </View>
      {!pending && (
        <Field compact label="Buscar produto" value={query} onChangeText={setQuery} autoCorrect={false} returnKeyType="search" />
      )}
    </View>
  );
  const confirm = pending && (
    <View className="gap-3">
      <Text accessibilityLiveRegion="polite" className="text-body text-ink">
        Juntar “{displayName(name)}” com “{displayName(pending.name)}”? O preço dos meses anteriores e o costume passam a
        contar juntos. {pending.together ? 'Os dois continuam na compra, como estão.' : 'Nada é duplicado na compra.'}
      </Text>
      {pending.together && (
        <Text accessibilityRole="alert" className="text-body font-bold text-missing">
          Os dois aparecem na mesma compra. Junte só se forem o mesmo produto escrito de dois jeitos.
        </Text>
      )}
      <Button label={pending.together ? 'Juntar mesmo assim' : 'Juntar'} icon="link" onPress={() => onPick(pending)} />
      <Button label="Cancelar" variant="ghost" onPress={() => setPending(null)} />
    </View>
  );
  const body = confirm || (
    <View>
      {similar.length > 0 && <GroupTitle label="Parecidos" />}
      {similar.map(row)}
      {similar.length > 0 && others.length > 0 && <GroupTitle label="Outros produtos" />}
      {others.map(row)}
      {!shown.length && <Text className="text-caption text-muted">Nada com “{query.trim()}”.</Text>}
      {blocked.length > 0 && (
        <TextLink
          label={showBlocked ? 'Esconder os que não dá para juntar' : `Ver os que não dá para juntar (${blocked.length})`}
          onPress={() => setShowBlocked((value) => !value)}
        />
      )}
      {showBlocked && blocked.map(row)}
    </View>
  );
  return { header, body, reset };
}

export function SamePickerSheet(props: Props) {
  const { header, body } = useSamePicker(props);
  return (
    <Sheet onClose={props.onClose} header={header}>
      {body}
    </Sheet>
  );
}

function GroupTitle({ label }: { label: string }) {
  return (
    <Text accessibilityRole="header" className="pt-2 text-caption font-bold text-muted">
      {label}
    </Text>
  );
}

function ChoiceRow({ choice, onPress }: { choice: Choice; onPress: () => void }) {
  const { name, unit, unitCents, month, lastMonth, blocked, separated } = choice;
  const shownName = displayName(name);
  const label = [
    shownName,
    spokenMeta({ unitCents, unit, month: lastMonth, priceMonth: month }),
    separated && 'Você disse que são diferentes',
    blocked && REASONS[blocked],
  ];

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label.filter(Boolean).join(', ')}
      accessibilityHint={blocked ? undefined : 'Junta os dois'}
      disabled={!!blocked}
      onPress={onPress}
      className={`min-h-[56px] flex-row items-center gap-3 border-b border-line py-1.5 active:opacity-70 ${blocked ? 'opacity-50' : ''}`}>
      <View className="flex-1">
        <Text className={`text-item font-semibold ${blocked ? 'text-muted' : 'text-ink'}`}>{shownName}</Text>
        {separated && <Text className="text-caption font-bold text-primary">Você disse que são diferentes</Text>}
        {blocked && <Text className="text-caption font-bold text-muted">{REASONS[blocked]}</Text>}
      </View>
      <PriceMeta unitCents={unitCents} unit={unit} month={lastMonth} priceMonth={month} muted={!!blocked} />
    </Pressable>
  );
}
