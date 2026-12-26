import { useEffect, useRef, useState, type ComponentRef } from 'react';
import { AccessibilityInfo, Text, View } from 'react-native';

import type { Suggestion } from '@/domain/similar';
import { useUndo } from '@/shared/hooks/useUndo';
import { Button } from '@/shared/ui/Button';
import { Icon } from '@/shared/ui/Icon';
import { IconButton } from '@/shared/ui/IconButton';
import { Sheet } from '@/shared/ui/Sheet';
import { TextLink } from '@/shared/ui/TextLink';
import { Toast } from '@/shared/ui/Toast';

import { CandidateCard } from './CandidateCard';
import { useAnswer, type Change } from './useAnswer';

const TAP_GUARD_MS = 400;

type Props = { suggestions: Suggestion[]; onClose: () => void; onAnswered?: (change: Change) => void };

export function SameProductSheet({ suggestions, onClose, onAnswered }: Props) {
  const answer = useAnswer();
  const { notice, show } = useUndo();
  const [skipped, setSkipped] = useState<string[]>([]);
  const [answered, setAnswered] = useState(0);
  const [failed, setFailed] = useState(false);
  const lockedUntil = useRef(0);
  const title = useRef<ComponentRef<typeof Text>>(null);
  const queue = suggestions.filter((suggestion) => !skipped.includes(suggestion.id));
  const current = queue[0];
  const position = skipped.length + answered + 1;
  const total = skipped.length + answered + queue.length;

  useEffect(() => {
    if (title.current) AccessibilityInfo.sendAccessibilityEvent(title.current, 'focus');
  }, [current?.id]);

  const unlocked = () => {
    if (Date.now() < lockedUntil.current) return false;
    lockedUntil.current = Date.now() + TAP_GUARD_MS;
    return true;
  };

  const reply = async (same: boolean) => {
    if (!current || !unlocked()) return;
    try {
      const change = await answer(current, same);
      if (onAnswered) return onAnswered(change);
      const { message, undo } = change;
      lockedUntil.current = Date.now() + TAP_GUARD_MS;
      setFailed(false);
      setAnswered((count) => count + 1);
      show(message, async () => {
        await undo();
        setAnswered((count) => count - 1);
      });
    } catch {
      setFailed(true);
    }
  };

  const later = () => {
    if (!current || !unlocked()) return;
    if (queue.length === 1) return onClose();
    setSkipped((ids) => [...ids, current.id]);
  };

  return (
    <Sheet
      onClose={onClose}
      header={
        <View className="flex-row items-center gap-3">
          <View className="flex-1">
            <Text ref={title} accessibilityRole="header" className="text-heading font-extrabold text-ink">
              {current ? 'É o mesmo produto?' : 'Tudo conferido'}
            </Text>
            {current && total > 1 && (
              <Text accessibilityLiveRegion="polite" className="text-caption text-muted">
                {position} de {total}
              </Text>
            )}
          </View>
          <IconButton name="x" label="Fechar" onPress={onClose} />
        </View>
      }
      footer={
        <>
          <Toast notice={notice} />
          {failed && <Text className="text-caption text-missing">Não consegui salvar no aparelho. Tente de novo.</Text>}
          {current && (
            <View className="flex-row flex-wrap gap-2.5">
              <Button label="São diferentes" icon="x" variant="ghost" className="min-h-action grow" onPress={() => reply(false)} />
              <Button label="É o mesmo" icon="check" variant="ghost" className="min-h-action grow" onPress={() => reply(true)} />
            </View>
          )}
        </>
      }>
      {current && (
        <>
          <CandidateCard position="Primeiro" candidate={current.first} />
          <View className="flex-row items-center justify-center gap-2">
            <Icon name="link" tone="primary" size={18} />
            <Text className="text-caption font-bold text-primary">é o mesmo que</Text>
          </View>
          <CandidateCard position="Segundo" candidate={current.second} />
          <Text className="text-caption text-muted">Se for o mesmo, o preço dos meses anteriores e o costume passam a contar juntos. {current.together ? 'Os dois continuam na compra, como estão.' : 'Nada é duplicado na compra.'}</Text>
          {current.together && (
            <Text accessibilityRole="alert" className="text-body font-bold text-missing">
              Os dois aparecem na mesma compra. Diga que é o mesmo só se for um produto escrito de dois jeitos.
            </Text>
          )}
          <TextLink label="Decidir depois" onPress={later} />
        </>
      )}
    </Sheet>
  );
}
