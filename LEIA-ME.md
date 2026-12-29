# Robô Hotmail Superior

Uma conta por vez, com confirmação do dono. Sem criação em massa. Senha e código nunca são salvos no aplicativo nem em arquivo txt.

## Botões gravados do teste
1. Clicar em Criar conta na página oficial
2. Usuário inventado pelo robô
3. Domínio @hotmail.com (ou @outlook.com)
4. Senha segura — você digita na página oficial
5. Nome, país Brasil e data de nascimento
6. Verificação humana: boneco ao lado de Pressione e segure, depois pressione e segure
7. E-mail de recuperação
8. Código de confirmação — você digita
9. Conta pronta

## Como usar
Abra o aplicativo, confira usuário/domínio/nome/data/recuperação, toque Abrir página oficial e siga a etapa mostrada. O robô tenta preencher usuário/domínio; pare e confirme você em senha, verificação humana e código.

## v1.1 (28/12/2026)
Correção do print dele: a v1.0 só preenchia o e-mail e não clicava.
Agora o motor (assets/robo.js) roda a cada 1,5s na página oficial,
detecta a etapa, preenche e clica em Avançar sozinho: criar conta,
e-mail (gera outro se ocupado), senha definida no app (só memória
temporária, apagada depois), nome/Brasil/data, verificação humana
(tenta segurar; se a Microsoft barrar, ele segura e o robô continua),
recuperação, código digitado no app, conta pronta.
Tela refeita sem corte: formulário rolável some quando o robô entra
na página; barra de status + senha/código sempre visíveis.
Teste simulado: node teste-simulado.js (17 conferências).

## v1.2 (28/12/2026)
Correção do travamento/fechamento ao clicar em Começar (relato dele 18:58).
Causa real: recursão infinita — comecarRobo() chamava alternarTela(false)
antes de marcar webAberta=true, e alternarTela chamava comecarRobo() de
volta sem parar até estourar a pilha (StackOverflow) e fechar o app.
Correções: webAberta/iniciando marcados antes de alternar a tela + trava
anti-recursão/clique duplo; try/catch em começar, ciclo e motor (erro vira
aviso em português, app continua aberto); botão Tentar de novo sempre
visível; trava motorRodando + cache do motor (não relê o arquivo a cada
ciclo, ciclo de 2s); trava de 900ms no JS e retorno erro-js tratado;
onReceivedError avisa página que não carregou; onRenderProcessGone troca a
WebView sem fechar o aplicativo. Motor automático continua avançando
sozinho em todas as etapas. Teste simulado: 24 conferências (17 de
cliques/etapas + trava anti-injeção + 6 de regressão do Começar).

