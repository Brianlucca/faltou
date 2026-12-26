import { useRef, useState } from 'react';
import { ScrollView, Text, TextInput, View, type TextInputInstance } from 'react-native';

import { LayoutAnimationConfig } from 'react-native-reanimated';

import {
  addEntry,
  clearDone,
  listEntries,
  nameTaken,
  removeEntry,
  renameEntry,
  restoreEntry,
  revertList,
  setEntryDone,
} from '@/domain/list';
import { monthKeyOf } from '@/domain/month';
import { listText } from '@/domain/share';
import type { Data, ListEntry } from '@/domain/types';
import { addUsualItems, usualItems } from '@/domain/usual';
import { shareText } from '@/services/share';
import { useData } from '@/storage/useData';
import { Button } from '@/shared/ui/Button';
import { EmptyState } from '@/shared/ui/EmptyState';
import { plural } from '@/shared/lib/format';
import { EditEntrySheet } from './EditEntrySheet';
import { HomeHeader, type HomeTab } from './HomeHeader';
import { ListRow } from './ListRow';
import { Screen } from '@/shared/ui/Screen';
import { SwipeHint } from '@/shared/ui/SwipeHint';
import { SwipeRow } from '@/shared/ui/SwipeRow';
import { useColors } from '@/shared/theme/theme';
import { Toast } from '@/shared/ui/Toast';
import { UpdateNotice } from '@/shared/ui/UpdateNotice';
import { useRefresh } from '@/shared/hooks/useRefresh';
import { useSwipeHint } from '@/shared/hooks/useSwipeHint';
import { useUndo } from '@/shared/hooks/useUndo';

const SAVE_FAILED = 'Não consegui salvar no aparelho. Tente de novo.';

export function ListTab({ data, onTab }: { data: Data; onTab: (tab: HomeTab) => void }) {
  'use no memo';
  const { update } = useData();
  const { notice, show } = useUndo();
  const colors = useColors();
  const refresh = useRefresh();
  const hint = useSwipeHint();
  const [name, setName] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState<ListEntry>();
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
  const rename = async (id: string, next: string) => {
    if (nameTaken(data, id, next)) return 'Esse item já está na lista.';
    let before = data;
    let after = data;
    const saved = await save((current) => {
      before = current;
      after = renameEntry(current, id, next);
      return after;
    });
    if (!saved) return SAVE_FAILED;
    setEditing(undefined);
    if (after !== before) show('Item alterado', () => update((current) => revertList(current, before, after)));
    return null;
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
          <View className="gap-2.5">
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
              className="min-h-action rounded-control border-[1.5px] border-field bg-surface px-3.5 text-[18px] text-ink"
            />
            <Button label="Adicionar à lista" icon="plus" onPress={add} />
          </View>
        </>
      }>
      <UpdateNotice className="mx-4 mb-2" />
      {entries.length === 0 ? (
        <EmptyState
          icon="edit-3"
          refreshControl={refresh}
          title="Lista vazia"
          message="Anote o que vai comprar. O que entrar na compra do mês é marcado sozinho.">
          {usualButton}
        </EmptyState>
      ) : (
        <ScrollView refreshControl={refresh} keyboardShouldPersistTaps="handled" contentContainerClassName="pb-2">
          <Text className="px-4 pb-1 text-caption text-muted">
            {plural(entries.length - done.length, 'item para comprar', 'itens para comprar')}
            {done.length > 0 && ` · ${plural(done.length, 'comprado', 'comprados')}`}
          </Text>
          {hint.visible && (
            <View className="pl-4 pr-1">
              <SwipeHint onDismiss={hint.dismiss} />
            </View>
          )}
          <LayoutAnimationConfig skipEntering>
            {entries.map((entry, index) => (
              <SwipeRow
                key={entry.id}
                onDelete={() => remove(entry)}
                onEdit={() => setEditing(entry)}
                peek={index === 0 && !editing && hint.peek}
                onPeeked={hint.onPeeked}>
                <View className="px-4">
                  <ListRow
                    entry={entry}
                    onToggle={() => save((current) => setEntryDone(current, entry.id, !entry.done))}
                    onEdit={() => setEditing(entry)}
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
      {editing && <EditEntrySheet entry={editing} onSave={rename} onClose={() => setEditing(undefined)} />}
    </Screen>
  );
}
