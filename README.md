<p align="center"><img src="docs/design/logo.svg" width="128" alt="Logo do Faltou: carrinho de mercado amarelo com um item tracejado, o que faltou, caindo nele"></p>

# Faltou

**Lista de mercado que soma a compra na hora e avisa o que ficou de fora.**

No mercado é fácil perder a conta do total e, já em casa, descobrir que o café não veio. No Faltou você anota o que põe no carrinho, vê o total crescer e compara com o que costuma comprar nos meses anteriores.

## Telas

<table>
  <tr>
    <td align="center"><img src="docs/prints/inicio.png" width="240" alt="Tela inicial com o total do mês e as compras por mês"><br><sub>Meses e compras</sub></td>
    <td align="center"><img src="docs/prints/compra.png" width="240" alt="Compra aberta com o que falta na lista, o botão Cupom, os itens e o total"><br><sub>Compra em andamento</sub></td>
    <td align="center"><img src="docs/prints/adicionar.png" width="240" alt="Folha para adicionar um item com quantidade e preço"><br><sub>Adicionar item</sub></td>
  </tr>
  <tr>
    <td align="center"><img src="docs/prints/faltou.png" width="240" alt="Itens do costume que ainda não entraram no mês"><br><sub>O que faltou</sub></td>
    <td align="center"><img src="docs/prints/comparar.png" width="240" alt="Comparação entre os totais e itens de dois meses"><br><sub>Comparar meses</sub></td>
    <td align="center"><img src="docs/prints/configuracoes.png" width="240" alt="Configurações com tema, paletas de cores e conta"><br><sub>Configurações</sub></td>
  </tr>
  <tr>
    <td align="center"><img src="docs/prints/precos.png" width="240" alt="Tela Preços com o que subiu e o que baixou"><br><sub>Preços</sub></td>
  </tr>
</table>

### Tema escuro

Segue o tema do aparelho.

<table>
  <tr>
    <td align="center"><img src="docs/prints/compra-escuro.png" width="240" alt="Compra em andamento no tema escuro"><br><sub>Compra</sub></td>
    <td align="center"><img src="docs/prints/faltou-escuro.png" width="240" alt="O que faltou no tema escuro"><br><sub>O que faltou</sub></td>
  </tr>
</table>

<sub>Capturas da versão web, usada apenas para gerar estas imagens, com dados fictícios. No celular, fontes e controles podem variar.</sub>

## Recursos

- Total sempre visível, da compra e do mês.
- Várias compras por mês, com nome opcional; dá para finalizar, reabrir e lançar um mês passado.
- Itens com quantidade, unidade (un, kg, g, L, mL, pct, cx, dz) e preço opcional.
- Sugestões a partir do que você já comprou e o último preço pago.
- **O que faltou:** compara com o último mês com compra e com o que se repete nos três anteriores. "Peguei" adiciona o item; "Este mês não" tira o aviso daquele mês.
- **Comparar meses:** diferença de total, itens que só aparecem em um dos dois e preço médio.
- **Preços:** o que subiu e o que baixou desde o mês anterior, com o histórico de cada produto.
- **Juntar nomes:** o app pergunta quando dois nomes parecem o mesmo produto; dá para juntar na mão e separar depois.
- Resumo ao finalizar, e a compra vira a lista do mês que vem em um toque.
- Arraste um item para a direita para editar e para a esquerda para apagar.
- Leitura de código de barras para preencher o nome do produto (o preço você digita).
- Funciona sem internet e sem conta: os dados ficam no aparelho.
- Sincronização opcional entre aparelhos, com conta de e-mail e senha no seu próprio projeto Firebase.
- Leitura da etiqueta da prateleira pela câmera, para preencher nome e preço.
- Cupom fiscal: abre a página da SEFAZ pelo QR Code e traz os itens, que você revisa antes de somar.
- Bloqueio por digital ou pela senha do aparelho.

<sub>A leitura de etiqueta e de cupom pode errar: confira os valores antes de confirmar.</sub>

## O que o app envia

Quando há uma API configurada (`EXPO_PUBLIC_API_URL`), o app avisa no máximo uma vez por dia que está em uso, para
contar quantas instalações existem. Vão só dois dados: um identificador aleatório criado no aparelho e a versão do app.
Nada de nome, e-mail, conta, compras ou localização. Sem internet nada é enviado e o app funciona igual; a próxima
abertura tenta de novo.

## Feito com

React Native, Expo, TypeScript, NativeWind e Firebase (opcional).
