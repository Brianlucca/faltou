# Fluxo e navegação

Telas desenhadas em `telas.html` (os números abaixo são os das molduras).

## Mapa
```
Início (meses) [1]
 ├─ Faltou do mês passado [6]
 ├─ Compra do mês [3]                 ← tela principal
 │   ├─ Folha "Adicionar item" [4]
 │   ├─ Câmera: etiqueta [12] | código de barras [16] → Confirmar [13/14/17] → Compra
 │   ├─ Folha "Editar item" [5]
 │   ├─ Faltou [6]
 │   └─ Cupom: câmera [8] → página da SEFAZ [9] → Revisar itens [10] → Compra
 │                              └─ plano B: Colar texto [11] → Revisar | Digitar [4]
 ├─ Configurações [22] → Entrar/criar conta [23]
 └─ Nova compra
Bloqueio por digital [26] cobre o app quando ligado
```
Pilha simples, sem abas. "Adicionar" e "Editar" são folhas que sobem sobre a compra. Voltar do Android fecha a folha antes de sair da tela.

## Regras de navegação
- Ao abrir o app: sempre o Início; quem escolhe a compra é a pessoa.
- **Quantas compras quiser por mês.** O Início mostra o total do mês e a lista de compras dele; "Nova compra" é sempre a ação principal [1].
- Cada compra se chama "Compra 1", "Compra 2"... no mês; o nome é opcional e pode mudar. O número não é reaproveitado ao excluir **[S]**.
- Finalizar fica no rodapé da compra; Reabrir, no rodapé da compra fechada; renomear e excluir, no botão "⋯" do cabeçalho [38, 39]. Excluir apaga só aquela compra e pede confirmação.
- Faltou e a comparação entre meses somam todas as compras do mês. "Já no mês" vale para qualquer uma delas.
- Lançamento no controle-adois é por compra. Cupom importado entra na compra aberta (dá para trocar na revisão); mês sem compra cria uma.
- Tudo é salvo a cada mudança. Não há botão "salvar compra"; "Finalizar compra" fecha só aquela compra.

## Finalizar compra
1. "Finalizar compra" na compra [19], desativado sem itens.
2. Resumo [20]: total, itens, sem preço e o que faltou. "Finalizar compra" ou "Continuar comprando".
3. Fechada [21]: só leitura (sem adicionar, editar ou excluir itens); na lista do Início aparece "finalizada". Itens que chegam por cupom pedem para reabrir antes.
4. "Reabrir compra" volta a editar, sem perder nada.

## Configurações e conta
- Entrada: ícone no topo do Início, com rótulo acessível "Configurações".
- Conta é opcional; nada fica preso atrás dela. Entrar, criar, sair e "Esqueci a senha". Sair mantém as compras no aparelho.
- Sem Firebase configurado [25]: "Conta indisponível", sem formulário.
- Erros: senha errada, e-mail já usado, senha fraca, sem internet. Mensagem abaixo do campo; o que foi digitado fica.
- A definir: o que a conta guarda ou sincroniza. A tela não promete backup **[S]**.

## Bloqueio por digital
- Ligar pede a digital na hora; só liga se confirmar.
- Limite conhecido: a miniatura no alternador de apps do Android ainda mostra o conteúdo (bloquear captura de tela não foi feito).
- Com o bloqueio ligado, pede ao abrir e ao voltar depois de 1 min fora **[S]** (não interrompe quem só troca de app no mercado).
- Falhou ou cancelou [27]: tentar de novo ou senha do aparelho.
- Sem digital cadastrada [28]: chave desativada e atalho para os ajustes. Se a digital for removida depois, abre pela senha do aparelho; sem nenhum bloqueio no aparelho, o app abre e desliga a opção com aviso.

## Controle-adois
**Vincular** (Configurações) [29-31]: e-mail e senha da conta do controle-adois, separada da conta do Faltou. Senha não fica salva. Senha errada ou sem internet: mensagem abaixo do campo. Desvincular pede confirmação e não apaga lançamentos.

