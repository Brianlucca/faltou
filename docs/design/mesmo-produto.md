# "É o mesmo produto?"

O app sugere nomes parecidos e a pessoa também pode juntar à mão; o app nunca junta sozinho. Tudo offline. Sem resposta, os produtos continuam separados.

## Regras

- Só sugerir par com a mesma `priceUnit` e sem tamanhos diferentes ("Arroz 1kg" e "Arroz 5kg" nunca). Só um lado com medida pode.
- "1un" (uma unidade) é contagem, não tamanho; "6un" e "12un" continuam sendo tamanhos. A chave do item não muda.
- Juntos em Preços: o nome sem medida entra na linha da única medida do grupo. Com duas medidas diferentes, cada uma fica numa linha e o sem medida sozinho.
- Nome de uma palavra só vira sugestão se for exatamente a primeira palavra do outro ("Café" x "Café Pilão"). Os bloqueios continuam ("leite" x "leite condensado").
- "É o mesmo" vale em cadeia (A=B e B=C: os três juntos). Não sugerir par de grupos já marcados como diferentes.
- Junto, o produto usa o nome mais recente. Nenhum item gravado muda de nome.
- "São diferentes": não perguntar de novo.
- A resposta vale em Preços, no preço da compra (`PriceTrend`), no "faltou" (inclusive aviso e banner) e em Comparar.

## Onde aparece

A pergunta nunca abre sozinha. Fora destas telas só existe o aviso curto de parecido (ver abaixo), junto do que o app já acusa. Quem está no mercado não é interrompido.

| Tela | Entrada | Abre com |
|---|---|---|
| Preços | 1º item da lista (rola junto): linha `min-h-touch rounded-control bg-surface px-3.5`, `Icon` `help-circle`, "3 nomes parecidos para conferir", `chevron-right`. Some sem pendências | todas |
| Comparar | A mesma linha, logo abaixo dos totais | só pares dos dois meses |
| Faltou | No `MissingCard`, antes dos botões, se há par com item do mês: linha tocável `min-h-touch`, "Parecido com “Saco lixo brasileirinho”. É o mesmo?" em `text-caption font-bold text-primary` | só esse par |

A linha conta pares ("1 nome parecido para conferir"). Com busca ou filtro Subiu/Baixou em Preços, ela some.

## Folha da pergunta (`SameProductSheet`)

Usa `Sheet`. Um par por vez.

- `header`: "É o mesmo produto?" (`text-heading font-extrabold`, `role="header"`), "1 de 3" (`text-caption text-muted`, só com 2+) e `IconButton` "x" "Fechar".
- Conteúdo: dois blocos `rounded-control bg-surface2 p-3`, um abaixo do outro:
  - nome (`text-item font-semibold`) à esquerda;
  - à direita, "R$ 8,90/pct" (ou "sem preço") e o mês da última compra abaixo, com a mesma regra da folha "Juntar" ("preço de setembro" se o preço for anterior).
  - Entre os dois blocos: `Icon` `link` e "é o mesmo que" (`text-caption font-bold text-primary`).
  - Depois: "Se for o mesmo, preço e costume passam a contar juntos." (`text-caption text-muted`) e `TextLink` "Decidir depois" (vai ao próximo; no último, fecha; continua pendente).
- `footer`: `Toast` (acima dos botões) e, lado a lado, dois `Button` `ghost` iguais, `grow min-h-action`: "São diferentes" (`x`) à esquerda, "É o mesmo" (`check`) à direita. Com fonte grande, quebram em duas linhas (`flex-row flex-wrap gap-2.5`).

Exceção à ação azul única: as duas respostas têm o mesmo peso, para o app não empurrar a junção. Nada fica abaixo dos botões; o `Sheet` já dá `insets.bottom + 16` até a barra do Android.

Ao responder, salva na hora e mostra o próximo par. Ignorar toques por ~400 ms após a troca, para o toque duplo não responder o par seguinte. `Toast` (`useUndo`, 5 s): "Juntei os dois" ou "Marcados como diferentes", com "Desfazer" (volta ao par).

Depois do último: título "Tudo conferido", sem blocos, `Toast` e `Button` `ghost` "Fechar". Se aberta pelo Faltou, fecha direto e o `Toast` aparece no rodapé da tela.

Falha ao salvar: fica no mesmo par, "Não consegui salvar no aparelho. Tente de novo." (`text-missing`).

## Aviso de parecido onde o app acusa

Quando um item acusado tem nome parecido já levado no mês (sugestão pendente, em qualquer unidade), aparece "1 com nome parecido para conferir" no cartão do mês, na faixa da compra, no "Não esqueceu nada?", no lembrete ao adicionar e em "Finalizar compra", sempre levando ao Faltou. A contagem do costume não muda e nada é juntado sozinho.

