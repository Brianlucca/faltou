import { useRef, useState, type ReactNode } from 'react';
import { ScrollView, Text, View, type TextInputInstance } from 'react-native';

import { formatCents, lineCents } from '@/domain/money';
import { itemKey } from '@/domain/normalize';
import type { LabelPrice } from '@/domain/parseLabel';
import { UNITS, type Data, type ItemDraft } from '@/domain/types';
import { Button } from '@/shared/ui/Button';
import { Chip } from '@/shared/ui/Chip';
import { Field } from '@/shared/ui/Field';
import { priceUnit } from '@/shared/lib/format';
import { IconButton } from '@/shared/ui/IconButton';
import { MoneyField } from '@/shared/ui/MoneyField';
import { JoinedNames } from '@/features/prices/JoinedNames';
import { useItemJoin } from '@/features/sameProduct/useItemJoin';
import { displayName } from '@/shared/lib/displayName';
import { SmallButton } from '@/shared/ui/SmallButton';
import { PriceChoices } from './PriceChoices';
import { PriceTrend } from './PriceTrend';
import { QuantityStepper } from './QuantityStepper';
import { Sheet } from '@/shared/ui/Sheet';
import { SideAction } from '@/shared/ui/SideAction';
import { lastPrice, suggest } from './suggestions';
import { Toast } from '@/shared/ui/Toast';
import { useItemDraft } from './useItemDraft';
import type { UndoNotice } from '@/shared/hooks/useUndo';

type Props = {
  mode: 'add' | 'edit';
  data: Data;
  onSave: (draft: ItemDraft) => Promise<void>;
  onClose: () => void;
  initial: ItemDraft;
  title?: string;
  purchaseId?: string;
  note?: string;
  onNote?: () => void;
  total?: number;
  notice?: UndoNotice | null;
  onCamera?: () => void;
  onDelete?: () => void;
  keepOpen?: boolean;
  top?: ReactNode;
  bottom?: ReactNode;
  choices?: LabelPrice[];
  reading?: { focus: boolean };
};

