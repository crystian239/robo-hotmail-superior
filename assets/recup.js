// Leitor do e-mail de recuperação — Robô Hotmail Superior v2.2
// Roda dentro da caixa de entrada logada por ELE na página oficial do
// provedor (Gmail/Outlook), numa segunda WebView do aplicativo.
//
// Correção v1.6 (relato dele 19:41: "ele ta pegando um codigo nao sei da
// onde"): a v1.5 varria o texto INTEIRO da página e pegava o primeiro
// número de 6 dígitos perto de "código/Microsoft" — podia ser código
// antigo, prévia de outro e-mail ou número solto da lista; e sondava a
// caixa mesmo antes de o código ser pedido. Agora:
//  1. Só busca depois que o robô pediu o código (__BUSCAR__ + __PEDIDO_EM__).
//  2. Só aceita e-mail de remetente oficial da Microsoft (equipe de contas
//     / account-security-noreply@accountprotection.microsoft.com e
//     variantes oficiais) com assunto de código de segurança/verificação.
//  3. Lê a HORA de cada e-mail da lista, ignora os de antes do pedido e
//     escolhe o MAIS RECENTE (último pela hora; empate = primeiro da lista).
//  4. Abre ESSE e-mail e extrai o código só do corpo dele aberto, nunca
//     da prévia da lista nem de número solto da página.
//  5. Código recusado: esse e-mail fica marcado como usado e o robô só
//     aceita um e-mail da Microsoft mais novo; nunca reusa o recusado.
// O código devolvido vai SÓ para a memória do aplicativo preencher as 6
// caixinhas: nunca mostrado na tela, nunca salvo em arquivo/log. Senha do
// provedor: ele digita na página oficial; o app não pede nem guarda senha.
// v1.7: a caixa fica VISIVEL na tela na etapa do codigo (a v1.6 sondava
// escondida e nem sondava sem o sinal de conectado). Estados novos para a
// barra azul mostrar cada passo: carregando, atualizando (limitado, sem
// loop) e sem-e-mail-novo depois de atualizar algumas vezes.
// v1.8 (relato dele 19:53): o e-mail da Microsoft normalmente cai na
// caixa/categoria ATUALIZAÇÕES e o remetente e "Equipe de contas da
// Microsoft" <account-security-noreply@accountprotection.microsoft.com>.
// A v1.7 so procurava na lista aberta (Principal) e nao achava. Agora o
// robo clica na aba Atualizacoes quando ela existe, procura o ultimo
// e-mail desse remetente EXATO depois do pedido, clica para ENTRAR nele,
// extrai o codigo do corpo e volta para o cadastro (quem volta e o app).
// v1.9 (print/vídeo reais dele 20:02-20:03): quem fez o caminho no vídeo
// foi ELE manualmente, não o robô. Na lista de Atualizações o remetente
// aparece TRUNCADO ("Equipe de contas da Micr.") com assunto exato
// "Código de segurança da conta Microsoft pessoal" e a hora; a v1.8
// exigia o nome completo, a linha nunca virava candidata, e quando ele
// entrava no e-mail na mão o leitor nem lia o corpo aberto (só lia
// e-mail que ele mesmo tinha aberto): ficava procurando/atualizando.
// Agora o robô grava os cliques dele: Atualizações -> linha truncada +
// assunto exato + hora -> entrar no e-mail -> rolar até a linha
// "Código de segurança:" -> pegar o código dessa linha -> parar de
// procurar/atualizar -> voltar ao cadastro e preencher as 6 caixinhas.
// v2.0 (relato dele 20:11): o robô ficava na caixa Principal e não
// clicava nos 3 tracinhos para depois ir a Atualizações. No Gmail
// celular, "Atualizações" não fica visível na Principal: fica dentro do
// menu ☰ (canto superior esquerdo). A v1.9 só procurava "Atualizações"
// já visível, não achava, e procurava o e-mail na Principal mesmo.
// Agora o caminho real dele: Principal -> clicar menu 3 tracinhos ->
// menu abre -> clicar Atualizações -> atualizar -> último e-mail da
// Equipe de contas da Micr. -> entrar -> rolar -> código -> voltar.
// No Gmail, NÃO procura e-mail na Principal antes de abrir o menu e
// clicar em Atualizações.
// v2.1 (print real dele 20:19): o menu JA estava aberto, mostrando
// Entrada -> Principal 99+ / Social 5 novas / Promocoes 99+ novas /
// Atualizacoes 1 novas / Marcadores, mas a barra azul disse que nao
// achou menu nem Atualizacoes. Causa: a linha visivel era descartada
// porque texto visivel + aria-label + title repetidos ("Atualizacoes
// 1 novas" varias vezes) passavam do limite curto da v2.0. Agora o
// leitor reconhece a lista de categorias aberta e clica na linha
// Atualizacoes visivel (icone i, texto e selo "novas"), mesmo sem os
// 3 tracinhos na tela e mesmo com rotulos repetidos.
// v2.2 (relato dele 20:25): em Atualizacoes o ultimo e-mail da
// Microsoft estava visivel ("na cara dele"), mas o robo nao clicava.
// Causa: a busca so enxergava linhas com papel/link reconhecido
// (a/[role=option]/[role=row]/tr/li...); no Gmail celular a linha pode
// ser um div comum, sem link clicavel no assunto, com caixinha a
// esquerda e estrela a direita. E, quando achava a linha sem link bom,
// o clique caia no primeiro elemento interno. Agora o leitor tambem
// reconhece a LINHA INTEIRA visivel (remetente truncado/oficial +
// assunto exato + hora, tamanho de linha), clica no centro seguro dela
// com eventos de toque/clique reais, longe da caixinha e da estrela;
// se nao abrir, tenta filho de texto (assunto/remetente), elemento
// original/pai e coordenada da linha, no maximo 3 recliques.
// Retornos: recup-login | recup-bloqueado-google | recup-procurando |
//   recup-menu | recup-menu-aberto | recup-menu-nao-achou |
//   recup-atualizacoes | recup-carregando | recup-atualizando |
//   recup-sem-email-novo |
//   recup-abrindo-email:HH:MM | recup-rolando-email:HH:MM |
//   recup-esperando-novo:HH:MM |
//   codigo:NNNNNN|HH:MM (só memória do app; HH:MM = hora do e-mail)
(function () {
  var evitar = __EVITAR__;
  var pedidoEm = __PEDIDO_EM__;
  var buscar = __BUSCAR__;
  function norm(s) { return (s || '').toString().toLowerCase(); }
  function semAcento(s) {
    return norm(s).normalize ? norm(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '') : norm(s);
  }
  var texto = document.body ? (document.body.innerText || '') : '';
  var limpo = semAcento(texto);
  var href = norm(location.href);
  try {
    // Google costuma barrar login dentro de WebView embutida
    // ("navegador ou app pode não ser seguro"). Sem fingir: avisa.
    if (limpo.indexOf('pode nao ser seguro') >= 0 ||
        limpo.indexOf('may not be secure') >= 0 ||
        limpo.indexOf('nao foi possivel fazer login') >= 0 ||
        limpo.indexOf("couldn't sign you in") >= 0 ||
        limpo.indexOf('could not sign you in') >= 0) {
      return 'recup-bloqueado-google';
    }
    var naCaixa = href.indexOf('mail.google.com') >= 0 ||
      href.indexOf('outlook.live.com/mail') >= 0 ||
      href.indexOf('outlook.office.com/mail') >= 0 ||
      limpo.indexOf('caixa de entrada') >= 0 || limpo.indexOf('inbox') >= 0;
    var telaLogin = href.indexOf('accounts.google.com') >= 0 ||
      href.indexOf('login.live.com') >= 0 ||
      href.indexOf('login.microsoftonline.com') >= 0 ||
      (!naCaixa && (limpo.indexOf('fazer login') >= 0 ||
                    limpo.indexOf('sign in') >= 0 ||
                    limpo.indexOf('insira sua senha') >= 0 ||
                    limpo.indexOf('enter your password') >= 0));
    if (telaLogin && !naCaixa) return 'recup-login';
    // Caixa ainda carregando (Gmail/Outlook demoram): espera, sem concluir
    // que nao ha e-mail nem que a sessao caiu.
    if (buscar && pedidoEm && (!document.body || document.readyState === 'loading' ||
        ((limpo.indexOf('carregando') >= 0 || limpo.indexOf('loading') >= 0) &&
         limpo.indexOf('caixa de entrada') < 0 && limpo.indexOf('inbox') < 0))) {
      return 'recup-carregando';
    }
    // Ainda não pediu código nesta conta: só confirma a sessão, NÃO pega
    // código nenhum da caixa (era um dos caminhos do "código de não sei onde").
    if (!buscar || !pedidoEm) return naCaixa ? 'recup-procurando' : 'recup-login';

    function vis(e) {
      if (!e) return false;
      var r = e.getBoundingClientRect ? e.getBoundingClientRect() : { width: 1, height: 1 };
      var s = getComputedStyle(e);
      return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && s.display !== 'none';
    }
    // Texto completo de um item/e-mail aberto: visível + rótulos que os
    // provedores escondem em aria-label/title/datetime (remetente e hora
    // completos costumam estar aí, ex.: Outlook/Gmail).
    function textoDe(e) {
      if (!e) return '';
      var partes = [e.innerText || e.textContent || '',
        e.getAttribute && e.getAttribute('aria-label'),
        e.getAttribute && e.getAttribute('title')];
      if (e.querySelectorAll) {
        try {
          var filhos = e.querySelectorAll('[aria-label],[title],[datetime],time');
          for (var i = 0; i < filhos.length && i < 40; i++) {
            partes.push(filhos[i].getAttribute('aria-label'));
            partes.push(filhos[i].getAttribute('title'));
            partes.push(filhos[i].getAttribute('datetime'));
            partes.push(filhos[i].innerText || filhos[i].textContent || '');
          }
        } catch (err) {}
      }
      return semAcento(partes.join(' \n '));
    }
    // Remetente EXATO informado por ele (v1.8): nome "Equipe de contas da
    // Microsoft" OU endereco account-security-noreply@accountprotection.
    // microsoft.com. Na lista costuma aparecer so o nome; no e-mail aberto
    // aparece nome + endereco. Outro @microsoft.com, nome parecido ou
    // "microsoft" solto no assunto/previa NAO basta.
    function remetenteOficial(t) {
      return t.indexOf('account-security-noreply@accountprotection.microsoft.com') >= 0 ||
        t.indexOf('equipe de contas da microsoft') >= 0;
    }
    // v1.9 (print real 20:02): na lista de Atualizações o Gmail TRUNCA o
    // remetente para "Equipe de contas da Micr." — a v1.8 exigia o nome
    // completo e a linha nunca virava candidata. O truncado só entra
    // junto do assunto EXATO do vídeo; nome parecido continua fora.
    function remetenteTruncado(t) {
      return /equipe de contas da micr(?:osoft)?(?:\.\.\.|…|\.)?(?![a-z])/.test(t);
    }
    function assuntoExato(t) {
      return t.indexOf('codigo de seguranca da conta microsoft pessoal') >= 0;
    }
    function remetenteAceito(t) {
      return remetenteOficial(t) || (remetenteTruncado(t) && assuntoExato(t));
    }
    // Texto dos blocos do e-mail aberto (painel principal/documento):
    // remetente, assunto, hora e corpo podem estar fora do texto geral
    // resumido da página; o corpo aberto é a fonte, não a prévia.
    function textoBlocosAbertos() {
      var partes = [];
      try {
        var blocos = [].slice.call(document.querySelectorAll(
          '[role=document],[role=main],main,article')).filter(vis);
        for (var i = 0; i < blocos.length && i < 10; i++) {
          partes.push(textoDe(blocos[i]));
        }
      } catch (err) {}
      return partes.join(' \n ');
    }
    // Assunto de código de segurança/verificação da conta Microsoft.
    function assuntoCodigo(t) {
      return /(codigo de seguranca|security code|codigo de verificacao|verification code|verifique sua conta|verify your account|confirme sua conta|confirm your account)/.test(t) ||
        (/codigo|code/.test(t) && /conta microsoft|microsoft account/.test(t));
    }
    // Hora do e-mail a partir do texto da lista/cabeçalho. Aceita HH:MM,
    // dd/mm[/aaaa] [HH:MM], hoje/ontem, "há X min" e data ISO (datetime).
    function horaDoEmail(t, agora) {
      var m, d;
      m = t.match(/(\d{4})-(\d{2})-(\d{2})[t ](\d{2}):(\d{2})/);
      if (m) {
        d = new Date(+m[1], +m[2] - 1, +m[3], +m[4], +m[5]);
        if (!isNaN(d)) return d.getTime();
      }
      m = t.match(/ha\s+(\d{1,3})\s*(min|minuto)/) || t.match(/(\d{1,3})\s*(min|minute)s?\s+ago/);
      if (m) return agora - (+m[1]) * 60000;
      if (/\bagora\b|\bnow\b/.test(t) && !/\d{1,2}:\d{2}/.test(t)) return agora;
      var data = null;
      var datas = t.match(/\b(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?\b/g);
      m = datas ? datas[datas.length - 1].match(/\b(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?\b/) : null;
      if (m) {
        var ano = m[3] ? (+m[3] < 100 ? 2000 + (+m[3]) : +m[3]) : new Date(agora).getFullYear();
        data = new Date(ano, +m[2] - 1, +m[1]);
        if (isNaN(data)) data = null;
      } else if (/\bontem\b|\byesterday\b/.test(t)) {
        data = new Date(agora); data.setDate(data.getDate() - 1);
      } else if (/\bhoje\b|\btoday\b/.test(t)) {
        data = new Date(agora);
      }
      var horas = t.match(/\b(\d{1,2}):(\d{2})(?::(\d{2}))?\b/g);
      m = horas ? horas[horas.length - 1].match(/\b(\d{1,2}):(\d{2})(?::(\d{2}))?\b/) : null;
      if (m) {
        d = data ? new Date(data.getFullYear(), data.getMonth(), data.getDate())
                 : new Date(agora);
        d.setHours(+m[1], +m[2], m[3] ? +m[3] : 0, 0);
        // HH:MM de hoje ainda no futuro = e-mail de ontem (virada da meia-noite)
        if (!data && d.getTime() > agora + 5 * 60000) d.setDate(d.getDate() - 1);
        return d.getTime();
      }
      // Só a data (sem hora): vale o fim daquele dia, para comparar com o pedido
      if (data) { data.setHours(23, 59, 0, 0); return data.getTime(); }
      return null;
    }
    function hhmm(ts) {
      var d = new Date(ts);
      return ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2);
    }
    var agora = Date.now();
    // Limiar: minuto em que o robô pediu o código, com 1 minuto de folga
    // (a lista mostra HH:MM sem segundos e o relógio pode arredondar).
    // E-mail de antes disso é antigo: ignorado, mesmo sendo da Microsoft.
    var limiar = Math.floor(pedidoEm / 60000) * 60000 - 60000;

    // v1.8/v2.0: categoria "Atualizacoes" do Gmail. O e-mail da
    // Microsoft normalmente fica LA, nao na Principal. No Gmail celular
    // (relato dele 20:11) "Atualizacoes" NAO aparece na Principal: fica
    // dentro do menu dos 3 tracinhos (hamburguer, canto superior
    // esquerdo). Caminho real: Principal -> menu 3 tracinhos -> menu
    // abre -> Atualizacoes -> lista. No Gmail o robo NAO procura e-mail
    // na Principal antes disso.
    var ehGmail = href.indexOf('mail.google.com') >= 0;
    function textoCurto(e) {
      return semAcento((e.innerText || e.textContent || '') + ' ' +
        ((e.getAttribute && e.getAttribute('aria-label')) || '') + ' ' +
        ((e.getAttribute && e.getAttribute('title')) || ''))
        .replace(/\s+/g, ' ').trim();
    }
    function selecionado(e) {
      var sel = '';
      try {
        sel = semAcento((e.getAttribute('aria-selected') || '') + ' ' +
          (e.getAttribute('aria-current') || '') + ' ' +
          (e.getAttribute('class') || ''));
      } catch (err) {}
      return sel.indexOf('true') >= 0 ||
        /\b(selected|active|current|selecionad)/.test(sel);
    }
    // v2.1 (print real 20:19): menu JA aberto com a lista de categorias
    // Entrada/Principal/Social/Promocoes/Atualizacoes/Marcadores. A linha
    // "Atualizacoes 1 novas" estava visivel, mas texto+aria+title
    // repetidos passavam de 40 caracteres e a v2.0 descartava a linha.
    function menuCategoriasAberto() {
      return limpo.indexOf('principal') >= 0 &&
        limpo.indexOf('social') >= 0 &&
        limpo.indexOf('promocoes') >= 0 &&
        limpo.indexOf('atualizacoes') >= 0 &&
        (limpo.indexOf('entrada') >= 0 || limpo.indexOf('marcadores') >= 0 ||
         limpo.indexOf('novas') >= 0);
    }
    function fontesCurtas(e) {
      var fontes = [
        e.innerText || e.textContent || '',
        (e.getAttribute && e.getAttribute('aria-label')) || '',
        (e.getAttribute && e.getAttribute('title')) || ''
      ];
      return fontes.map(function (f) {
        return semAcento(f).replace(/\s+/g, ' ').trim();
      }).filter(function (f) { return !!f; });
    }
    function alvoClicavelCategoria(e) {
      var atual = e;
      for (var nivel = 0; nivel < 5 && atual; nivel++) {
        var tag = (atual.tagName || '').toUpperCase();
        var papel = semAcento((atual.getAttribute &&
          atual.getAttribute('role')) || '');
        if (tag === 'A' || tag === 'BUTTON' ||
            /^(menuitem|button|tab|treeitem|option|link)$/.test(papel)) {
          return atual;
        }
        var pai = atual.parentElement;
        if (!pai) break;
        var tp = textoCurto(pai);
        // Sobe so dentro da mesma linha de categoria; nunca para a lista
        // inteira (que tambem contem Principal/Social/Promocoes).
        if (tp.indexOf('atualizacoes') < 0 || tp.length > 140 ||
            (tp.indexOf('principal') >= 0 && tp.indexOf('social') >= 0)) break;
        atual = pai;
      }
      return atual || e;
    }
    // Item "Atualizacoes" VISIVEL agora (aba no computador ou linha do
    // menu ja aberto no celular, com icone i e selo "1 novas"). Na
    // Principal fechada ele nao esta visivel: quem abre e o menu ☰.
    function itemAtualizacoesVisivel() {
      var els = [].slice.call(document.querySelectorAll(
        'button,a,[role=tab],[role=button],[role=menuitem],[role=treeitem],' +
        '[role=option],div,span,td,tr,li')).filter(vis);
      var menuAberto = menuCategoriasAberto();
      var melhor = null;
      for (var a = 0; a < els.length; a++) {
        var e = els[a];
        var ta = textoCurto(e);
        if (!ta || ta.length > 180 || ta.indexOf('@') >= 0) continue;
        if (ta.indexOf('microsoft') >= 0 || ta.indexOf('codigo') >= 0 ||
            ta.indexOf('equipe de contas') >= 0) continue;
        // Container da lista inteira nao e a linha clicavel.
        if (ta.indexOf('principal') >= 0 && ta.indexOf('social') >= 0 &&
            ta.indexOf('promocoes') >= 0) continue;
        var fontes = fontesCurtas(e);
        var pontos = 0;
        for (var f = 0; f < fontes.length; f++) {
          var fonte = fontes[f].replace(/^[^a-z0-9]+/, '');
          if (/^(atualizacoes|updates)$/.test(fonte)) pontos = Math.max(pontos, 100);
          else if (/^(atualizacoes|updates)\b[^a-z0-9]{0,4}\d{1,3}\+?\s+novas?\b/.test(fonte)) {
            pontos = Math.max(pontos, 95);
          } else if (/^(atualizacoes|updates)\b/.test(fonte) && fonte.length <= 60) {
            pontos = Math.max(pontos, 80);
          }
        }
        if (!pontos && menuAberto &&
            /\batualizacoes\b/.test(ta) && /\bnovas?\b/.test(ta)) {
          pontos = 70; // linha do print: icone i + Atualizacoes + selo
        }
        var destino = '';
        try {
          destino = semAcento((e.getAttribute && e.getAttribute('href')) ||
            e.href || '');
        } catch (err) {}
        if (/category\/(updates|atualizacoes)|#.*(updates|atualizacoes)/.test(destino)) {
          pontos = Math.max(pontos, 90);
        }
        if (!pontos) continue;
        pontos -= Math.min(30, Math.floor(ta.length / 6));
        if (!melhor || pontos > melhor.pontos) {
          melhor = { el: alvoClicavelCategoria(e), pontos: pontos };
        }
      }
      return melhor ? melhor.el : null;
    }
    // Ja esta em Atualizacoes? URL da categoria, aba/item selecionado ou
    // o robo ja clicou em Atualizacoes nesta busca.
    function jaEmAtualizacoes() {
      if (window.__recupEntrouAtualizacoes) return true;
      if (/category\/(updates|atualizacoes)|#.*atualizacoes/.test(href)) return true;
      var item = itemAtualizacoesVisivel();
      return !!(item && selecionado(item));
    }
    // Menu dos 3 tracinhos (hamburguer) do Gmail: canto superior
    // esquerdo, aria-label "Menu principal"/"Main menu" ou icone ☰.
    function botaoMenuTresTracinhos() {
      var els = [].slice.call(document.querySelectorAll(
        'button,a,[role=button],div,span')).filter(vis);
      var melhor = null;
      for (var a = 0; a < els.length; a++) {
        var e = els[a];
        var ta = textoCurto(e);
        var ehMenu = ta.indexOf('☰') >= 0 || ta.indexOf('≡') >= 0 ||
          /^(abrir menu|open menu|menu principal|main menu|menu de navegacao|navigation menu|menu)$/.test(ta) ||
          /\b(menu principal|main menu|abrir menu|open menu)\b/.test(ta);
        if (!ehMenu) continue;
        if (/pesquisar|search|escrever|compose|atualizar|refresh/.test(ta)) continue;
        var r = e.getBoundingClientRect ? e.getBoundingClientRect() : {};
        var pontos = 0;
        if (typeof r.left === 'number' && r.left < 90) pontos += 50; // esquerdo
        if (typeof r.top === 'number' && r.top < 220) pontos += 30; // topo
        if (ta.indexOf('menu principal') >= 0 || ta.indexOf('main menu') >= 0) pontos += 40;
        if (ta === '☰' || ta === '≡') pontos += 20;
        if (!melhor || pontos > melhor.pontos) melhor = { el: e, pontos: pontos };
      }
      return melhor ? melhor.el : null;
    }
    // Navega Principal -> menu 3 tracinhos -> Atualizacoes (Gmail).
    // Retorna estado para a barra azul ou '' quando ja pode procurar.
    // Fora do Gmail (Outlook) nao ha essa categoria: procura direto.
    function irParaAtualizacoes() {
      if (jaEmAtualizacoes()) return '';
      var menuAberto = menuCategoriasAberto();
      var item = itemAtualizacoesVisivel();
      if (item) {
        // Print 20:19: menu ja aberto e linha Atualizacoes visivel.
        // Clica nela mesmo sem 3 tracinhos na tela; tentativas antigas
        // nao podem transformar esta linha visivel em "nao achei".
        window.__recupMenuTentativas = 0;
        window.__recupMenuAberto = 1;
        window.__recupEntrouAtualizacoes = 1;
        window.__recupAbaAtualizacoes = 1;
        if (item.focus) item.focus();
        item.click();
        return 'recup-atualizacoes';
      }
      if (menuAberto) {
        window.__recupMenuAberto = 1;
        window.__recupMenuTentativas = (window.__recupMenuTentativas || 0) + 1;
        return window.__recupMenuTentativas > 6
          ? 'recup-menu-nao-achou' : 'recup-menu-aberto';
      }
      if (!ehGmail) return ''; // Outlook sem categoria: procura direto
      // Principal sem Atualizacoes visivel: clica nos 3 tracinhos.
      window.__recupMenuTentativas = (window.__recupMenuTentativas || 0) + 1;
      if (window.__recupMenuTentativas > 6) return 'recup-menu-nao-achou';
      var menu = botaoMenuTresTracinhos();
      if (!menu) {
        return window.__recupMenuTentativas >= 3
          ? 'recup-menu-nao-achou' : 'recup-menu';
      }
      window.__recupMenuAberto = 1;
      if (menu.focus) menu.focus();
      menu.click();
      return 'recup-menu';
    }
    // v2.2 (relato dele 20:25): o ultimo e-mail da Microsoft estava
    // visivel em Atualizacoes, mas a linha do Gmail celular pode ser um
    // div comum, sem link clicavel no assunto, com caixinha a esquerda
    // e estrela a direita. O clique certo e na LINHA INTEIRA, no centro
    // seguro dela, nunca na caixinha nem na estrela.
    function ocorrencias(t, trecho) {
      var qtd = 0, pos = 0;
      while ((pos = t.indexOf(trecho, pos)) >= 0) { qtd++; pos += trecho.length; }
      return qtd;
    }
    function retangulo(e) {
      try {
        var r = e.getBoundingClientRect ? e.getBoundingClientRect() : null;
        if (r && typeof r.width === 'number') return r;
      } catch (err) {}
      return { width: 0, height: 0, left: 0, top: 0, right: 0, bottom: 0 };
    }
    function textoBruto(e) {
      return semAcento((e.innerText || e.textContent || '') + ' ' +
        ((e.getAttribute && e.getAttribute('aria-label')) || '') + ' ' +
        ((e.getAttribute && e.getAttribute('title')) || ''));
    }
    function linhaPareceEmail(e, t) {
      if (!e || !vis(e)) return false;
      t = t || textoBruto(e);
      if (t.length < 40 || t.length > 700) return false;
      if (!remetenteAceito(t) || !assuntoCodigo(t)) return false;
      if (!/\b\d{1,2}:\d{2}\b/.test(t)) return false;
      // Container da lista inteira tem varios assuntos/horas: nao e linha.
      if (ocorrencias(t, 'codigo de seguranca da conta microsoft pessoal') > 1) return false;
      if ((t.match(/\b\d{1,2}:\d{2}\b/g) || []).length > 2) return false;
      // Corpo aberto (linha do codigo com digitos) nao e linha da lista.
      if (/(?:codigo de seguranca|security code)\s*:\s*\d{6}(?!\d)/.test(t)) return false;
      var r = retangulo(e);
      return r.width >= 180 && r.height >= 35 && r.height <= 260;
    }
    function linhaInteira(el) {
      var atual = el, melhor = el;
      for (var nivel = 0; nivel < 5 && atual; nivel++) {
        if (linhaPareceEmail(atual)) melhor = atual;
        var pai = atual.parentElement || atual.pai || null;
        if (!pai || pai === document.body) break;
        var tp = textoBruto(pai);
        if (!linhaPareceEmail(pai, tp)) break;
        atual = pai;
      }
      return melhor;
    }
    function ehCaixinhaOuEstrela(e) {
      if (!e) return true;
      var tag = (e.tagName || '').toUpperCase();
      var tipo = semAcento((e.getAttribute && e.getAttribute('type')) || e.type || '');
      var papel = semAcento((e.getAttribute && e.getAttribute('role')) || '');
      var t = textoBruto(e).replace(/\s+/g, ' ').trim();
      if (tipo === 'checkbox' || papel === 'checkbox') return true;
      if (/^(☆|★|estrela|star|selecionar|select|arquivar|archive|excluir|delete|spam)$/.test(t)) return true;
      if (/\b(estrela|star|selecionar conversa|select conversation)\b/.test(t) && t.length < 80) return true;
      // Botao/input pequeno dentro da linha e controle, nao a linha.
      var r = retangulo(e);
      if ((tag === 'BUTTON' || tag === 'INPUT') && r.width > 0 && r.width < 90) return true;
      return false;
    }
    function pontoSeguroLinha(e) {
      var r = retangulo(e);
      var largura = r.width || 320, altura = r.height || 80;
      var esquerda = typeof r.left === 'number' ? r.left : 0;
      var topo = typeof r.top === 'number' ? r.top : 0;
      // Centro um pouco a esquerda do meio: longe da caixinha (borda
      // esquerda) e da estrela/hora (borda direita).
      var dx = largura > 180
        ? Math.min(Math.max(largura * 0.45, 76), largura - 76)
        : largura / 2;
      return { x: esquerda + dx, y: topo + altura / 2 };
    }
    function dispararToqueClique(e, ponto) {
      if (!e || ehCaixinhaOuEstrela(e)) return false;
      var p = ponto || pontoSeguroLinha(e);
      try { if (e.focus) e.focus(); } catch (err) {}
      var tipos = ['pointerdown', 'mousedown', 'pointerup', 'mouseup'];
      for (var i = 0; i < tipos.length; i++) {
        try {
          var ev;
          var init = { bubbles: true, cancelable: true, view: window,
            clientX: p.x, clientY: p.y, screenX: p.x, screenY: p.y,
            button: 0, buttons: tipos[i].indexOf('down') >= 0 ? 1 : 0,
            pointerId: 1, pointerType: 'touch', isPrimary: true };
          if (tipos[i].indexOf('pointer') === 0 && typeof PointerEvent === 'function') {
            ev = new PointerEvent(tipos[i], init);
          } else if (typeof MouseEvent === 'function') {
            ev = new MouseEvent(tipos[i], init);
          } else {
            ev = new Event(tipos[i]);
          }
          if (e.dispatchEvent) e.dispatchEvent(ev);
        } catch (err) {}
      }
      try { if (e.click) e.click(); } catch (err) {}
      return true;
    }
    function filhoTextoEmail(linha) {
      var melhor = null;
      try {
        var filhos = [], pilha = [linha], vistos = [];
        while (pilha.length) {
          var base = pilha.pop();
          if (!base || vistos.indexOf(base) >= 0) continue;
          vistos.push(base);
          var achados = [];
          try {
            achados = [].slice.call(base.querySelectorAll(
              'a,div,span,p,td,[role=link]')).filter(vis);
          } catch (err) {}
          for (var q = 0; q < achados.length; q++) {
            if (filhos.indexOf(achados[q]) < 0) filhos.push(achados[q]);
            if (linhaPareceEmail(achados[q])) pilha.push(achados[q]);
          }
        }
        for (var i = 0; i < filhos.length; i++) {
          var f = filhos[i];
          if (f === linha || ehCaixinhaOuEstrela(f)) continue;
          if (linhaPareceEmail(f)) continue; // filho tem que ser texto, nao outra linha
          var t = textoBruto(f);
          if (!t || t.length > 420) continue;
          var pontos = 0;
          if (assuntoExato(t)) pontos += 100;
          if (remetenteTruncado(t) || remetenteOficial(t)) pontos += 80;
          if (t.indexOf('codigo de seguranca') >= 0) pontos += 40;
          if (!pontos) continue;
          var r = retangulo(f);
          if (r.width > 0 && r.width < 80) continue;
          pontos -= Math.min(40, Math.floor(t.length / 10));
          if (!melhor || pontos > melhor.pontos) melhor = { el: f, pontos: pontos };
        }
      } catch (err) {}
      return melhor ? melhor.el : null;
    }
    // Tentativas limitadas: 0 linha inteira; 1 filho de texto
    // (assunto/remetente); 2 elemento original/pai clicavel; 3 coordenada
    // segura da linha via elementFromPoint. Nunca caixinha/estrela.
    function entrarNoEmail(el, tentativa) {
      var linha = linhaInteira(el);
      var tent = tentativa || 0;
      var alvo = linha;
      if (tent === 1) alvo = filhoTextoEmail(linha) || linha;
      else if (tent === 2) {
        var paiOriginal = el ? (el.parentElement || el.pai || null) : null;
        if (paiOriginal && paiOriginal !== document.body &&
            !ehCaixinhaOuEstrela(paiOriginal) &&
            textoBruto(paiOriginal).length <= 900) {
          alvo = paiOriginal;
        } else if (el && el !== linha && !ehCaixinhaOuEstrela(el)) {
          alvo = el;
        } else {
          var pai = linha.parentElement || linha.pai || null;
          if (pai && pai !== document.body && !ehCaixinhaOuEstrela(pai) &&
              textoBruto(pai).length <= 900) alvo = pai;
        }
      } else if (tent >= 3) {
        var ponto = pontoSeguroLinha(linha);
        var noPonto = null;
        try {
          noPonto = document.elementFromPoint
            ? document.elementFromPoint(ponto.x, ponto.y) : null;
        } catch (err) {}
        var rLinha = retangulo(linha), rPonto = noPonto ? retangulo(noPonto) : null;
        var dentroGeometrico = !!(rPonto && rPonto.width > 0 &&
          ponto.x >= rLinha.left && ponto.x <= rLinha.left + rLinha.width &&
          ponto.y >= rLinha.top && ponto.y <= rLinha.top + rLinha.height &&
          rPonto.left < rLinha.left + rLinha.width &&
          rPonto.left + rPonto.width > rLinha.left);
        if (noPonto && !ehCaixinhaOuEstrela(noPonto) &&
            (noPonto === linha || dentroGeometrico ||
             (linha.contains && linha.contains(noPonto)) ||
             (noPonto.contains && noPonto.contains(linha)))) {
          return dispararToqueClique(noPonto, ponto);
        }
        return dispararToqueClique(linha, ponto);
      }
      return dispararToqueClique(alvo, pontoSeguroLinha(linha));
    }
    // Antes de procurar no Gmail: Principal -> menu 3 tracinhos ->
    // Atualizacoes. Nao procura e-mail na Principal antes disso. Se o
    // robo ja abriu o e-mail escolhido, nao mexe na navegacao: le o
    // corpo aberto. v1.9: corpo aberto ja com a linha do codigo (ele
    // entrou na mao) tambem le direto.
    var corpoComLinhaCodigo =
      /(?:codigo de seguranca|security code)\s*:\s*\d{6}(?!\d)/
        .test(limpo + ' ' + textoBlocosAbertos());
    var emailAbertoOficial = false;
    try {
      var blocosNav = textoBlocosAbertos();
      emailAbertoOficial = remetenteAceito(blocosNav) && assuntoExato(blocosNav);
    } catch (err) {}
    if (!window.__recupAbertoChave && !corpoComLinhaCodigo && !emailAbertoOficial) {
      var navegacao = irParaAtualizacoes();
      if (navegacao) return navegacao;
    }

    // 1) Varre a LISTA e monta os candidatos oficiais com hora.
    var itens = [].slice.call(document.querySelectorAll(
      'a,[role=option],[role=listitem],[role=row],[role=treeitem],tr,li,' +
      'div[data-convid],div[role=button][aria-label]')).filter(vis);
    // v2.2: linha comum do Gmail celular (div/span sem papel nem link).
    // Sem isto, o ultimo e-mail da Microsoft ficava visivel em
    // Atualizacoes e nunca virava candidato: "ta na cara dele mas nao
    // clica". So entra elemento com tamanho/texto de UMA linha.
    try {
      var genericos = [].slice.call(document.querySelectorAll(
        'div,span,td,section,article')).filter(vis);
      for (var g = 0; g < genericos.length; g++) {
        var generico = genericos[g];
        if (itens.indexOf(generico) >= 0) continue;
        var tg = textoBruto(generico);
        if (!linhaPareceEmail(generico, tg)) continue;
        try {
          if (generico.closest &&
              generico.closest('[role=document]')) continue;
        } catch (err) {}
        itens.push(generico);
      }
    } catch (err) {}
    var candidatos = [];
    for (var i = 0; i < itens.length; i++) {
      var t = textoDe(itens[i]);
      if (!t || t.length < 10) continue;
      if (!remetenteAceito(t) || !assuntoCodigo(t)) continue;
      var hora = horaDoEmail(t, agora);
      if (hora === null || hora < limiar) continue; // sem hora ou antigo: fora
      // Chave do e-mail sem guardar código nenhum (dígitos mascarados).
      // A ordem entra na chave: dois e-mails de código no mesmo minuto têm
      // texto igual, e o mais novo é o primeiro da lista.
      var chave = hora + '|' + i + '|' +
        t.replace(/\d{6}/g, '######').replace(/\s+/g, ' ').slice(0, 160);
      candidatos.push({ el: itens[i], hora: hora, ordem: i, chave: chave });
    }
    // Mesmo e-mail repetido em pai/filho da lista: fica só o primeiro.
    candidatos = candidatos.filter(function (cand, idx) {
      for (var k = 0; k < idx; k++) {
        var outro = candidatos[k];
        if (outro.hora !== cand.hora) continue;
        try {
          if (outro.el === cand.el ||
              (outro.el.contains && outro.el.contains(cand.el)) ||
              (cand.el.contains && cand.el.contains(outro.el))) return false;
        } catch (err) {}
      }
      return true;
    });
    // Último e-mail pela HORA; empate de minuto: primeiro da lista é o mais novo.
    candidatos.sort(function (a, b) {
      return (b.hora - a.hora) || (a.ordem - b.ordem);
    });
    window.__recupUsados = window.__recupUsados || [];
    var escolhido = null;
    for (var c = 0; c < candidatos.length; c++) {
      if (window.__recupUsados.indexOf(candidatos[c].chave) < 0) {
        escolhido = candidatos[c];
        break;
      }
    }

    // Atualiza a caixa de verdade, no maximo 8 vezes por busca (sem loop):
    // Outlook/Gmail tem botao Atualizar/Refresh com aria-label. Retorna
    // 'atualizou', 'espera' (ainda dentro dos 15s) ou 'esgotado'.
    function atualizarCaixa() {
      if (!naCaixa) return 'espera';
      if ((window.__recupAtualizacoes || 0) >= 8) return 'esgotado';
      if (agora - (window.__recupAtualizouT || 0) <= 15000) return 'espera';
      var botoes = [].slice.call(document.querySelectorAll(
        'button,[role=button],a')).filter(vis);
      for (var j = 0; j < botoes.length; j++) {
        var bt = semAcento(botoes[j].getAttribute('aria-label') ||
          botoes[j].title || botoes[j].innerText || '');
        if (bt.indexOf('atualizar') >= 0 || bt.indexOf('refresh') >= 0) {
          window.__recupAtualizouT = agora;
          window.__recupAtualizacoes = (window.__recupAtualizacoes || 0) + 1;
          botoes[j].click();
          return 'atualizou';
        }
      }
      // Sem botao de atualizar visivel: conta como tentativa para nao
      // ficar sondando para sempre; a barra pede Tentar de novo/print.
      window.__recupAtualizouT = agora;
      window.__recupAtualizacoes = (window.__recupAtualizacoes || 0) + 1;
      return (window.__recupAtualizacoes >= 8) ? 'esgotado' : 'espera';
    }

    // Extrai o código SÓ do corpo do e-mail aberto: o menor bloco da
    // página que tem remetente oficial + assunto de código + o código,
    // fora da lista (bloco que contém o item da lista ou está dentro dele
    // é prévia, não corpo: nunca entra). Número solto da página não entra.
    // v1.9 (vídeo dele): o corpo tem título "Código de segurança" e a
    // linha "Código de segurança: NNNNNN" — essa linha é a fonte exata.
    function extrairCodigoLinha(t) {
      var padroes = [
        /(?:codigo de seguranca|security code)\s*:\s*(\d{6})(?!\d)/,
        /(?:codigo de seguranca|security code)\s*\n\s*(\d{6})(?!\d)/
      ];
      for (var pp = 0; pp < padroes.length; pp++) {
        var mm = t.match(padroes[pp]);
        if (mm && mm[1]) return mm[1];
      }
      return '';
    }
    function extrairCodigo(t) {
      var linha = extrairCodigoLinha(t);
      if (linha) return linha;
      var padroes = [
        /(?:codigo de seguranca|security code|codigo de verificacao|verification code)[^0-9]{0,80}?(\d{6})(?!\d)/g,
        /(?:use este codigo|use this code|seu codigo e|your code is)[^0-9]{0,60}?(\d{6})(?!\d)/g,
        /(\d{6})(?!\d)[^0-9]{0,60}?(?:codigo de seguranca|security code|codigo de verificacao|verification code)/g
      ];
      for (var pp = 0; pp < padroes.length; pp++) {
        var mm;
        while ((mm = padroes[pp].exec(t)) !== null) {
          if (mm[1]) return mm[1];
        }
      }
      return '';
    }
    // v1.9: rola o corpo aberto até a linha/título "Código de segurança",
    // igual ele rolou na mão no vídeo. Sem bloco achado, rola a página.
    function rolarAteCodigo() {
      try {
        var els = [].slice.call(document.querySelectorAll(
          'div,span,p,td,section,article,main,[role=main],[role=document]')).filter(vis);
        var alvo = null;
        for (var r = 0; r < els.length; r++) {
          var tr = semAcento(els[r].innerText || els[r].textContent || '');
          if (tr.length < 10 || tr.length > 3000) continue;
          if (tr.indexOf('codigo de seguranca') < 0 &&
              tr.indexOf('security code') < 0) continue;
          if (!alvo || tr.length < alvo.tamanho) alvo = { el: els[r], tamanho: tr.length };
        }
        if (alvo && alvo.el.scrollIntoView) {
          alvo.el.scrollIntoView({ block: 'center' });
          return true;
        }
        if (window.scrollBy) {
          window.scrollBy(0, Math.max(300, (window.innerHeight || 600) * 0.8));
          return true;
        }
        if (document.documentElement) {
          document.documentElement.scrollTop += 600;
          return true;
        }
      } catch (err) {}
      return false;
    }
    // Hora do cabeçalho do e-mail aberto: HH:MM perto do remetente/assunto
    // (no vídeo, o e-mail aberto é o das 20:01). Sem hora perto, null.
    function horaCabecalhoAberto(textoPagina) {
      var t = textoPagina || limpo;
      var idx = t.indexOf('equipe de contas da micr');
      if (idx < 0) idx = t.indexOf('account-security-noreply@accountprotection.microsoft.com');
      if (idx < 0) idx = t.indexOf('codigo de seguranca da conta microsoft pessoal');
      if (idx < 0) return null;
      var trecho = t.slice(Math.max(0, idx - 250), idx + 500);
      return horaDoEmail(trecho, agora);
    }
    function codigoDoAberto(itemLista, permitirPaginaInteira, textoPagina) {
      var tPagina = textoPagina || limpo;
      var paginaOficial = remetenteAceito(tPagina) && assuntoCodigo(tPagina);
      var blocos = [].slice.call(document.querySelectorAll(
        '[role=document],[role=main],main,article,section,div')).filter(vis);
      var melhor = null;
      for (var b = 0; b < blocos.length; b++) {
        if (itemLista) {
          try {
            if (blocos[b] === itemLista ||
                (blocos[b].contains && blocos[b].contains(itemLista)) ||
                (itemLista.contains && itemLista.contains(blocos[b]))) continue;
          } catch (err) {}
        }
        var tb = textoDe(blocos[b]);
        if (tb.length < 30 || tb.length > 20000) continue;
        // Linha exata do corpo: basta o bloco ter a linha + assunto/remetente
        // (o remetente fica no cabeçalho, fora do bloco do corpo no Gmail).
        var codLinha = extrairCodigoLinha(tb);
        if (codLinha && (remetenteAceito(tb) || assuntoExato(tb) ||
            (assuntoCodigo(tb) && tb.indexOf('conta microsoft') >= 0))) {
          if (!melhor || tb.length < melhor.tamanho) {
            melhor = { codigo: codLinha, tamanho: tb.length };
          }
          continue;
        }
        if (!remetenteAceito(tb) || !assuntoCodigo(tb)) continue;
        var cod = extrairCodigo(tb);
        if (!cod) continue;
        if (!melhor || tb.length < melhor.tamanho) {
          melhor = { codigo: cod, tamanho: tb.length };
        }
      }
      if (melhor) return melhor.codigo;
      // Lista sumiu e só ficou o e-mail aberto (Gmail): a linha exata da
      // página inteira vale, com remetente+assunto oficiais na página.
      if (permitirPaginaInteira && paginaOficial) {
        return extrairCodigoLinha(tPagina);
      }
      return '';
    }

    if (!escolhido) {
      // Gmail troca a lista pelo e-mail aberto: o corpo dele é a fonte do
      // código, tenha o robô aberto ou ELE entrado na mão (vídeo 20:03:
      // ele entrou, rolou até "Código de segurança" e a v1.8 nem lia o
      // corpo, porque só lia e-mail que ela mesma tinha aberto). Só vale
      // sem lista de candidatos na tela (ou com o aberto pelo robô), com
      // remetente+assunto oficiais e hora do cabeçalho depois do pedido.
      var textoDoAberto = limpo + ' \n ' + textoBlocosAbertos();
      var abertoOficial = remetenteAceito(textoDoAberto) &&
        assuntoCodigo(textoDoAberto) &&
        (assuntoExato(textoDoAberto) || !!extrairCodigoLinha(textoDoAberto));
      var horaAberto = window.__recupAbertoHora ||
        horaCabecalhoAberto(textoDoAberto);
      if (abertoOficial && horaAberto && horaAberto >= limiar &&
          (candidatos.length === 0 || window.__recupAbertoChave)) {
        var chaveAberto = window.__recupAbertoChave ||
          ('aberto-manual|' + horaAberto);
        if (window.__recupUsados.indexOf(chaveAberto) < 0) {
          rolarAteCodigo();
          var codAberto = codigoDoAberto(null, true, textoDoAberto);
          if (codAberto && codAberto !== evitar) {
            // Pegou: para de procurar/atualizar na hora; o app volta ao
            // cadastro e preenche as 6 caixinhas com este código.
            window.__recupUsados.push(chaveAberto);
            window.__recupAbertoHora = horaAberto;
            return 'codigo:' + codAberto + '|' + hhmm(horaAberto);
          }
          if (codAberto && codAberto === evitar) {
            window.__recupUsados.push(chaveAberto);
            window.__recupAbertoChave = '';
            return 'recup-esperando-novo:' + hhmm(horaAberto);
          }
          // E-mail aberto mas linha do código ainda não apareceu: rola o
          // corpo e espera aqui dentro. Não volta para a lista nem
          // atualiza a caixa antes de extrair.
          window.__recupRolagens = (window.__recupRolagens || 0) + 1;
          return 'recup-rolando-email:' + hhmm(horaAberto);
        }
      }
      // Nenhum e-mail oficial novo depois do pedido (ou só o recusado):
      // atualiza a caixa (limitado) e espera o próximo da Microsoft.
      var at = atualizarCaixa();
      if (candidatos.length) return 'recup-esperando-novo:' + hhmm(candidatos[0].hora);
      if (at === 'esgotado') return 'recup-sem-email-novo';
      if (at === 'atualizou') return 'recup-atualizando';
      return 'recup-procurando';
    }

    // 2) Abre o e-mail escolhido (uma vez; nas rodadas seguintes lê o corpo).
    if (window.__recupAbertoChave !== escolhido.chave) {
      window.__recupAbertoChave = escolhido.chave;
      window.__recupAbertoHora = escolhido.hora;
      window.__recupAbertoT = agora;
      window.__recupRolagens = 0;
      window.__recupRecliques = 0;
      window.__recupCliqueTentativa = 0;
      entrarNoEmail(escolhido.el, 0);
      return 'recup-abrindo-email:' + hhmm(escolhido.hora);
    }

    // 3) Rola até a linha "Código de segurança:" e lê o código dela, do
    // corpo do e-mail escolhido já aberto (cliques dele no vídeo).
    rolarAteCodigo();
    var melhorCodigo = codigoDoAberto(escolhido.el, false);
    if (!melhorCodigo) {
      // Corpo ainda abrindo/sem a linha: rola e espera DENTRO do e-mail.
      // Não volta para a lista nem atualiza a caixa antes de extrair; se
      // o clique de entrar não pegou, clica de novo na mesma linha.
      window.__recupRolagens = (window.__recupRolagens || 0) + 1;
      if (agora - (window.__recupAbertoT || 0) > 6000 &&
          (window.__recupRecliques || 0) < 3) {
        window.__recupRecliques = (window.__recupRecliques || 0) + 1;
        window.__recupCliqueTentativa = window.__recupRecliques;
        window.__recupAbertoT = agora;
        entrarNoEmail(escolhido.el, window.__recupCliqueTentativa);
        return 'recup-abrindo-email:' + hhmm(escolhido.hora);
      }
      return 'recup-rolando-email:' + hhmm(escolhido.hora);
    }
    if (melhorCodigo === evitar) {
      // Era o código já recusado: marca este e-mail como usado e espera
      // um e-mail da Microsoft MAIS NOVO. Nunca reusa o recusado.
      window.__recupUsados.push(escolhido.chave);
      window.__recupAbertoChave = '';
      atualizarCaixa();
      return 'recup-esperando-novo:' + hhmm(escolhido.hora);
    }
    window.__recupUsados.push(escolhido.chave);
    return 'codigo:' + melhorCodigo + '|' + hhmm(escolhido.hora);
  } catch (e) { return 'recup-procurando'; }
})()
