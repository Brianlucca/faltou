import type { HelpTopic } from '@/shared/ui/HelpButton';

export const MISSING_HELP: HelpTopic[] = [
  {
    title: 'O que é “do costume”',
    text: 'O que entrou em pelo menos 2 dos seus 3 últimos meses com compra, ou no mais recente deles. Com um mês só, vale tudo dele.',
  },
  {
    title: 'Peguei',
    text: 'Você confere quantidade e preço, e o item entra na compra escolhida embaixo.',
  },
  {
    title: 'Pôr na lista',
    text: 'No menu do item (três pontos); em outros meses, é um botão na linha. Anota o item na Lista para comprar depois, sem criar uma segunda linha para o mesmo produto. Ele só sai do Faltou quando entra em uma compra.',
  },
  {
    title: 'Juntar com outro nome',
    text: 'No menu do item. Para quando o mesmo produto foi anotado com dois nomes. Você escolhe o outro e confirma: preços dos meses anteriores e costume passam a contar juntos. Nada é duplicado na compra.',
  },
  {
    title: 'Este mês não',
    text: 'Arraste o item para a esquerda ou use o menu dele. Ele sai do Faltou só neste mês, e dá para desfazer.',
  },
];
