# Robô Hotmail Superior

Aplicativo Android do Crystian que ajuda a criar uma conta Microsoft/Hotmail dele, preencher etapas, pegar código no e-mail de recuperação e salvar dados da conta criada em arquivo.

## Arquivos

### Robo-Hotmail-Superior.apk
APK pronto v2.8 para instalar e testar no celular.

### Robo-Hotmail-Superior-Fonte.zip
Código-fonte completo do APK para mexer, corrigir e gerar versão nova. Baixe, extraia e abra a pasta `robo-hotmail-superior`.

## Dentro da fonte

- Código Android do aplicativo.
- `robo.js`: motor que preenche cadastro, avança etapas e continua depois da verificação humana.
- `recup.js`: motor que entra no e-mail de recuperação, vai em Atualizações, acha último e-mail Microsoft e pega código sem mostrar.
- Ambiente de teste no PC para simular telas e cliques.
- Salvamento da conta criada em `contas-salvas.txt`, senha mascarada no arquivo e guardada cifrada no aplicativo.

## Como usar

1. Instale o APK.
2. Confira e-mail de recuperação e entre nele uma vez.
3. Volte com **Já entrei**.
4. Digite senha no topo e toque **Começar**.
5. Na verificação humana, clique no bonequinho e depois pressione e segure.
6. Depois disso, robô continua recuperação, código e salvar conta.

## Segurança

Senha e código não vão para arquivo texto puro nem log. Não suba senha, código, chave de assinatura ou segredo para GitHub.
