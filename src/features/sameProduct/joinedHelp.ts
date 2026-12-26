import type { HelpTopic } from '@/shared/ui/HelpButton';

export const JOINED_HELP: HelpTopic[] = [
  {
    icon: 'link',
    title: 'Para que serve juntar',
    lines: [
      'Diz ao app que dois nomes são o mesmo produto.',
      'O preço dos meses anteriores vira a base.',
      'O que já está na compra não aparece como faltando.',
    ],
  },
  {
    icon: 'shield',
    title: 'Não duplica nada',
    lines: ['Não cria, não apaga e não muda itens da compra.', 'O total continua o mesmo.'],
  },
  {
    icon: 'help-circle',
    title: 'Por que há nomes juntos?',
    lines: ['Alguém respondeu “É o mesmo” ou usou “Juntar com outro nome”.', 'O app não junta nomes diferentes sozinho.'],
  },
  {
    icon: 'check-circle',
    title: 'O que já conta como igual',
    lines: ['O mesmo nome mudando só maiúscula, acento, plural ou a medida escrita (1kg, 2L).'],
  },
  {
    icon: 'corner-up-left',
    title: 'Como desfazer',
    lines: ['Em Preços, toque no produto.', 'Depois toque em “Separar”, ao lado do nome.'],
  },
];
