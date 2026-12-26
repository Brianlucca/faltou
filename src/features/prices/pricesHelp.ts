import { JOINED_HELP } from '@/features/sameProduct/joinedHelp';
import type { HelpTopic } from '@/shared/ui/HelpButton';

export const PRICES_HELP: HelpTopic[] = [
  {
    icon: 'trending-up',
    title: 'Subiu ou baixou',
    lines: ['Compara o último preço com o do mês anterior em que você anotou o produto.'],
  },
  {
    icon: 'package',
    title: 'Unidade, quilo ou litro',
    lines: ['O preço vale como você anotou: unidade, pacote, quilo ou litro.', 'Grama conta por quilo; mL, por litro.'],
  },
  {
    icon: 'tag',
    title: 'Mais barato',
    lines: ['Compara as compras do mesmo mês.', 'O aviso aparece no item da compra e ao abrir o produto.'],
  },
  ...JOINED_HELP.map((topic, index) => (index ? topic : { ...topic, section: 'Nomes juntos' })),
];