## v1.3 (28/12/2026)
Correção do print dele 19:01: robô avançou até nome/Brasil/data, preencheu
Brasil e ano 1985, mas Dia e Mês ficaram vazios vermelhos ("Insira sua
data de nascimento") — "Os outras data ele nao preencheu".
Causa: Dia/Mês são seletores controlados por script (revertem
selectedIndex sozinho) ou dropdowns personalizados (combobox/listbox, que
o motor nem enxergava por não serem input/select); e o motor clicava em
Avançar só porque nome/país/ano deram certo, sem conferir a data.
Correções no motor: acha Dia/Mês/Ano/País por rótulo (aria-label, label,
nome, texto do seletor) em select nativo, campo de texto ou dropdown
personalizado; select nativo usa setter nativo de value + selectedIndex +
eventos input/change/blur/focusout e confere o valor que ficou; dropdown
personalizado abre (um por rodada) e clica na opção real (15, janeiro),
continuando nas rodadas seguintes sem fechar a lista; só clica em Avançar
depois de conferir dia/mês/ano (e Brasil) preenchidos; se o erro de data
aparecer, corrige sozinho sem loop de cliques (trava do clique liberada,
tentativas limitadas, estado aguardando-data pede escolha manual se o
seletor não aceitar). Novos estados na barra: dados-corrigindo e
aguardando-data. Teste simulado: 33 conferências (24 anteriores + print
19:01, combobox em rodadas, data incompleta sem avançar, mês numérico).
APK v1.3 (versionCode 4), mesmo nome, instala por cima.

## v1.4 (28/12/2026)
Correção do travamento na recuperação: ele clicou no bonequinho/verificação
humana, passou, e o robô travou ao chegar em colocar o e-mail de recuperação.
Causas prováveis corrigidas no motor: não conhecia o botão "Enviar código"
(preenchia e nunca clicava); clicava no primeiro botão que batesse na ordem
da página (podia ser "Adicionar telefone" em vez de Avançar); detecção da
tela frágil a acento/variante ("Ajude-nos a proteger", "Adicione um email",
"email alternativo"); podia preencher o campo errado (e-mail da conta nova).
Correções: detecção sem acento com variantes; campo de recuperação por
pontuação de rótulo/tipo, nunca o e-mail da conta; sem campo, clica em
Adicionar e-mail ou na opção E-mail; clique por prioridade de texto
(Enviar código > Avançar > Continuar...), ignorando telefone/voltar/ajuda,
com trava por etapa e limite de 3 cliques sem loop; erro de recuperação ou
de código recusado avisa na barra e não clica de novo no mesmo valor;
código preenche as 6 caixinhas, confere e clica Verificar/Confirmar;
"Tentar de novo" destrava o robô e tenta na mesma tela, sem recarregar e
perder a etapa. Verificação humana NÃO é automatizada: o robô só avisa e
espera ele clicar no bonequinho e segurar; depois continua sozinho.
Novos estados na barra: recuperacao-aguardando/-corrigindo/-sem-campo/
-sem-botao/-travada/-erro e codigo-aguardando/-corrigindo/-sem-campo/
-sem-botao/-travada/-erro. Teste simulado: 44 conferências (33 anteriores
com verificação humana manual + 11 de recuperação/código v1.4).
APK v1.4 (versionCode 5), mesmo nome, instala por cima.

## v1.5 (28/12/2026)
Pedido dele 19:15: entrar no e-mail de recuperação para o robô pegar o
código sozinho. Botões novos sempre visíveis: "Entrar no e-mail de
recuperação" (abre a página oficial do provedor numa segunda WebView;
ele faz login uma vez, sessão guardada pelo Android via cookies; o app
não pede, não lê e não guarda senha) e "Desconectar recuperação"
(apaga a sessão guardada, com confirmação). Botão "Já entrei: voltar
para o robô" quando a caixa abre. Quando a Microsoft envia o código e
o motor entra em aguardando-codigo, o leitor assets/recup.js procura na
caixa logada o e-mail recente da Microsoft, abre esse e-mail, extrai o
código de 6 dígitos e devolve só para a memória do app: campo do código
mascarado, nunca mostrado em tela/log/txt, apagado depois do uso;
código recusado não é pego de novo (procura um novo). Sessão caída =
aviso para logar de novo. Limitação franca: o Google costuma barrar
login do Gmail dentro de WebView embutida ("navegador ou app pode não
ser seguro"); nesse caso o app avisa sem fingir e o caminho real é usar
recuperação Outlook/Hotmail (login dentro do app) ou digitar o código
no campo manual, que continua existindo. Verificação humana continua
manual dele, uma conta por vez. Teste simulado: 55 conferências (44
anteriores + 11 de recuperação logada/código sozinho). APK v1.5
(versionCode 6), mesmo nome, instala por cima.

## v1.6 (28/12/2026)
Correção do relato dele 19:41: depois de entrar no e-mail de recuperação,
o robô pegava "um codigo nao sei da onde". Causa: o leitor v1.5 varria o
texto inteiro da página da caixa e pegava o primeiro número de 6 dígitos
perto de "código/Microsoft" (código antigo, prévia de outro e-mail ou
número solto da lista), clicava no primeiro item que batesse na ordem da
página sem conferir remetente nem hora, e sondava a caixa mesmo antes de
o código ser pedido. Correções: o app grava a hora em que o robô clicou
em Enviar código (codigoPedidoEm) e o leitor só busca depois disso e em
aguardando-codigo; só aceita remetente oficial da Microsoft (equipe de
contas / account-security-noreply@accountprotection.microsoft.com e
variantes oficiais @microsoft.com) com assunto de código de
segurança/verificação; lê a hora de cada e-mail da lista (HH:MM, data,
hoje/ontem, "há X min", datetime), ignora os de antes do pedido (folga
de 1 minuto pelo arredondamento HH:MM) e escolhe o mais recente pela
hora (empate: primeiro da lista); abre esse e-mail e extrai o código só
do corpo aberto (menor bloco com remetente oficial + assunto + código,
fora da lista/prévia), inclusive quando o Gmail troca a lista pelo
e-mail aberto; código recusado marca o e-mail como usado e só aceita
e-mail da Microsoft mais novo, nunca reusa; barra de status diz "pegou o
código do último e-mail da Microsoft das HH:MM" sem mostrar o código.
Teste simulado: 68 conferências (55 anteriores adaptadas + 13 de
remetente/hora/último/recusado v1.6). APK v1.6 (versionCode 7), mesmo
nome, instala por cima.

## v1.7 (28/12/2026)
Correção do relato dele 19:47: "ele ainda nao esta entrando la e pegando
o codigo". Causa encontrada: a busca do código rodava na segunda WebView
ESCONDIDA (GONE) e buscarCodigoRecup retornava sem sondar se o sinal
recupLogado estivesse falso — mesmo com a sessão viva, o robô nunca
entrava visivelmente na caixa. Correções: ao chegar em aguardando-codigo,
o app mostra a caixa de recuperação na tela e entra nela de verdade
(sessão guardada pelo Android), sem depender do sinal de conectado;
barra azul mostra cada passo (abrindo recuperação, esperando carregar,
atualizando a caixa, procurando o último e-mail da Microsoft depois da
hora do pedido, abrindo o e-mail das HH:MM, voltando para o cadastro e
preenchendo as 6 caixinhas); se cair na tela de login, a barra diz
exatamente entrar no e-mail de recuperação e tocar "Já entrei", e o robô
continua a busca e volta sozinho sem perder o cadastro; atualização da
caixa limitada a 8 vezes por busca (sem loop), depois avisa e pede
Tentar de novo/print; leitor reconhece caixa carregando e estruturas
reais Gmail/Outlook (role row/option/treeitem, data-convid, role main).
Código continua só na memória, mascarado, nunca em tela/log/txt.
Teste simulado: 77 conferências. APK v1.7 (versionCode 8), mesmo nome,
instala por cima.

## v1.8 (28/12/2026)
Correção do relato dele 19:53: o e-mail da Microsoft normalmente fica na
caixa/categoria Atualizações e o remetente é "Equipe de contas da
Microsoft" <account-security-noreply@accountprotection.microsoft.com>;
só faltava clicar entrar nesse e-mail e pegar o código dele. A v1.7 só
procurava na lista aberta (Principal). Correções no leitor (recup.js):
ao buscar o código, clica na aba/categoria Atualizações quando ela
existe (uma vez por busca; se já estiver selecionada não reclica),
atualiza a caixa, procura o último e-mail desse remetente EXATO (nome
exato na lista ou endereço exato no corpo; outro @microsoft.com ou nome
parecido não entra) depois da hora do pedido, clica para ENTRAR nele
(link de dentro da linha quando existe), extrai o código só do corpo
aberto e o app volta para o cadastro preenchendo as 6 caixinhas. Barra
azul: abrindo Atualizações, achou o último e-mail da Equipe de contas
da Microsoft das HH:MM, entrando nele, pegou o código, voltando para o
cadastro — sem mostrar o código. Sem aba Atualizações (Outlook), o
comportamento anterior continua. Código só na memória, mascarado,
nunca em tela/log/txt. Verificação humana continua manual dele.
Teste simulado: 87 conferências (77 anteriores + 10 de Atualizações/
remetente exato/status v1.8). APK v1.8 (versionCode 9), mesmo nome,
instala por cima.

## v1.9 (28/12/2026)
Correção do print/vídeo reais dele 20:02-20:03: quem fez o caminho no
vídeo foi ELE manualmente, não o robô. O robô entrou em Atualizações,
mas a linha "Equipe de contas da Micr." (remetente truncado pelo Gmail)
com assunto exato "Código de segurança da conta Microsoft pessoal" e a
hora nunca virava candidata, porque a v1.8 exigia o nome completo; e
quando ele entrou no e-mail na mão e rolou até "Código de segurança", o
leitor nem lia o corpo aberto (só lia e-mail que ele mesmo tinha
aberto): status ficou procurando depois da hora e atualizando.
Correções gravando os cliques dele: aceita remetente truncado
"Equipe de contas da Micr." somente junto do assunto exato e da hora
depois do pedido (truncado sem assunto exato ou antigo não entra);
clica para entrar pelo link do assunto/remetente da linha, não na
estrela/caixinha; dentro do e-mail, rola até a linha
"Código de segurança:" e extrai os 6 dígitos dessa linha; assim que
extrai, para de procurar/atualizar, volta ao cadastro e preenche as 6
caixinhas; corpo aberto sem a linha ainda = rola dentro do e-mail sem
voltar para a lista nem atualizar a caixa (estado recup-rolando-email,
barra azul "rolando até a linha Código de segurança"); e-mail oficial
já aberto na mão também é lido, com hora do cabeçalho depois do
pedido. Código só na memória, mascarado, nunca em tela/log/txt.
Verificação humana continua manual dele. Teste simulado: 97
conferências (87 anteriores + 10 da estrutura do vídeo, código
fictício). APK v1.9 (versionCode 10), mesmo nome, instala por cima.

## v2.0 (28/12/2026)
Relato dele 20:11: robô ficava na caixa Principal e não clicava nos
3 tracinhos para depois ir a Atualizações. Causa: no Gmail celular
"Atualizações" não aparece na Principal, fica dentro do menu ☰; a
v1.9 só procurava "Atualizações" já visível e buscava o e-mail na
Principal mesmo. Agora caminho real: Principal -> clicar menu dos
3 tracinhos (canto superior esquerdo) -> menu abre -> clicar
Atualizações -> atualizar lista -> último e-mail da Equipe de contas
da Micr. com assunto Código de segurança depois do pedido -> entrar
-> rolar até a linha Código de segurança -> pegar o código escondido
-> voltar ao cadastro e preencher as 6 caixinhas. No Gmail não procura
e-mail na Principal antes do menu; se não achar menu/Atualizações,
avisa na barra azul sem procurar na Principal. Status: abrindo o menu
dos 3 tracinhos, clicando em Atualizações, etc.
Teste simulado: 104/104 (97 anteriores + Principal->menu->Atualizações
->e-mail->código, sem procurar na Principal, sem menu avisando, status
e resets). APK v2.0 (versionCode 11), mesmo nome, instala por cima.
Prévia GIF simulada e rotulada, código mascarado.

## v2.1 (28/12/2026)
Print real dele 20:19: menu de categorias já aberto mostrando Entrada,
Principal 99+, Social 5 novas, Promoções 99+ novas, Atualizações
1 novas e Marcadores, sem 3 tracinhos na tela; barra azul dizia que não
achou menu nem Atualizações. Causa: texto visível + aria-label + title
repetidos da linha "Atualizações 1 novas" passavam do limite de 40
caracteres da v2.0 e a linha visível era descartada. Agora o leitor
reconhece a lista de categorias aberta e clica na linha Atualizações
visível (ícone i, texto e selo novas), mesmo sem 3 tracinhos e mesmo com
tentativas antigas esgotadas; depois atualiza, entra no último e-mail
da Equipe de contas da Micr., pega o código escondido e volta ao
cadastro. Ambiente de teste reproduz o menu aberto do print e prova o
clique na linha. Teste simulado: 110/110. APK v2.1 (versionCode 12),
mesmo nome, instala por cima. GIF do mapa simulado e rotulado, código
mascarado; só o celular prova o Gmail real.

## v2.2 (28/12/2026)
Relato dele 20:25: em Atualizações o último e-mail da Microsoft estava
visível, "ta na cara dele mas nao clica". Causa: o leitor só enxergava
linhas com papel/link reconhecido (a/[role=option]/[role=row]/tr/li);
no Gmail celular a linha pode ser um div comum, sem link clicável no
assunto, com caixinha à esquerda e estrela à direita — a linha visível
nunca virava candidata, e sem link bom o clique podia cair no primeiro
elemento interno. Agora o leitor reconhece a linha inteira visível
(remetente truncado/oficial + assunto exato + hora depois do pedido,
tamanho de uma linha, sem container da lista nem corpo aberto), clica
no centro seguro dela com eventos pointer/mouse down/up + click, longe
da caixinha e da estrela. Se não abrir, recliques limitados: filho de
texto do assunto/remetente, pai/original e coordenada segura da linha
via elementFromPoint (máximo 3, sem loop). Depois entra, rola até
"Código de segurança:", pega o código escondido e volta ao cadastro
preenchendo as 6 caixinhas. Ambiente de teste reproduz a linha sem
link, com caixinha/estrela, e prova o clique na linha inteira.
Teste simulado: 118/118. APK v2.2 (versionCode 13), mesmo nome,
instala por cima. GIF do mapa simulado e rotulado, código mascarado;
só o celular prova o Gmail real.

## v2.3 (28/12/2026)
Pedido dele 20:37: "Faltou ele só salvar os dados da conta no arquivo"
(conta que criou). Ao chegar em conta pronta, o robô salva sozinho o
registro no arquivo contas-salvas.txt na pasta Downloads (MediaStore no
Android 10+, sem permissão; fallback pasta Downloads do aplicativo):
e-mail criado, nome, país Brasil, data de nascimento usada, e-mail de
recuperação, data/hora da criação e status pronta. A senha NÃO vai para
o arquivo em texto puro: fica só em memória durante a criação e, na
conta pronta, é cifrada com AES-GCM (chave no Android Keystore) nas
preferências privadas do aplicativo, associada ao e-mail; no arquivo
aparece mascarada com a explicação. Botões novos no Formulário:
Ver contas salvas (lista, dados, copiar e-mail, ver senha guardada),
Baixar/compartilhar arquivo contas-salvas.txt (atualiza o arquivo e abre
o compartilhamento) e Apagar registro de conta salva (apaga registro do
arquivo e a senha guardada, com confirmação; a conta em si não é
apagada). Mesmo e-mail não duplica registro nem salva duas vezes.
Teste simulado: 126/126 (118 anteriores + arquivo com todos os campos,
senha mascarada/fora do texto, pronto salvando, MediaStore/Downloads,
Keystore AES-GCM, botões, sem duplicar). APK v2.3 (versionCode 14),
mesmo nome, instala por cima. Prévia GIF simulada com dados fictícios;
só o celular prova a escrita real em Downloads.

## v2.4 (28/12/2026)
Print dele 20:52: depois de clicar no captcha, a Microsoft abria só o
logo com "Carregando..." girando infinitamente; ele testou em dois
celulares e trocou de internet, mesmo jeito. Causa provável no app: a
tela só com carregamento caía em aguardando-pagina e o robô repetia a
espera para sempre, sem tempo limite nem rota de saída; redirecionamento
em janela nova/marcador de WebView também podia travar essa passagem.
Agora o motor nomeia carregando-pos-captcha, a barra azul conta os
segundos e a vigia tem limite curto de 12s com no máximo 4 rotas, sem
perder o cadastro: recarregar a tela -> account.live.com -> Outlook
(recuperação/caixa de entrada) -> segurança da conta. Popup abre na
mesma tela e o UA perde o marcador "; wv". Se houver prova de conta
criada (página da conta com o e-mail gerado, proteção/código, login da
conta ou e-mail ocupado depois do captcha), salva na hora em
contas-salvas.txt como "criada - recuperação pendente"; na caixa de
entrada o mesmo registro vira "pronta", sem duplicar e mantendo a v2.3.
Outlook girando ou caixa só da recuperação não fingem conta pronta.
Ambiente ambiente-teste/carregando-pos-captcha.js roda o motor real:
captcha manual -> Carregando infinito -> vigia 12s -> rotas limitadas ->
conta salva -> recuperação -> código -> pronta. Teste simulado 145/145.
APK v2.4 (versionCode 15), mesmo nome, instala por cima. GIF simulado e
rotulado; só os celulares dele provam a Microsoft real sair do giro.

## v2.5 (28/12/2026)
Acessibilidade no captcha: Crystian é PCD, usa só microfone e o celular
é velho. Ao detectar a verificação humana, o aplicativo abre o painel
"Assistente de acessibilidade do captcha", descreve os elementos
interativos visíveis em português e numera cada um com selo grande na
tela: 1 bonequinho de acessibilidade, 2 Pressione e segure, 3 Pausar
robô, 4 Formulário/Página do robô, 5 Tentar de novo, 6 Entrar/Ver
e-mail de recuperação, 7 Desconectar recuperação, 8 Já entrei (quando
visível), 9 campo senha, 10 campo código e 11+ botões/links/campos da
página. A lista é falada com TTS pt-BR e o app aguarda o comando dele:
botão grande "Falar número" com reconhecimento de voz Android pt-BR
(permissão de microfone pedida na hora) ou campo para digitar o número.
Ele fala/digita só o número; o app repete a escolha e pede confirmação
por voz ("confirmar"/"cancelar") ou botões Confirmar/Cancelar. Só depois
do número + confirmação o toque acontece (toque nativo na WebView;
número 2 é segurado por 3,5s). Mapear/localizar não clica em nada e
cancelar não clica. Se o captcha continuar, numera de novo e aguarda o
próximo número; quando passar, o painel some e o robô continua sozinho
na recuperação, código e salvar conta. Ambiente
ambiente-teste/captcha-acessibilidade.js roda o acessibilidade.js real:
mapear sem clique, localizar sem clique, comando simulado número 1
confirmado e número 2 segurado. Testes: ambiente 11/11 e suíte
157/157. APK v2.5 (versionCode 16), mesmo nome, instala por cima. GIF
simulado e rotulado; reconhecimento de voz, TTS e toque no captcha
real só o celular dele prova.

## v2.6 (28/12/2026)
Correção dos selos de acessibilidade 1 e 2: centro do selo igual ao centro
real do elemento (bonequinho cinza à esquerda e botão oval Pressione e
segure), com translate(-50%,-50%), acompanhando rolagem, resize,
orientationchange e visualViewport. Bonequinho reconhecido também pela
geometria da imagem de referência. Ambiente captcha 17/17, suíte 160/160.
APK v2.6 (versionCode 17), mesmo nome, instala por cima. GIF simulado com a
imagem de referência; só o celular prova o captcha real.

## v2.7 (28/12/2026)
Correção dos números fora do lugar quando a lista abria: o painel de
acessibilidade entrava no layout (340dp no LinearLayout) e encolhia a
WebView, a página refluía e os selos deslocavam. Agora o painel é
SOBREPOSTO no topo (FrameLayout, 205dp, compacto e recolhível com
Recolher/Mostrar lista), fora do layout da página: abrir/fechar/recolher
não empurra nem encolhe a WebView e não tampa o captcha. Selos são
recalculados depois de abrir/fechar/recolher, confirmação, rolagem e
resize da WebView; no acessibilidade.js o timer de reposicionamento
renasce a cada remapeamento. Voz continua número + confirmar. Ambiente
captcha 21/21 (lista aberta/recolhida sem deslocar 1/2), suíte 164/164.
APK v2.7 (versionCode 18), mesmo nome, instala por cima. GIF simulado e
rotulado; só o celular dele prova o captcha real.

## v2.8 (28/12/2026)
Pedido dele 21:57: tirar a questao por voz e deixar como estava antes.
Removidos assistente de voz (TTS + reconhecimento), lista numerada,
selos 1/2, painel de acessibilidade do captcha, campo/botoes de numero,
permissao de microfone/servico de voz no manifesto e o asset
acessibilidade.js (fora do APK). Captcha volta manual como na v2.4:
barra azul manda clicar no bonequinho ao lado de Pressione e segure e
depois pressionar e segurar; quando passar, o robo continua sozinho na
recuperacao. Mantidas as correcoes boas: vigia do Carregando infinito
(12s, ate 4 rotas), salvar conta em contas-salvas.txt com botoes de
contas salvas e recuperacao/codigo pela caixa Atualizacoes/menu.
Ambiente ambiente-teste/sem-voz-v28.js confere a ausencia no fonte real
(8/8) e o ambiente pos-captcha continua completo; suite simulada
151/151. APK v2.8 (versionCode 19), mesmo nome, instala por cima. GIF
simulado e rotulado; so o celular dele prova a Microsoft real.
