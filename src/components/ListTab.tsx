import { useRef, useState } from 'react';
import { Pressable, ScrollView, Text, TextInput, View, type TextInputInstance } from 'react-native';

import { LayoutAnimationConfig } from 'react-native-reanimated';

import { addEntry, clearDone, listEntries, removeEntry, restoreEntry, setEntryDone } from '../domain/list';
import { monthKeyOf } from '../domain/month';
import { listText } from '../domain/share';
import type { Data, ListEntry } from '../domain/types';
import { addUsualItems, usualItems } from '../domain/usual';
import { shareText } from '../services/share';
import { useData } from '../storage/useData';
import { Button } from './Button';
import { EmptyState } from './EmptyState';
import { plural } from './format';
import { HomeHeader, type HomeTab } from './HomeHeader';
import { Icon } from './Icon';
import { ListRow } from './ListRow';
import { Screen } from './Screen';
import { SwipeRow } from './SwipeRow';
import { useColors } from './theme';
import { Toast } from './Toast';
import { useUndo } from './useUndo';

const SAVE_FAILED = 'Não consegui salvar no aparelho. Tente de novo.';

export function ListTab({ data, onTab }: { data: Data; onTab: (tab: HomeTab) => void }) {
  const { update } = useData();
  const { notice, show } = useUndo();
  const colors = useColors();
  const [name, setName] = useState('');
  const [error, setError] = useState<string | null>(null);
  const input = useRef<TextInputInstance>(null);
  const entries = listEntries(data);
  const done = entries.filter((entry) => entry.done);
  const month = monthKeyOf(new Date());
  const usual = usualItems(data, month);
  const text = listText(data);

  const save = async (change: (current: Data) => Data) => {
    try {
      await update(change);
      setError(null);
      return true;
    } catch {
      setError(SAVE_FAILED);
      return false;
    }
  };

  const add = async () => {
    if (!name.trim()) return input.current?.focus();
    if (await save((current) => addEntry(current, name))) setName('');
    input.current?.focus();
  };
  const remove = async ({ id, name: removed }: ListEntry) => {
    const saved = await save((current) => removeEntry(current, id));
    if (saved) show(`${removed} excluído`, () => update((current) => restoreEntry(current, id)));
    return saved;
  };
  const clear = async () => {
    const ids = done.map((entry) => entry.id);
    if (!(await save((current) => clearDone(current)))) return;
    show(plural(ids.length, 'comprado limpo', 'comprados limpos'), () =>
      update((current) => ids.reduce((next, id) => restoreEntry(next, id), current)),
    );
  };
  const share = () => {
    if (text) shareText(text).catch(() => setError('Não consegui compartilhar aqui.'));
  };

  const usualButton = usual.length > 0 && (
    <Button
      label={`Montar com o de costume (${usual.length})`}
      icon="repeat"
      variant="ghost"
      className="self-stretch"
      onPress={() => save((current) => addUsualItems(current, month))}
    />
  );

  return (
    <Screen
      solidFooter
      header={<HomeHeader tab="list" onTab={onTab} onShare={text ? share : undefined} />}
      footer={
        <>
          <Toast notice={notice} />
          {error && <Text className="text-caption text-missing">{error}</Text>}
          <View className="flex-row gap-2.5">
            <TextInput
              ref={input}
              accessibilityLabel="Anotar na lista"
              placeholder="Anotar na lista"
              placeholderTextColor={colors.muted}
              selectionColor={colors.primary}
              value={name}
              onChangeText={setName}
              onSubmitEditing={add}
              returnKeyType="done"
              submitBehavior="submit"
              maxLength={60}
              className="min-h-action min-w-0 flex-1 rounded-control border-[1.5px] border-field bg-surface px-3.5 text-[18px] text-ink"
            />
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Adicionar à lista"
              onPress={add}
              className="min-h-action w-action items-center justify-center rounded-control bg-primary active:opacity-70">
              <Icon name="plus" tone="onPrimary" />
            </Pressable>
          </View>
        </>
      }>
      {entries.length === 0 ? (
        <EmptyState
          icon="edit-3"
          title="Lista vazia"
          message="Anote o que vai comprar. O que entrar na compra do mês é marcado sozinho.">
          {usualButton}
        </EmptyState>
      ) : (
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerClassName="pb-2">
          <Text className="px-4 pb-1 text-caption text-muted">
            {plural(entries.length - done.length, 'item para comprar', 'itens para comprar')}
            {done.length > 0 && ` · ${plural(done.length, 'comprado', 'comprados')}`}
          </Text>
          <LayoutAnimationConfig skipEntering>
            {entries.map((entry) => (
              <SwipeRow key={entry.id} onDelete={() => remove(entry)}>
                <View className="px-4">
                  <ListRow
                    entry={entry}
                    onToggle={() => save((current) => setEntryDone(current, entry.id, !entry.done))}
                    onDelete={() => remove(entry)}
                  />
                </View>
              </SwipeRow>
            ))}
          </LayoutAnimationConfig>
          <View className="gap-2.5 px-4 pt-3">
            {usualButton}
            {done.length > 0 && <Button label="Limpar comprados" icon="trash-2" variant="ghost" onPress={clear} />}
          </View>
        </ScrollView>
      )}
    </Screen>
  );
}
