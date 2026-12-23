<p align="center"><img src="docs/design/logo.svg" width="128" alt="Logo do Faltou: etiqueta de preço amarela com uma lista em que o último item está tracejado em vermelho"></p>

# Faltou

**Lista de mercado que soma a compra na hora e avisa o que ficou de fora.**

No mercado é fácil perder a conta do total e, já em casa, descobrir que o café não veio. No Faltou você anota o que põe no carrinho, vê o total crescer e compara com o que costuma comprar nos meses anteriores.

> "Faltou" é um nome provisório.

## Telas

<table>
  <tr>
    <td align="center"><img src="docs/prints/inicio.png" width="240" alt="Tela inicial com o total do mês e as compras por mês"><br><sub>Meses e compras</sub></td>
    <td align="center"><img src="docs/prints/compra.png" width="240" alt="Compra aberta com a lista de itens e o total"><br><sub>Compra em andamento</sub></td>
    <td align="center"><img src="docs/prints/adicionar.png" width="240" alt="Folha para adicionar um item com quantidade e preço"><br><sub>Adicionar item</sub></td>
  </tr>
  <tr>
    <td align="center"><img src="docs/prints/faltou.png" width="240" alt="Itens do costume que ainda não entraram no mês"><br><sub>O que faltou</sub></td>
    <td align="center"><img src="docs/prints/comparar.png" width="240" alt="Comparação entre os totais e itens de dois meses"><br><sub>Comparar meses</sub></td>
    <td align="center"><img src="docs/prints/configuracoes.png" width="240" alt="Configurações de conta e bloqueio por digital"><br><sub>Configurações</sub></td>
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
- **O que faltou:** compara com até três meses anteriores. "Peguei" adiciona o item; "Este mês não" tira o aviso daquele mês.
- **Comparar meses:** diferença de total, itens que só aparecem em um dos dois e preço médio.
- Leitura de código de barras para preencher o nome do produto (o preço você digita).
- Funciona sem internet e sem conta: os dados ficam no aparelho.
- Sincronização opcional entre aparelhos, com conta de e-mail e senha no seu próprio projeto Firebase.
- Bloqueio por digital.

## O que só funciona no app instalado

| Recurso | Expo Go | App instalado (APK) |
| --- | --- | --- |
| Código de barras | Sim | Sim |
| Ler a etiqueta da prateleira (nome e preço, pela câmera) | Não | Sim |
| Cupom fiscal: abrir a página da SEFAZ pelo QR Code | Não garantido | Sim |

O portal da SEFAZ usa certificado ICP-Brasil, que o Android não aceita por padrão. O app instalado inclui essa raiz, válida apenas para domínios `gov.br` (veja [`plugins/withIcpBrasil.js`](plugins/withIcpBrasil.js)).

No cupom, se o portal pedir uma verificação, é você quem resolve: nada é contornado. Os itens lidos passam por uma revisão antes de entrar na compra, e existe a opção de colar o texto do cupom. Detalhes em [`docs/qr-nfce.md`](docs/qr-nfce.md).

## Como rodar no Expo Go

Requisitos: Node.js e o app Expo Go compatível com o SDK 58.

```bash
npm install
npm start
```

Abra o projeto pelo QR Code que aparece no terminal, com o celular na mesma rede.

Outros comandos:

```bash
npm run lint
npm run typecheck
npm test
```

## Variáveis de ambiente

São opcionais: sem elas o app funciona só no aparelho. Para usar conta e sincronização, crie um arquivo `.env` na raiz (ele não vai para o git) com:

```
EXPO_PUBLIC_FIREBASE_API_KEY=
EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN=
EXPO_PUBLIC_FIREBASE_PROJECT_ID=
EXPO_PUBLIC_FIREBASE_APP_ID=
EXPO_PUBLIC_FIREBASE_DATABASE_URL=
EXPO_PUBLIC_API_URL=
```

`DATABASE_URL` e `API_URL` podem ficar vazias. Sem a API própria, o nome do produto lido pelo código de barras é consultado direto no Open Food Facts.

Tudo que começa com `EXPO_PUBLIC_` é embutido no app: não coloque segredos aí.

## Gerar o APK

```bash
npx expo run:android --variant release --device
```

É preciso ter o JDK 17, o Android SDK e a depuração USB ligada no celular. O passo a passo está em [`docs/instalar-android.md`](docs/instalar-android.md). Se for usar o Firebase, crie o `.env` antes de compilar.

A assinatura gerada é a de depuração: serve para uso próprio, não para publicar em loja.

## Tecnologias

- React Native e Expo (SDK 58), com Expo Router
- TypeScript
- NativeWind (Tailwind CSS)
- AsyncStorage para os dados no aparelho
- Firebase (Authentication e Firestore), opcional
- Jest

## Estrutura

```
src/
  app/          telas (Expo Router)
  components/   componentes de interface
  domain/       regras puras e testes (dinheiro, meses, faltou, comparação, leitura)
  storage/      dados no aparelho
  services/     conta, sincronização, código de barras, bloqueio
  firebase/     integração com o Firebase
plugins/        ajuste do Android para o certificado ICP-Brasil
docs/           design, leitura de cupom, instalação e capturas
```

O design (persona, fluxo e protótipo das telas) está em [`docs/design`](docs/design).

## Back-end

A API é um repositório à parte (`faltou-backend`). O app não depende dela para funcionar.

## Limites atuais

- Ainda não foi testado em um aparelho real.
- A leitura de cupom nunca foi testada com uma nota real; o leitor de itens pode precisar de ajustes.
- A leitura de etiqueta ainda não foi testada com etiquetas reais.
- O passo a passo de geração do APK ainda não foi verificado.
