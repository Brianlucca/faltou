import { plural } from '@/shared/lib/format';

import { NoticeRow } from './NoticeRow';

type Props = { count: number; onPress: () => void };

export function SameProductBanner({ count, onPress }: Props) {
  if (!count) return null;
  return (
    <NoticeRow
      icon="help-circle"
      label={plural(count, 'nome parecido para conferir', 'nomes parecidos para conferir')}
      hint="Abre a pergunta"
      onPress={onPress}
    />
  );
}