export function ItemSheet({ mode, data, onSave, onClose, initial, keepOpen, ...props }: Props) {
  const { draft, patch, setUnit, reset } = useItemDraft(initial);
  const [unitsOpen, setUnitsOpen] = useState(false);
  const [error, setError] = useState<'name' | 'quantity' | 'save' | null>(null);
  const nameInput = useRef<TextInputInstance>(null);
  const saving = useRef(false);

  const save = async () => {
    if (saving.current) return;
    if (!draft.name.trim()) return setError('name');
    if (draft.quantityMilli <= 0) return setError('quantity');
    saving.current = true;
    try {
      await onSave({ ...draft, name: draft.name.trim() });
      setError(null);
      if (keepOpen) {
        reset();
        nameInput.current?.focus();
      }
    } catch {
      setError('save');
    } finally {
      saving.current = false;
    }
  };

  const { reading, choices } = props;
  const join = useItemJoin(data, initial, mode === 'edit');
  const sameName = itemKey(draft.name) === itemKey(initial.name);
  const typing = mode === 'add' && !reading;
  const suggestions = typing ? suggest(data, draft.name) : [];
  const previous = typing && draft.unitCents === null ? lastPrice(data, draft.name, draft.unit) : null;
  const focus = mode === 'add' && (reading?.focus ?? true);
  const blocked = !!choices && draft.unitCents === null;

  const choose = ({ cents, minQuantity }: LabelPrice) =>
    patch({ unitCents: cents, quantityMilli: (minQuantity ?? 1) * 1000 });
  const value = draft.unitCents === null ? '' : ` · ${formatCents(lineCents(draft))}`;

  const header = (
    <View className="flex-row items-center justify-between gap-2">
      {props.total === undefined ? (
        <Text className="flex-1 text-heading font-extrabold text-ink">{props.title}</Text>
      ) : (
        <View className="flex-row items-baseline gap-1.5 rounded-l-tag rounded-r-control bg-tag px-3.5 py-1.5">
          <Text className="text-body text-on-tag">Total</Text>
          <Text maxFontSizeMultiplier={1.4} className="text-[20px] font-bold tabular-nums text-on-tag">
            {formatCents(props.total)}
          </Text>
        </View>
      )}
      <IconButton name="x" label="Fechar" onPress={onClose} />
    </View>
  );
  const footer = (
    <>
      {error === 'save' && <Text className="text-caption text-missing">Não consegui salvar no aparelho. Tente de novo.</Text>}
      <Button
        label={blocked ? 'Escolha um preço' : mode === 'edit' ? 'Salvar' : `Adicionar${value}`}
        disabled={blocked}
        icon={mode === 'edit' ? 'check' : 'plus'}
        onPress={save}
      />
    </>
  );

  return (
    <Sheet
      page={join.picking ? 'picker' : undefined}
      onClose={join.picking ? join.back : onClose}
      header={join.picking ? join.picker.header : header}
      footer={join.picking ? undefined : footer}>
      {join.picking ? (
        join.picker.body
      ) : (
        <>
      {props.total !== undefined && props.title && (
        <Text className="text-heading font-extrabold text-ink">{props.title}</Text>
      )}
      <Toast notice={join.notice ?? props.notice ?? null} />
      {props.top}
      {props.note && <Note text={props.note} onPress={props.onNote} />}
      {suggestions.length > 0 && (
        <ScrollView horizontal keyboardShouldPersistTaps="handled" showsHorizontalScrollIndicator={false} contentContainerClassName="gap-2">
          {suggestions.map((item) => (
            <Chip key={item.id} label={displayName(item.name)} onPress={() => reset(item)} />
          ))}
        </ScrollView>
      )}
      <View className="flex-row gap-2.5">
        <Field
            className="flex-1"
            label="Item"
            ref={nameInput}
            value={draft.name}
            onChangeText={(name) => patch({ name })}
            autoFocus={focus && !initial.name}
            returnKeyType="done"
        />
        {props.onCamera && (
          <SideAction icon="camera" label="Câmera" accessibilityLabel="Ler etiqueta ou código de barras com a câmera" onPress={props.onCamera} />
        )}
      </View>
      {error === 'name' && !draft.name.trim() && <Text className="text-caption text-missing">Escreva o nome do item</Text>}
      {choices && <PriceChoices prices={choices} selected={draft.unitCents} onSelect={choose} />}
      <View className="gap-2.5">
        <QuantityStepper
          quantityMilli={draft.quantityMilli}
          unit={draft.unit}
          onChange={(quantityMilli) => patch({ quantityMilli })}
          onPickUnit={() => setUnitsOpen((open) => !open)}
        />
        {unitsOpen && (
          <View className="flex-row flex-wrap gap-2">
            {UNITS.map((unit) => (
              <Chip
                key={unit}
                label={unit}
                selected={unit === draft.unit}
                onPress={() => {
                  setUnit(unit);
                  setUnitsOpen(false);
                }}
              />
            ))}
          </View>
        )}
        <MoneyField
          label={`Preço por ${priceUnit(draft.unit)}`}
          cents={draft.unitCents}
          onChange={(unitCents) => patch({ unitCents })}
          autoFocus={focus && !!initial.name && !choices}
        />
      </View>
      <PriceTrend data={data} name={draft.name} unit={draft.unit} unitCents={draft.unitCents} purchaseId={props.purchaseId} />
      {error === 'quantity' && draft.quantityMilli <= 0 && <Text className="text-caption text-missing">Informe a quantidade</Text>}
      {previous !== null && (
        <View className="flex-row items-center gap-2">
          <Text className="text-caption text-muted">Na última vez: {formatCents(previous)}.</Text>
          <SmallButton label="Usar" accessibilityLabel={`Usar ${formatCents(previous)}`} onPress={() => patch({ unitCents: previous })} />
        </View>
      )}
      {mode === 'edit' && (
        <View className="flex-row items-center justify-between">
          <Text className="text-body text-ink">Este item</Text>
          <Text className="text-title font-bold tabular-nums text-ink">{formatCents(lineCents(draft))}</Text>
        </View>
      )}
      {props.bottom}
      {sameName && <JoinedNames names={join.joined} known={join.known} onSeparate={join.separate} />}
      {sameName && join.canPick && <SmallButton icon="link" label="Juntar com outro nome" onPress={join.pick} />}
      {props.onDelete && <Button label="Excluir item" icon="trash-2" variant="danger" onPress={props.onDelete} />}
        </>
      )}
    </Sheet>
  );
}

function Note({ text, onPress }: { text: string; onPress?: () => void }) {
  if (!onPress) return <Text className="text-caption text-muted">{text}</Text>;
  return <SmallButton icon="alert-circle" label={text} hint="Ver o que falta" className="self-start" onPress={onPress} />;
}
