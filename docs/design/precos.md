# Tela "Preços"

Mockup: `telas.html`, seção "Preços". Só lê as compras que já existem: sem backend, sem dado novo, funciona offline.

## Regras do que aparece

- Produto = `itemKey(nome)` + `priceUnit(unidade)`. Nome exibido: o da compra mais recente. Item sem preço não entra.
- Em un, pct, cx e dz, o tamanho escrito no nome separa os produtos ("Arroz 1kg" e "Arroz 5kg"; "5kg" = "5 KG"). O aviso de preço dentro da compra não muda.
- Nomes que a pessoa disse serem o mesmo contam juntos (`mesmo-produto.md`); a busca acha por qualquer um deles.
- Um preço por mês: o último daquele mês (mesma regra de `priceHistory`).
- Subiu, baixou ou igual: último mês com preço contra o mês com preço anterior (pode não ser o mês vizinho).
- Ordem alfabética em todos os filtros, para achar sem pensar.
- Difere do `PriceTrend` da compra, que compara com a compra anterior, mesmo que seja do mesmo mês.

## Layout

Rota `src/app/precos.tsx`; componentes em `src/features/prices/` (`ProductRow`, `HistorySheet`).

1. `Header` com `title="Preços"`, `subtitle="Do que você já comprou"`, `onBack`.
2. Fixos acima da lista (`px-4 gap-2.5 pb-2`): `Field` "Buscar produto", exemplo "Ex.: arroz" (com `IconButton` "x" em `trailing` quando há texto) e `Segmented` Todos / Subiu / Baixou.
3. `FlatList` (`px-4`, `keyboardShouldPersistTaps="handled"`, `refreshControl={useRefresh()}`).
4. Sem rodapé e sem botão azul: é tela de consulta, a ação é buscar e tocar na linha.

Tudo dentro de `DataGate` e `Screen`.

### Linha do produto

`Pressable`, `min-h-[60px] flex-row items-center gap-3 border-b border-line py-2 active:opacity-70`.

| Parte | Classes |
|---|---|
| Nome | `text-item font-semibold text-ink` |
| Variação: `Icon` 18 + texto | `text-caption font-bold` + tom abaixo |
| Preço (direita) | `text-body font-bold tabular-nums text-ink` |
| "por kg" (direita) | `text-caption text-muted` |
| "em março" (direita, mês do último preço) | `text-caption text-muted` |
| `Icon` `chevron-right` 18 | tom `muted` |

| Estado | Ícone | Tom | Texto |
|---|---|---|---|
| Subiu | `trending-up` | `missing` | Subiu R$ 1,40 desde novembro |
| Baixou | `trending-down` | `ok` | Baixou R$ 0,50 desde outubro |
| Igual | `minus` | `muted` | Mesmo preço de novembro |
| Um só preço | nenhum | `muted`, peso 400 | Só um preço, de dezembro |

Mês de outro ano: `novembro/25`. Sem tracejado aqui (ele é só do "faltou"). Produto igual ou com um só preço aparece só em "Todos".

### Histórico (`Sheet`)

- `header`: nome (`text-heading font-extrabold`) e "Último preço de cada mês, por kg" (`text-caption text-muted`).
- Uma linha por mês, o mais recente em cima, os últimos 6 meses com preço: `dezembro/26`, preço, barra `h-1.5 rounded-full bg-primary` proporcional ao maior preço (como no `PriceTrend`) e, abaixo, "subiu R$ 1,40" / "baixou R$ 0,50" / "igual" no tom da tabela. Só o primeiro mês que o produto teve preço diz "primeiro preço".
- `header`: `IconButton` X à direita. Também fecha no fundo e no voltar do Android.

## Estados

| Quando | O que mostra |
|---|---|
| Nenhum item com preço | `EmptyState` `tag`: "Nenhum preço ainda" / "Anote o valor dos itens na compra. Eles aparecem aqui." Sem busca nem filtro. |
| Só um mês com preços | Lista normal, com linha no topo (`text-caption text-muted py-2`): "Com preços de dois meses eu mostro o que subiu e baixou." |
| Busca sem resultado | `EmptyState` `search`: "Nada com “azeite”" / "Confira o nome ou limpe a busca." + `TextLink` "Limpar busca" |
| Filtro Subiu vazio | `EmptyState` `trending-up`: "Nada subiu" / "Nenhum produto ficou mais caro que da vez anterior." + `TextLink` "Ver todos" |
| Filtro Baixou vazio | `EmptyState` `trending-down`: "Nada baixou" / "Nenhum produto ficou mais barato que da vez anterior." + `TextLink` "Ver todos" |
| Busca e filtro sem resultado | "Nada com “azeite” em Subiu" (ou Baixou) + `TextLink` "Ver em todos" (mantém a busca) |

A busca ignora acento e maiúscula. Busca e filtro continuam ao fechar o histórico.

## Entrada na tela inicial

Com compra no mês atual, `Button` `ghost` "Preços" (`tag`) dentro do cartão do mês, ao lado do número de compras, logo abaixo do total. Sem cartão do mês, fica no fim da rolagem, ao lado de "Comparar meses".

"Preços" aparece quando há ao menos um item com preço, mesmo com um só mês. Sozinho, ocupa a largura toda. Com fonte grande, os botões quebram em duas linhas.

## Acessibilidade

- Linha: `accessibilityRole="button"`, rótulo único: "Arroz branco, R$ 29,30 por pacote em dezembro, subiu R$ 1,40 desde novembro", `accessibilityHint="Ver preço mês a mês"`.
- Por extenso no rótulo: un = unidade, pct = pacote, cx = caixa, dz = dúzia, kg = quilo, L = litro.
- Cor nunca sozinha: sempre com texto ("Subiu", "Baixou").
- Cada mês do histórico é um bloco `accessible`; a barra é decorativa.
- Botão de limpar: `label="Limpar busca"`. Alvos ≥ 48px.
- Só tokens (`ink`, `muted`, `missing`, `ok`, `primary`, `line`), que acompanham as paletas e o tema escuro.
- Sem animação nova; o `Sheet` já respeita "reduzir movimento".
- Fonte grande: nome quebra em quantas linhas precisar; o preço não quebra.

## Para o dev

Falta em `src/domain/prices.ts` (com teste) uma função que liste os produtos, por exemplo `priceProducts(data)` -> `{ key, name, unit, points: PricePoint[] }[]`, com todos os meses e numa só passada por todas as compras (não chamar `priceHistory` por produto). O resto é apresentação.

## Densidade (vale sobre o que está acima)

- Linha da lista: nome à esquerda; à direita "R$ 2,49/un" e o mês. A segunda linha à esquerda só aparece quando há variação. Mínimo de 56px.
- Busca compacta, sem rótulo visível.
- Histórico: mês e variação na mesma linha do preço, barra abaixo.
- O mês à direita é o da última compra, com ou sem preço; se o preço for anterior, "preço de <mês>". A variação continua entre os preços.
