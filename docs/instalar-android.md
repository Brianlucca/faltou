# Instalar o app no Android

Necessário para a leitura de etiqueta, que não existe no Expo Go. É grátis. O cabo USB serve só para **instalar**; depois o app funciona sozinho no celular.

## Uma vez no computador
1. Instalar o JDK 17 (o Java 25 instalado hoje provavelmente não compila): `winget install Microsoft.OpenJDK.17`.
2. Variáveis de ambiente do usuário (abrir um terminal novo depois):
   - `JAVA_HOME` = pasta do JDK 17 (em `C:\Program Files\Microsoft\`)
   - `ANDROID_HOME` = `%LOCALAPPDATA%\Android\Sdk`
   - no `Path`: `%ANDROID_HOME%\platform-tools`

## Uma vez no celular
1. Ajustes > Sobre o telefone: tocar 7 vezes em "Número da versão".
2. Opções do desenvolvedor: ligar "Depuração USB".
3. Ligar o cabo e aceitar "Permitir depuração USB". `adb devices` deve listar o aparelho.

## Gerar e instalar
Na pasta do projeto:

```
npx expo run:android --variant release --device
```

- `--variant release` faz o app abrir sem o computador. Sem isso, ele depende do `npm start` rodando.
- Na primeira vez o Expo pergunta o nome do pacote (por exemplo `com.brian.faltou`) e grava no `app.json`.
- A primeira compilação baixa dependências e demora. A pasta `android/` é gerada e não vai para o git.
- Com Firebase, o arquivo `.env` precisa existir **antes** de compilar.
- A assinatura é a de depuração: serve para uso próprio, não para a Play Store.
- Mudou o código: rodar o comando de novo.

## Primeira leitura de etiqueta
O leitor de texto é baixado pelo Google Play Services: esteja com internet na primeira vez.

## Não verificado
Este passo a passo ainda não foi executado neste computador, e a leitura não foi testada em etiquetas reais.
