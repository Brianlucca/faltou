import { useRef, useState, type ReactNode } from 'react';
import { Pressable, ScrollView, Text, View, type TextInputInstance } from 'react-native';

import { formatCents, lineCents } from '../domain/money';
import type { LabelPrice } from '../domain/parseLabel';
import { UNITS, type Data, type ItemDraft } from '../domain/types';
import { Button } from './Button';
import { Chip } from './Chip';
import { Field } from './Field';
import { priceUnit } from './format';
import { Icon } from './Icon';
import { IconButton } from './IconButton';
import { MoneyField } from './MoneyField';
import { PriceChoices } from './PriceChoices';
import { PriceTrend } from './PriceTrend';
import { QuantityStepper } from './QuantityStepper';
import { Sheet } from './Sheet';
import { lastPrice, suggest } from './suggestions';
import { Toast } from './Toast';
import { useItemDraft } from './useItemDraft';
import type { UndoNotice } from './useUndo';

type Props = {
  mode: 'add' | 'edit';
  data: Data;
  onSave: (draft: ItemDraft) => Promise<void>;
  onClose: () => void;
  initial: ItemDraft;
  title?: string;
  /** Compara o preço só com compras anteriores a esta. */
  purchaseId?: string;
  note?: string;
  total?: number;
  notice?: UndoNotice | null;
  onCamera?: () => void;
  onDelete?: () => void;
  keepOpen?: boolean;
  top?: ReactNode;
  bottom?: ReactNode;
  choices?: LabelPrice[];
  /** Item vindo da câmera: sem sugestões, e o teclado só abre se faltou algo. */
  reading?: { focus: boolean };
};

export function ItemSheet({ mode, data, onSave, onClose, initial, keepOpen, ...props }: Props) {
  const { draft, patch, setUnit, reset } = useItemDraft(initial);
  const [unitsOpen, setUnitsOpen] = useState(mode === 'edit');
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
    <Sheet onClose={onClose} header={header} footer={footer}>
      {props.total !== undefined && props.title && (
        <Text className="text-heading font-extrabold text-ink">{props.title}</Text>
      )}
      <Toast notice={props.notice ?? null} />
      {props.top}
      {props.note && <Text className="text-caption text-muted">{props.note}</Text>}
      {suggestions.length > 0 && (
        <ScrollView horizontal keyboardShouldPersistTaps="handled" showsHorizontalScrollIndicator={false} contentContainerClassName="gap-2">
          {suggestions.map((item) => (
            <Chip key={item.id} label={item.name} onPress={() => reset(item)} />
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
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Ler etiqueta ou código de barras com a câmera"
            onPress={props.onCamera}
            className="min-w-[76px] items-center justify-center gap-0.5 px-2 rounded-control border-[1.5px] border-primary">
            <Icon name="camera" tone="primary" />
            <Text className="text-caption font-bold text-primary">Câmera</Text>
          </Pressable>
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
        <MoneyField
          label={`Preço por ${priceUnit(draft.unit)}`}
          cents={draft.unitCents}
          onChange={(unitCents) => patch({ unitCents })}
          autoFocus={focus && !!initial.name && !choices}
        />
      </View>
      <PriceTrend data={data} name={draft.name} unit={draft.unit} unitCents={draft.unitCents} purchaseId={props.purchaseId} />
      {error === 'quantity' && draft.quantityMilli <= 0 && <Text className="text-caption text-missing">Informe a quantidade</Text>}
      {unitsOpen && (
        <View className="flex-row flex-wrap gap-2">
          {UNITS.map((unit) => (
            <Chip key={unit} label={unit} selected={unit === draft.unit} onPress={() => setUnit(unit)} />
          ))}
        </View>
      )}
      {previous !== null && (
        <View className="flex-row items-center gap-2">
          <Text className="text-caption text-muted">Na última vez: {formatCents(previous)}.</Text>
          <Pressable accessibilityRole="button" onPress={() => patch({ unitCents: previous })} className="min-h-touch justify-center px-2">
            <Text className="text-body font-extrabold text-primary underline">Usar</Text>
          </Pressable>
        </View>
      )}
      {mode === 'edit' && (
        <View className="flex-row items-center justify-between">
          <Text className="text-body text-ink">Este item</Text>
          <Text className="text-title font-bold tabular-nums text-ink">{formatCents(lineCents(draft))}</Text>
        </View>
      )}
      {props.bottom}
      {props.onDelete && <Button label="Excluir item" icon="trash-2" variant="danger" onPress={props.onDelete} />}
    </Sheet>
  );
}