**Lançar** [32-37]: depois de finalizar, "Lançar no controle-adois" (só se vinculado). Nunca automático.
1. Escolher conta/banco (lembra a última). Descrição "Compra do mês de <mês>", data da finalização e valor do total, editáveis. Itens sem preço não entram no valor.
2. Sucesso: a compra fica "lançada" [37] e o botão desativa.
3. Erro ou sem internet: nada muda, dá para tentar depois.
4. Sem resposta (não dá para saber se entrou): "Não sei se foi lançado"; tentar de novo não pode duplicar (mesmo identificador da compra no envio).
5. Reaberta e finalizada de novo com outro total: avisar "Já lançada com R$ X. Ajuste no controle-adois." Sem segundo lançamento.
6. Vínculo expirado: pedir para vincular de novo, sem perder o preenchido.

Não verificado: se o controle-adois tem como listar contas, receber o lançamento e recusar repetido.

## Adicionar item
1. "+ Adicionar item" abre a folha com o teclado no nome.
2. Sugestões: itens já comprados, os mais frequentes primeiro; filtram ao digitar. Tocar preenche nome, unidade, quantidade e preço da última vez.
3. Preço em teclado numérico, sem vírgula: digitar 1299 vira R$ 12,99.
4. "Preço por un/kg" é o padrão; "Valor total" serve para etiqueta de balança.
5. "Adicionar" salva, limpa os campos, mantém a folha aberta e mostra "Desfazer" por 5 s.
6. Preço pode ficar em branco: o item entra como "sem preço" e o total avisa quantos faltam.

Unidades: un, kg, g, L, mL, pct, cx, dz. Quantidade aceita 3 casas em kg e L.

## Câmera no corredor (etiqueta e código de barras)
Para não digitar. Entra pelo botão **Câmera** ao lado de "Adicionar item" (e ao lado do nome, na folha). O QR do cabeçalho continua sendo só do cupom.

**Etiqueta (modo padrão)**
1. Visor com moldura, botão de foto na base. Uma etiqueta por vez.
2. O app lê nome e preço da foto e abre o item preenchido e editável, com o recorte da etiqueta ao lado para conferir [13].
3. **Nada é somado sem tocar em "Adicionar".**
4. Dois ou mais preços (atacado, clube): a pessoa escolhe [14]. Nenhum vem marcado. Atacado ajusta a quantidade para o mínimo.
5. Leu só uma parte: abre o digitar com o que deu para ler, teclado no campo vazio [15]. Não leu nada: campos em branco.
6. Depois de adicionar, volta à compra com "Desfazer".

**Código de barras**
- Dá o produto, **não o preço**; o preço se digita [17].
- O app lembra o nome que você deu a cada código. Código novo: digita nome e preço uma vez.
- Código ainda não conhecido: o app busca o nome no Open Food Facts (base pública, pela internet; só o número do código é enviado). Sem resultado ou sem internet, digita-se o nome. A cobertura de produtos brasileiros não foi medida.

**Permissão negada** [18]: abrir ajustes ou digitar.

**Limite técnico, decidir antes de implementar**
- A etiqueta é lida no próprio aparelho, de graça (ML Kit, via `expo-text-extractor`), e a foto é apagada depois. **Não roda no Expo Go**: precisa do app instalado (`docs/instalar-android.md`). Sem o módulo, a tela avisa e oferece código de barras ou digitar.
- A precisão em etiquetas reais (reflexo, letra pequena, etiqueta do produto vizinho) não foi testada. Testar com fotos do mercado antes de prometer.
- O código de barras funciona no Expo Go (expo-camera).

