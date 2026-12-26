import type { HelpTopic } from '@/shared/ui/HelpButton';

export const JOINED_HELP: HelpTopic[] = [
  {
    title: 'Para que serve juntar',
    text: 'Para o app saber que dois nomes são o mesmo produto. O que você pagou nos meses anteriores vira a base de preço, e o que já está na compra não é cobrado como faltando.',
  },
  {
    title: 'Não duplica nada',
    text: 'Juntar não cria, não apaga e não muda item da sua compra. O total continua o mesmo.',
  },
  {
    title: 'Por que há nomes juntos?',
    text: 'Porque alguém respondeu “É o mesmo” ou usou “Juntar com outro nome”. O app não junta nomes diferentes sozinho.',
  },
  {
    title: 'O que ele já entende como igual',
    text: 'O mesmo nome mudando só maiúscula, acento, plural ou a medida escrita (1kg, 2L).',
  },
  {
    title: 'Como desfazer',
    text: 'Em Preços, toque no produto e depois em “Separar”, ao lado do nome.',
  },
];
