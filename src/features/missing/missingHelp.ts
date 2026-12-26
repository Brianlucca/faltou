import type { HelpTopic } from '@/shared/ui/HelpButton';

export const MISSING_HELP: HelpTopic[] = [
  {
    icon: 'repeat',
    title: 'O que é “do costume”',
    lines: ['Entrou em pelo menos 2 dos 3 últimos meses com compra, ou no mais recente.', 'Com um mês só, vale tudo dele.'],
  },
  {
    icon: 'plus',
    title: 'Peguei',
    lines: ['Confira quantidade e preço.', 'O item entra na compra escolhida embaixo.'],
  },
  {
    icon: 'slash',
    title: 'Este mês não',
    lines: ['Arraste o item para a esquerda, ou use o menu “…”.', 'Ele sai só neste mês, e dá para desfazer.'],
  },
  {
    icon: 'list',
    title: 'Pôr na lista',
    lines: [
      'Anota na Lista para comprar depois, sem duplicar.',
      'Fica no Faltou até entrar em uma compra.',
      'Está no menu “…”. Em outros meses, é um botão na linha.',
    ],
  },
  {
    icon: 'link',
    title: 'Juntar com outro nome',
    lines: [
      'Para o mesmo produto anotado com dois nomes. Está no menu “…”.',
      'Escolha o outro e confirme: preços e costume contam juntos.',
      'Nada é duplicado na compra.',
    ],
  },
];