## Faltou
- Alternador no topo: mês passado ou mês atual. Aberta pelo aviso da compra, mostra o mês atual; aberta pelo Início, mostra o mês passado. "Peguei" e "Este mês não" só no mês atual. "Este mês não" também sai arrastando o item para a esquerda, com dica própria e desfazer.
- O alvo é o mês escolhido; a janela são os 3 meses com compra anteriores a ele.
- Entra o que está no último mês com compra antes do alvo, mais o que apareceu em pelo menos 2 dos 3, desde que não esteja no mês alvo.
- "Peguei" abre a folha preenchida com o último preço.
- Abaixo do total, o botão "“Peguei” vai para" mostra a compra de destino; tocar abre a folha com as compras do mês e "Nova compra". O padrão é a compra aberta; sem nenhuma, uma nova. Escolher uma finalizada pede confirmação, e ela só reabre quando o item é adicionado; "Desfazer" fecha de novo. "Este mês não" esconde o item só neste mês, com desfazer.
- Mesmo item = mesmo nome ignorando maiúsculas, acentos e espaços. Nomes de cupom vêm abreviados ("ARROZ T1 5KG"): na revisão dá para ligar a um item já conhecido, e o app lembra.

## Cupom (QR NFC-e)
O QR é o que vem impresso no **cupom fiscal**, depois do pagamento. **Código de barras de produto não traz preço** e não serve para isso.

1. Câmera lê o QR do cupom.
2. A página da SEFAZ abre **dentro do app** (WebView).
3. Se aparecer verificação humana, **o próprio usuário resolve**. O app não contorna, não preenche e não automatiza.
4. Com os itens na tela, o usuário toca "Importar itens" e o app lê o texto da página.
5. Revisão: marcar, desmarcar e editar antes de somar. Linhas duvidosas vêm destacadas. Mostra se a soma confere com o total do cupom. O mês vem da data do cupom e pode ser trocado.
6. "Adicionar N itens" grava.

Plano B, sempre visível na tela da página: **Colar texto** (abrir no navegador, selecionar tudo, copiar, colar) ou **Digitar**.

Não verificado: se a página da SEFAZ-BA carrega em WebView e se o texto dela permite extrair os itens. Testar com um cupom real antes de prometer.

## Estados vazios
| Onde | Texto | Ação |
|---|---|---|
| Início sem meses | "Nenhuma compra ainda" | Nova compra |
| Compra sem itens | "Carrinho vazio" | Adicionar item; Ler cupom |
| Faltou sem histórico | "Ainda não sei seu costume. A partir do segundo mês eu aviso." | Voltar à compra |
| Faltou zerado | "Nada faltando" | Voltar à compra |
| Sugestões sem histórico | a área some | |

## Erros
| Situação | Mensagem | Saída |
|---|---|---|
| Etiqueta ilegível | "Não li o preço" (ou o nome) | Fotografar de novo; digitar |
| Câmera negada na etiqueta ou no código | "Sem acesso à câmera" | Abrir ajustes; Digitar item |
| Código de barras desconhecido | "Código novo. Diga o nome uma vez." | Digitar |
| Câmera negada | "Sem acesso à câmera" | Abrir ajustes; Colar texto; Digitar |
| Leu código de barras ou outro QR | "Isso não é o QR de um cupom. Código de barras de produto não traz preço." | Continuar lendo |
| Sem internet no cupom | "Sem internet. Guardei o link do cupom." | Tentar de novo; Digitar |
| Página não abre | "A página da SEFAZ não abriu" | Tentar de novo; Abrir no navegador; Colar texto |
| "Importar" sem itens na tela | "Não achei itens nesta página. Termine a verificação e espere a lista aparecer." | Tentar de novo; Colar texto |
| Texto colado não reconhecido | "Não reconheci itens nesse texto" | Colar outro; Digitar |
| Soma difere do cupom | "Diferença de R$ X para o total do cupom" | Editar linhas; adicionar mesmo assim |
| Cupom já importado | "Esse cupom já está na Compra <n>" | Ver compra |
| Nome em branco | "Escreva o nome do item" abaixo do campo | |
| Falha ao salvar | "Não consegui salvar no aparelho" | Tentar de novo (o item fica na tela) |

Exclusão: item sai com "Desfazer"; excluir uma compra inteira pede confirmação.