## Nome do mercado

Compra sem nome mostra "Qual mercado?" abaixo do título; toca e abre "Opções da compra" com o campo do nome em foco. Opcional, nunca abre sozinho.

## Nomes do cupom

Nome todo em caixa alta aparece em formato normal ("Lava Louca Liq Espumil 500ml M"), só na exibição, em Preços, histórico, "Juntar", "É o mesmo?", linhas da compra, Faltou, Comparar, conferência do cupom e "Finalizar" (`shared/lib/displayName`). Dado e chave não mudam.

## Desfazer depois

1. Separar: `HistorySheet` de produto juntado, "Junto com:" e uma linha por outro nome do grupo (mesmo sem preço ou de outro tamanho), com o preço e o mês da última compra daquele nome e `TextLink` "Separar". `Toast` "Separados" com "Desfazer".
2. Juntar de novo: pelo botão "Juntar com outro nome" (abaixo). Não há outra tela para nomes separados.
3. Grupo junto sem nenhum preço aparece na lista de Preços como linha "sem preço" (some nos filtros Subiu/Baixou). Toca e abre o histórico, sem gráfico, com "Separar". A folha e o "Desfazer" continuam abertos mesmo quando o grupo se desfaz ou passa para uma linha de outra unidade.

A lista vazia de Preços e o "Tudo conferido" não precisam de outras entradas.

## Juntar à mão ("Juntar com outro nome")

| Tela | Entrada |
|---|---|
| Histórico do produto (Preços) | `Button` `ghost` (`link`) "Juntar com outro nome" no fim da folha |
| Faltou | `TextLink` com o mesmo texto no `MissingCard`, quando não há a pergunta "Parecido com…" |

Abre `SamePickerSheet`: título "Juntar com outro nome", "Toque no que for o mesmo que <nome>.", busca compacta (sem rótulo visível, 48px) e uma linha por produto: nome à esquerda; à direita preço (`R$ 8,90/un`, ou "sem preço") e, abaixo, o mês da última compra, no padrão de Preços (com "/25" se for de outro ano). Se o preço for de uma compra anterior, uma terceira linha "preço de setembro". O rótulo de acessibilidade diz o mês por extenso. Primeiro os que a pessoa marcou como diferentes, com "Você disse que são diferentes"; os que não podem juntar ficam sempre no fim. Um toque junta e fecha; `Toast` "Juntei os dois" com "Desfazer". No Faltou, o que foi levado no mês vem primeiro e tudo pode ser juntado.

Em Preços aparecem todos os outros produtos (inclusive outros tamanhos do mesmo nome): primeiro os que podem juntar; abaixo, desativados, com o motivo. A busca vale para os dois.

| Motivo | Quando |
|---|---|
| "Vendido em outra unidade" | não foi vendido na `priceUnit` da linha |
| "Tamanho diferente" | un/pct/cx/dz, e o tamanho no nome não cabe na linha (LT vale como litro) |
| "Sem tamanho no nome" | não tem medida e o produto aberto tem mais de um tamanho |

Os que não podem juntar ficam recolhidos em "Ver os que não dá para juntar (N)". A partir do histórico, o seletor troca o conteúdo da mesma folha (sem fechar e subir outra), com "Voltar" no lugar do "x".

Juntar aqui desfaz um "São diferentes" anterior.

## Acessibilidade

- Entrada: `role="button"`, `accessibilityHint="Abre a pergunta"`.
- Cada bloco é `accessible`: "Primeiro nome: saco de lixo, 8 reais e 90 por pacote, novembro de 2026" (e "Segundo nome: ...").
- Botões com `accessibilityHint` citando os nomes. Foco do leitor volta ao título a cada par; o título ou "1 de 3" com `accessibilityLiveRegion="polite"`.
- "Separar": rótulo com o nome.
- Nomes quebram em quantas linhas precisar. Alvos ≥ 48px, só tokens, sem animação nova.

## Reuso

`Sheet`, `NoticeRow` (só a pergunta), `Button`, `TextLink`, `IconButton`, `Icon`, `Toast` + `useUndo`. UI nova em `src/features/sameProduct/` (usada por Preços, Comparar e Faltou).

## Para o dev

Regra pura em `src/domain` com teste: sugerir pares, agrupar, responder, apagar resposta. Respostas sincronizam como o resto e uma versão antiga do app não pode apagá-las.

## Histórico com um só preço

Sem gráfico nem "primeiro preço": preço grande (`text-title`) e mês lado a lado num bloco `bg-surface2`; subtítulo "Só um preço anotado".
