import { JOINED_HELP } from '@/features/sameProduct/joinedHelp';
import type { HelpTopic } from '@/shared/ui/HelpButton';

export const PRICES_HELP: HelpTopic[] = [
  {
    title: 'Subiu ou baixou',
    text: 'Compara o último preço com o do mês anterior em que você anotou o produto.',
  },
  {
    title: 'Por unidade, quilo ou litro',
    text: 'O preço vale para uma unidade, pacote, quilo ou litro, como você anotou. Grama conta por quilo e mL por litro.',
  },
  {
    title: 'Mais barato',
    text: 'Aparece ao abrir o produto, quando outra compra do mesmo mês teve preço menor.',
  },
  ...JOINED_HELP,
];
