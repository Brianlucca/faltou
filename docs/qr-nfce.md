# QR Code do cupom fiscal (NFC-e) na Bahia

## O que foi verificado (23/12/2026)
- O QR do cupom abre `nfe.sefaz.ba.gov.br/servicos/nfce/qrcode.aspx?p=...` (endereço citado em documento da SEFAZ-BA).
- Sem parâmetro, a página responde com aviso de URL inválida, sem desafio. Com um cupom real não foi testado.
- Guia de terceiros (2026) fala em verificação humana na consulta; não há confirmação oficial para a Bahia. Portanto: **pode haver CAPTCHA**.
- Não há API pública para consumidor. Layout é por estado.

## Desenho
Câmera (expo-camera) lê o QR -> valida https + host `sefaz.ba.gov.br` -> abre a página numa WebView dentro do app -> se houver verificação, a própria pessoa resolve (nada é contornado) -> toca "Importar itens" -> o app lê o texto da página -> `parseReceipt` -> tela de revisão -> salva no mês.
Plano B: colar o texto copiado da página. Plano C: digitar.

## Limite
O leitor de itens foi escrito sem um cupom real da Bahia. Precisa de um cupom real para ajustar.

## Código de barras de produto é outra coisa
EAN identifica o produto, não traz preço (o preço é de cada mercado) nem a sua compra.
