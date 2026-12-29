// Motor do Robô Hotmail Superior v2.6
// Roda dentro da página oficial da Microsoft (WebView do aplicativo).
// Detecta a etapa atual, preenche e clica em Avançar sozinho.
// Senha e código vêm dos campos do aplicativo, só em memória temporária.
// Retorna uma palavra de estado para o aplicativo mostrar o andamento.
(function () {
  var D = {
    email: __EMAIL__, senha: __SENHA__, nome: __NOME__, sobrenome: __SOBRENOME__,
    dia: __DIA__, mes: __MES__, ano: __ANO__, recup: __RECUP__, codigo: __CODIGO__,
    posCaptcha: __POS_CAPTCHA__, codigoConfirmado: __CODIGO_CONFIRMADO__
  };
  function vis(e) {
    if (!e) return false;
    var r = e.getBoundingClientRect();
    var s = getComputedStyle(e);
    return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && s.display !== 'none';
  }
  function norm(s) { return (s || '').toString().toLowerCase(); }
  var body = norm(document.body ? document.body.innerText : '');
  var href = norm(location.href);

  function setVal(e, v) {
    if (!e || v == null || v === '') return false;
    e.focus();
    var proto = e.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
    var d = Object.getOwnPropertyDescriptor(proto, 'value');
    if (d && d.set) d.set.call(e, v); else e.value = v;
    e.dispatchEvent(new Event('input', { bubbles: true }));
    e.dispatchEvent(new Event('change', { bubbles: true }));
    e.dispatchEvent(new KeyboardEvent('keyup', { bubbles: true }));
    e.dispatchEvent(new Event('blur', { bubbles: true }));
    e.dispatchEvent(new Event('focusout', { bubbles: true }));
    return true;
  }
  function semAcento(s) {
    return norm(s).normalize ? norm(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '') : norm(s);
  }
  function limpo(s) { return semAcento(s).replace(/\s+/g, ' ').trim(); }
  function numero(s) {
    var m = limpo(s).match(/^\d{1,4}$/);
    return m ? parseInt(m[0], 10) : null;
  }
  function disparar(e, tipos) {
    tipos.forEach(function (tipo) {
      try { e.dispatchEvent(new Event(tipo, { bubbles: true, cancelable: true })); } catch (err) {}
    });
  }
  // Seletor nativo (select): a pagina da Microsoft e controlada por script e
  // reverte selectedIndex sozinho (foi o que deixou Dia/Mes vazios na v1.2).
  // Por isso usa o setter nativo de value + selectedIndex + eventos completos
  // e so considera preenchido depois de conferir o valor que ficou.
  function setSel(e, vals) {
    if (!e || !e.options) return false;
    for (var i = 0; i < e.options.length; i++) {
      var o = e.options[i], t = limpo(o.text), v = limpo(o.value);
      for (var j = 0; j < vals.length; j++) {
        var alvo = limpo(vals[j]);
        if (!alvo) continue;
        var nAlvo = numero(alvo), nV = numero(v), nT = numero(t);
        var bate = (v === alvo || t === alvo ||
          (nAlvo !== null && (nV === nAlvo || nT === nAlvo)) ||
          (alvo.length > 2 && t.indexOf(alvo) >= 0));
        if (bate) {
          e.focus();
          var d = null;
          try { d = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value'); } catch (err) {}
          if (d && d.set) { try { d.set.call(e, o.value); } catch (err2) {} }
          e.selectedIndex = i;
          if (limpo(e.value) !== v) { try { e.value = o.value; } catch (err3) {} }
          e.selectedIndex = i;
          disparar(e, ['input', 'change', 'blur', 'focusout']);
          var ficou = e.options[e.selectedIndex];
          return !!ficou && limpo(ficou.value) === v;
        }
      }
    }
    return false;
  }
  function textoEl(e) {
    if (!e) return '';
    if (e.tagName === 'SELECT' && e.options && e.options[e.selectedIndex]) {
      var o = e.options[e.selectedIndex];
      return limpo(o.text) + ' ' + limpo(o.value);
    }
    if (e.tagName === 'INPUT' || e.tagName === 'TEXTAREA') return limpo(e.value);
    return limpo(e.innerText || e.textContent || e.getAttribute('value') || '');
  }
  function rotuloDe(e) {
    if (!e) return '';
    var partes = [e.name, e.id, e.placeholder, e.title, e.autocomplete,
      e.getAttribute('aria-label'), e.getAttribute('data-testid')];
    var por = e.getAttribute('aria-labelledby');
    if (por && document.getElementById) {
      por.split(/\s+/).forEach(function (id) {
        var alvo = document.getElementById(id);
        if (alvo) partes.push(alvo.innerText || alvo.textContent);
      });
    }
    if (e.id && document.querySelector) {
      try {
        var lab = document.querySelector('label[for="' + e.id + '"]');
        if (lab) partes.push(lab.innerText || lab.textContent);
      } catch (err) {}
    }
    // Texto visivel do proprio botao/seletor (ex.: "Dia", "Mes", "15", "janeiro")
    if (e.tagName !== 'INPUT' && e.tagName !== 'TEXTAREA' && e.tagName !== 'SELECT') {
      partes.push(e.innerText || e.textContent);
    }
    return limpo(partes.join(' '));
  }
  function ehCombobox(e) {
    if (!e) return false;
    var papel = limpo(e.getAttribute('role'));
    return papel === 'combobox' || papel === 'listbox' ||
      e.getAttribute('aria-haspopup') === 'listbox' ||
      e.getAttribute('aria-haspopup') === 'true';
  }
  // Opcoes abertas de um dropdown personalizado (role=option/menuitem, li ou
  // botao com texto exato). Nunca clica em Avancar/Continuar como se fosse opcao.
  function opcoesAbertas() {
    var els = [].slice.call(document.querySelectorAll(
      '[role=option],[role=menuitem],li,[data-value],button,[role=button]')).filter(vis);
    return els.filter(function (e) {
      var t = textoEl(e);
      return t && t !== 'avancar' && t !== 'continuar' && t !== 'next' &&
        t !== 'voltar' && t !== 'entrar';
    });
  }
  function clicarOpcao(vals, excluir) {
    var ops = opcoesAbertas();
    for (var i = 0; i < ops.length; i++) {
      if (excluir && ops[i] === excluir) continue;
      var t = textoEl(ops[i]);
      var dv = limpo(ops[i].getAttribute('data-value') || ops[i].getAttribute('value') || '');
      for (var j = 0; j < vals.length; j++) {
        var alvo = limpo(vals[j]);
        if (!alvo) continue;
        var nAlvo = numero(alvo), nT = numero(t), nDv = numero(dv);
        if (t === alvo || dv === alvo ||
            (nAlvo !== null && (nT === nAlvo || nDv === nAlvo)) ||
            (alvo.length > 2 && t.indexOf(alvo) === 0)) {
          ops[i].focus();
          disparar(ops[i], ['pointerdown', 'mousedown']);
          ops[i].click();
          disparar(ops[i], ['pointerup', 'mouseup', 'input', 'change']);
          return true;
        }
      }
    }
    return false;
  }
  function botoes() {
    return [].slice.call(document.querySelectorAll('button,input[type=submit],input[type=button],a,[role=button]')).filter(vis);
  }
  function clicar(textos) {
    var els = botoes();
    for (var i = 0; i < els.length; i++) {
      var e = els[i];
      if (e.disabled) continue;
      var t = norm(e.innerText || e.value || e.getAttribute('aria-label') || '').trim();
      for (var j = 0; j < textos.length; j++) {
        if (t === textos[j] || t.indexOf(textos[j]) >= 0) {
          var agora = Date.now();
          if (window.__roboClique === textos[j] && agora - (window.__roboCliqueT || 0) < 4000) return 'espera';
          window.__roboClique = textos[j];
          window.__roboCliqueT = agora;
          e.focus();
          e.click();
          return 'clicou';
        }
      }
    }
    return '';
  }
  function avancar() {
    return clicar(['enviar código', 'enviar codigo', 'send code', 'avançar', 'avancar',
      'next', 'continuar', 'verificar', 'verify', 'confirmar', 'adicionar', 'add',
      'aceitar', 'accept', 'concordo', 'criar conta', 'sign up']);
  }

  // v1.4 (travamento na recuperacao): clicar() varria os botoes na ordem da
  // pagina e clicava no PRIMEIRO que batesse com qualquer texto -- podia
  // clicar em "Adicionar telefone" em vez de Avancar, e nao conhecia o
  // botao "Enviar codigo". clicarPrioridade tenta os textos NA ORDEM dada,
  // sem acento, ignorando voltar/cancelar/telefone/ajuda, com trava de
  // repeticao por etapa e limite de cliques (sem loop).
  function textoAcao(e) {
    return limpo(e.innerText || e.value || e.getAttribute('aria-label') || e.title || '');
  }
  function acaoBloqueada(t) {
    return t.indexOf('voltar') >= 0 || t.indexOf('cancelar') >= 0 ||
      t.indexOf('pular') >= 0 || t.indexOf('skip') >= 0 ||
      t.indexOf('telefone') >= 0 || t.indexOf('phone') >= 0 ||
      t.indexOf('ajuda') >= 0 || t.indexOf('termos') >= 0 ||
      t.indexOf('privacidade') >= 0 || t.indexOf('privacy') >= 0;
  }
  function bateAcao(t, alvo) {
    if (!t || !alvo) return false;
    if (t === alvo) return true;
    if (alvo.indexOf(' ') >= 0) return t.indexOf(alvo) >= 0;
    if (alvo === 'email' || alvo === 'e-mail') return t.indexOf(alvo) === 0;
    return t.indexOf(alvo + ' ') === 0 && !acaoBloqueada(t);
  }
  function registrarClique(chave) {
    var agora = Date.now();
    window.__roboCliqueQtd = window.__roboCliqueQtd || {};
    if (window.__roboUltimoCliqueChave === chave &&
        agora - (window.__roboUltimoCliqueT || 0) < 4000) return 'espera';
    if ((window.__roboCliqueQtd[chave] || 0) >= 3) return 'esgotado';
    window.__roboCliqueQtd[chave] = (window.__roboCliqueQtd[chave] || 0) + 1;
    window.__roboUltimoCliqueChave = chave;
    window.__roboUltimoCliqueT = agora;
    return 'clicou';
  }
  function clicarPrioridade(textos, etapaChave) {
    var els = botoes();
    for (var j = 0; j < textos.length; j++) {
      var alvo = limpo(textos[j]);
      for (var i = 0; i < els.length; i++) {
        var e = els[i];
        if (e.disabled || e.getAttribute('aria-disabled') === 'true') continue;
        var t = textoAcao(e);
        if (acaoBloqueada(t) && alvo.indexOf('telefone') < 0) continue;
        if (!bateAcao(t, alvo)) continue;
        var r = registrarClique(etapaChave + ':' + alvo);
        if (r !== 'clicou') return r;
        e.focus();
        disparar(e, ['pointerdown', 'mousedown']);
        e.click();
        disparar(e, ['pointerup', 'mouseup']);
        return 'clicou';
      }
    }
    return '';
  }
  function clicarSubmit(etapaChave) {
    var els = botoes();
    for (var i = 0; i < els.length; i++) {
      var e = els[i];
      if (norm(e.type) !== 'submit' || e.disabled) continue;
      if (acaoBloqueada(textoAcao(e))) continue;
      var r = registrarClique(etapaChave + ':submit');
      if (r !== 'clicou') return r;
      e.focus(); e.click();
      return 'clicou';
    }
    return '';
  }
  var ins = [].slice.call(document.querySelectorAll('input,select,textarea')).filter(vis);
  function meta(e) {
    return norm((e.type || '') + ' ' + (e.name || '') + ' ' + (e.id || '') + ' ' +
      (e.placeholder || '') + ' ' + (e.getAttribute('aria-label') || '') + ' ' + (e.autocomplete || ''));
  }
  function achar(chaves, tipos) {
    for (var i = 0; i < ins.length; i++) {
      var m = meta(ins[i]);
      for (var j = 0; j < chaves.length; j++) if (m.indexOf(chaves[j]) >= 0) return ins[i];
      if (tipos && tipos.indexOf(norm(ins[i].type)) >= 0) return ins[i];
    }
    return null;
  }
  var bodyLimpo = limpo(body);
  function tem() {
    for (var i = 0; i < arguments.length; i++) if (bodyLimpo.indexOf(limpo(arguments[i])) >= 0) return true;
    return false;
  }
  // Trava anti-injecao repetida: no maximo uma rodada a cada 900ms.
  var agoraMs = Date.now();
  if (window.__roboUltimaRodada && agoraMs - window.__roboUltimaRodada < 900) return 'aguardando-pagina';
  window.__roboUltimaRodada = agoraMs;
  try {

  // v2.4 (print 20:52): depois do captcha a Microsoft abria uma tela so
  // com logo e "Carregando..." girando para sempre, nos dois celulares.
  // Antes isso caia em aguardando-pagina e o app esperava sem limite.
  // Agora o motor nomeia o carregamento para o Java vigiar com tempo
  // limite curto, recarregar e conferir conta/Outlook sem perder cadastro.
  // Carregamento vem ANTES de pronto: Outlook girando nao e conta pronta.
  var botoesVisiveis = botoes();
  var temBotaoSegure = botoesVisiveis.some(function (e) {
    var t = textoAcao(e);
    return t.indexOf('pressione e segure') >= 0 || t.indexOf('press and hold') >= 0;
  });
  var soCarregando = (tem('carregando', 'loading', 'aguarde', 'please wait')) &&
    bodyLimpo.length < 240 && ins.length === 0 && botoesVisiveis.length <= 2 &&
    !temBotaoSegure;
  if (soCarregando) return D.posCaptcha ? 'carregando-pos-captcha' : 'carregando-pagina';
  // 9. Conta pronta: caixa de entrada do Outlook aberta de verdade
  if ((href.indexOf('outlook.live.com/mail') >= 0 &&
       tem('caixa de entrada', 'inbox', 'novo email', 'novo e-mail', 'new mail')) ||
      (tem('caixa de entrada', 'inbox') && tem('novo email', 'novo e-mail', 'new mail'))) {
    // Cookies sao compartilhados com a recuperacao: caixa mostrando so o
    // e-mail de recuperacao, antes do codigo, nao prova conta nova pronta.
    if (D.posCaptcha && !D.codigoConfirmado && D.recup &&
        bodyLimpo.indexOf(limpo(D.recup)) >= 0 &&
        bodyLimpo.indexOf(limpo(D.email)) < 0) return 'carregando-pos-captcha';
    return 'pronto';
  }
  // Conta criada de verdade: pagina da conta Microsoft mostrando o e-mail
  // gerado (ou perfil/sair), sem campo de senha e sem tela de proteger
  // (essa cai na recuperacao abaixo). E prova para salvar no arquivo.
  var campoSenhaConta = achar(['password', 'senha'], ['password']);
  if ((href.indexOf('account.live.com') >= 0 ||
       href.indexOf('account.microsoft.com') >= 0) &&
      !campoSenhaConta &&
      bodyLimpo.indexOf(limpo(D.email)) >= 0 &&
      !tem('proteger sua conta', 'protect your account', 'adicionar email',
           'adicionar e-mail', 'add an email', 'informações de segurança',
           'security info')) {
    return 'conta-criada';
  }
  // "Manter conectado?" -> Sim
  if (tem('manter conectado', 'stay signed in', 'continuar conectado')) {
    if (clicar(['sim', 'yes'])) return 'manter-conectado';
  }
  // 6. Verificação humana manual: o motor NAO clica nem segura sozinho.
  // Ele espera Crystian clicar no bonequinho e pressionar e segurar;
  // quando passar, o robo continua sozinho na recuperacao.
  if (tem('pressione e segure', 'press and hold', 'prove que você é um ser humano',
          'prove that you are human', 'vamos provar que você é um ser humano',
          'verificação humana', 'human verification',
          'desafio de acessibilidade', 'accessibility challenge',
          'ouça o áudio', 'listen to the audio',
          'digite os caracteres', 'enter the characters')) {
    return 'captcha-manual';
  }
  // 8. Código de confirmação (6 caixinhas ou campo único). Ele digita o
  // código no campo do topo do aplicativo; o robô preenche e clica sozinho.
  var caixas = ins.filter(function (e) {
    return e.maxLength === 1 && norm(e.type) !== 'password' && !e.disabled && !e.readOnly;
  });
  if (tem('insira o código', 'digite o código', 'enter the code', 'código que enviamos',
          'code we sent', 'insira seu código', 'confirme o código',
          'código de verificação', 'verification code') || caixas.length >= 4) {
    var digitos = (D.codigo || '').replace(/\D/g, '');
    if (digitos.length < 6) return 'aguardando-codigo';
    if (window.__roboCodigoValor !== digitos) {
      window.__roboCodigoValor = digitos;
      window.__roboCliqueQtd = window.__roboCliqueQtd || {};
      Object.keys(window.__roboCliqueQtd).forEach(function (k) {
        if (k.indexOf('codigo:') === 0) delete window.__roboCliqueQtd[k];
      });
    }
    if (tem('código incorreto', 'código inválido', 'código expirado', 'codigo incorreto',
            'incorrect code', 'invalid code', 'code expired', 'tente novamente com um novo código') &&
        window.__roboCodigoTentado === digitos) {
      return 'codigo-erro'; // nao clica de novo no mesmo codigo recusado
    }
    if (caixas.length >= 4) {
      for (var c = 0; c < caixas.length && c < digitos.length; c++) {
        if (caixas[c].value !== digitos.charAt(c)) setVal(caixas[c], digitos.charAt(c));
      }
      var junto = caixas.map(function (e) { return e.value || ''; }).join('');
      if (junto.indexOf(digitos) < 0 && junto !== digitos) return 'codigo-corrigindo';
    } else {
      var campoCodigo = null, melhorCod = 0;
      ins.forEach(function (e) {
        if (e.tagName !== 'INPUT' && e.tagName !== 'TEXTAREA') return;
        if (e.disabled || e.readOnly || norm(e.type) === 'password') return;
        var m = limpo(meta(e) + ' ' + rotuloDe(e));
        var nota = (m.indexOf('codigo') >= 0 || m.indexOf('code') >= 0 ||
                    m.indexOf('otp') >= 0 || m.indexOf('verif') >= 0) ? 5 : 1;
        if (nota > melhorCod) { melhorCod = nota; campoCodigo = e; }
      });
      if (!campoCodigo) return 'codigo-sem-campo';
      if (campoCodigo.value !== digitos) setVal(campoCodigo, digitos);
      if (campoCodigo.value !== digitos) return 'codigo-corrigindo';
    }
    var rc = clicarPrioridade(['verificar', 'avançar', 'confirmar', 'enviar código',
      'continuar', 'verify', 'next', 'confirm', 'send code'], 'codigo');
    if (!rc) rc = clicarSubmit('codigo');
    if (rc === 'espera') return 'codigo-aguardando';
    if (rc === 'esgotado') return 'codigo-travada';
    if (!rc) return 'codigo-sem-botao';
    window.__roboCodigoTentado = digitos;
    return 'codigo';
  }
  // 4. Senha (definida por ele no aplicativo, só memória temporária)
  var campoSenha = achar(['password', 'senha'], ['password']);
  if (campoSenha && norm(campoSenha.type) === 'password') {
    if (!D.senha) return 'aguardando-senha';
    if (campoSenha.value !== D.senha) setVal(campoSenha, D.senha);
    avancar();
    if (D.posCaptcha && (href.indexOf('login.live.com') >= 0 ||
        href.indexOf('account.live.com') >= 0 ||
        href.indexOf('outlook.live.com') >= 0)) return 'senha-conta-criada';
    return 'senha';
  }
  // 7. E-mail de recuperação / proteger a conta (v1.4: era aqui que travava
  // depois da verificação humana). Detecta as variantes da tela, clica em
  // Adicionar e-mail ou na opção E-mail se o campo ainda não apareceu,
  // preenche a recuperação configurada, confere e clica em Avançar ou
  // Enviar código sozinho -- sem clicar em telefone e sem loop.
  if (tem('proteger sua conta', 'proteja sua conta', 'ajude a proteger',
          'ajude-nos a proteger', 'protect your account', 'help us protect',
          'email de recuperação', 'e-mail de recuperação', 'recovery email',
          'adicione um endereço', 'adicione um email', 'adicione um e-mail',
          'adicionar email', 'adicionar e-mail', 'add an email', 'add email',
          'informações de segurança', 'security info', 'segurança da conta',
          'email alternativo', 'alternate email', 'endereço de email de recuperação')) {
    if (window.__roboRecupValor !== D.recup) {
      window.__roboRecupValor = D.recup;
      window.__roboCliqueQtd = window.__roboCliqueQtd || {};
      Object.keys(window.__roboCliqueQtd).forEach(function (k) {
        if (k.indexOf('recup') === 0) delete window.__roboCliqueQtd[k];
      });
    }
    // Campo certo: pontua por rotulo/tipo, nunca o e-mail da conta nova.
    var campoRecup = null, melhorRec = 0, unicoTexto = null, qtdTexto = 0;
    ins.forEach(function (e) {
      if (e.tagName !== 'INPUT' && e.tagName !== 'TEXTAREA') return;
      var tp = norm(e.type);
      if (e.disabled || e.readOnly || e.maxLength === 1 ||
          tp === 'password' || tp === 'hidden' || tp === 'checkbox' ||
          tp === 'radio' || tp === 'submit' || tp === 'button') return;
      qtdTexto++; unicoTexto = e;
      var m = limpo(meta(e) + ' ' + rotuloDe(e));
      var nota = 0;
      if (m.indexOf('recup') >= 0 || m.indexOf('recover') >= 0 ||
          m.indexOf('alternat') >= 0 || m.indexOf('security') >= 0 ||
          m.indexOf('seguranca') >= 0) nota += 5;
      if (tp === 'email') nota += 4;
      if (m.indexOf('email') >= 0 || m.indexOf('e-mail') >= 0) nota += 3;
      if (e.value && limpo(e.value) === limpo(D.email)) nota -= 10;
      else if (e.value && e.value.indexOf('@') >= 0 && limpo(e.value) !== limpo(D.recup)) nota -= 3;
      if (nota > melhorRec) { melhorRec = nota; campoRecup = e; }
    });
    if (!campoRecup && qtdTexto === 1) campoRecup = unicoTexto;
    if (!campoRecup) {
      var rb = clicarPrioridade(['adicionar email', 'adicionar e-mail',
        'adicionar um email', 'adicionar um e-mail', 'adicionar endereço de email',
        'add email', 'add an email', 'usar email', 'usar e-mail'], 'recup-botao');
      if (!rb) rb = clicarPrioridade(['email de recuperação', 'e-mail de recuperação',
        'email', 'e-mail'], 'recup-opcao');
      if (rb === 'espera') return 'recuperacao-aguardando';
      if (rb === 'esgotado') return 'recuperacao-travada';
      if (rb === 'clicou') return 'recuperacao-botao';
      return 'recuperacao-sem-campo';
    }
    if (!D.recup || D.recup.indexOf('@') < 1) return 'aguardando-recuperacao';
    if (tem('email inválido', 'e-mail inválido', 'endereço de email inválido',
            'invalid email', 'já está em uso', 'já foi usado', 'already used',
            'não pode ser o mesmo', 'tente outro email', 'tente outro e-mail') &&
        window.__roboRecupTentado === D.recup &&
        limpo(campoRecup.value) === limpo(D.recup)) {
      return 'recuperacao-erro'; // nao clica de novo no mesmo e-mail recusado
    }
    if (campoRecup.value !== D.recup) setVal(campoRecup, D.recup);
    if (campoRecup.value !== D.recup) return 'recuperacao-corrigindo';
    var rr = clicarPrioridade(['enviar código', 'avançar', 'continuar', 'verificar',
      'confirmar', 'adicionar email', 'adicionar', 'salvar e continuar', 'salvar',
      'send code', 'next', 'verify', 'confirm', 'add email', 'add', 'save'], 'recup');
    if (!rr) rr = clicarSubmit('recup');
    if (rr === 'espera') return 'recuperacao-aguardando';
    if (rr === 'esgotado') return 'recuperacao-travada';
    if (!rr) return 'recuperacao-sem-botao';
    window.__roboRecupTentado = D.recup;
    return 'recuperacao';
  }
  // 5. Nome, país Brasil e data de nascimento
  // v1.3 (print dele 19:01): Brasil e ano entraram, Dia e Mes ficaram vazios
  // e o robo clicou em Avancar mesmo assim. Agora Dia/Mes sao preenchidos de
  // verdade (select nativo com setter nativo OU dropdown personalizado
  // combobox/listbox clicando na opcao real), tudo e conferido e so clica em
  // Avancar com dia/mes/ano certos. Erro de data na tela = corrige sozinho.
  var primeiro = achar(['firstname', 'first name', 'given-name', 'primeiro nome']);
  var ultimo = achar(['lastname', 'last name', 'family-name', 'sobrenome', 'surname']);
  var nomeUnico = (!primeiro && !ultimo) ? achar(['nome completo', 'full name']) : null;
  var meses = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho',
               'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
  var diaNum = parseInt(D.dia, 10), mesNum = parseInt(D.mes, 10);
  var fezNome = false;
  if (primeiro) { setVal(primeiro, D.nome); fezNome = true; }
  if (ultimo) { setVal(ultimo, D.sobrenome); fezNome = true; }
  if (nomeUnico) { setVal(nomeUnico, D.nome + ' ' + D.sobrenome); fezNome = true; }

  // Todos os candidatos a seletor/campo de pais e data, incluindo os
  // dropdowns personalizados que nao sao input/select (button/combobox).
  var candidatos = [].slice.call(document.querySelectorAll(
    'input,select,textarea,button,[role=combobox],[role=listbox],[role=button]')).filter(vis);
  function classificar(e) {
    var r = ' ' + rotuloDe(e) + ' ';
    if (/(country|pais|regiao|region)/.test(r)) return 'pais';
    if (/(birthmonth|month| mes |mes de|mes nascimento)/.test(r)) return 'mes';
    if (/(birthday|birth day| day | dia |dia de|dia nascimento)/.test(r)) return 'dia';
    if (/(birthyear|year| ano |ano de|ano nascimento)/.test(r)) return 'ano';
    return '';
  }
  var campos = { pais: null, dia: null, mes: null, ano: null };
  candidatos.forEach(function (e) {
    if (norm(e.type) === 'email' || norm(e.type) === 'password') return;
    if (e === primeiro || e === ultimo || e === nomeUnico) return;
    var tipo = classificar(e);
    if (!tipo || campos[tipo]) return;
    // Botao comum sem papel de seletor so entra se o rotulo for exatamente
    // Dia/Mes/Ano/Pais (evita confundir Avancar e outros botoes).
    if (e.tagName === 'BUTTON' && !ehCombobox(e)) {
      var r = rotuloDe(e);
      if (r !== 'dia' && r !== 'mes' && r !== 'ano' && r !== 'pais' &&
          r !== 'pais/regiao' && r !== 'country') return;
    }
    campos[tipo] = e;
  });
  // Depois de escolhido, o seletor personalizado mostra "15"/"janeiro"/
  // "Brasil" e perde o rotulo Dia/Mes/Pais: lembra qual elemento era qual.
  ['pais', 'dia', 'mes', 'ano'].forEach(function (tipo) {
    if (campos[tipo]) window['__roboCampo_' + tipo] = campos[tipo];
    else if (window['__roboCampo_' + tipo] && vis(window['__roboCampo_' + tipo])) {
      campos[tipo] = window['__roboCampo_' + tipo];
    }
  });
  var temData = !!(campos.dia || campos.mes || campos.ano) ||
    tem('data de nascimento', 'date of birth', 'insira sua data');
  var erroData = tem('insira sua data de nascimento', 'enter your date of birth',
                     'data de nascimento invalida', 'invalid date of birth');
  if (erroData) {
    // A pagina ja recusou uma vez: libera a trava do clique para poder
    // avancar de novo depois de corrigir, sem entrar em loop de cliques.
    window.__roboClique = '';
    window.__roboCliqueT = 0;
  }
  var valores = {
    pais: ['brasil', 'brazil', 'br'],
    dia: [String(diaNum), ('0' + diaNum).slice(-2)],
    mes: [meses[mesNum - 1] || '', String(mesNum), ('0' + mesNum).slice(-2)],
    ano: [String(D.ano)]
  };
  function conferido(tipo) {
    var e = campos[tipo];
    if (!e) return false;
    var t = textoEl(e);
    if (!t || t === tipo || t === 'pais/regiao') return false;
    if (tipo === 'pais') return t.indexOf('brasil') >= 0 || t === 'br' || t.indexOf(' brazil') >= 0;
    if (tipo === 'dia') return numero(t.split(' ')[0]) === diaNum || numero(t) === diaNum;
    if (tipo === 'mes') {
      return t.indexOf(limpo(meses[mesNum - 1] || '###')) >= 0 ||
        numero(t.split(' ')[0]) === mesNum || numero(t) === mesNum;
    }
    if (tipo === 'ano') return t.indexOf(String(D.ano)) >= 0;
    return false;
  }
  // Se um dropdown personalizado ficou aberto da rodada anterior, escolhe a
  // opcao real agora (sem clicar no seletor de novo e fechar a lista).
  var aberto = window.__roboDataAberto || '';
  if (aberto && campos[aberto] && !conferido(aberto)) {
    if (clicarOpcao(valores[aberto], campos[aberto])) {
      window.__roboDataAberto = '';
      disparar(campos[aberto], ['input', 'change', 'blur', 'focusout']);
      if (!conferido(aberto)) return 'dados-corrigindo';
    } else if (Date.now() - (window.__roboDataAbertoT || 0) < 6000) {
      return 'dados-corrigindo'; // lista abrindo: espera a proxima rodada
    } else {
      window.__roboDataAberto = ''; // nao abriu: tenta de novo abaixo
    }
  }
  var faltando = [], esgotado = false, abriuDropdown = false;
  ['pais', 'dia', 'mes', 'ano'].forEach(function (tipo) {
    if (abriuDropdown) return; // um dropdown aberto por rodada, sem fechar o outro
    var e = campos[tipo];
    if (!e) { if (temData && tipo !== 'pais') faltando.push(tipo); return; }
    if (conferido(tipo)) return;
    var ok = false;
    if (e.tagName === 'SELECT') {
      ok = setSel(e, valores[tipo]) && conferido(tipo);
    } else if (e.tagName === 'INPUT' || e.tagName === 'TEXTAREA') {
      setVal(e, tipo === 'pais' ? 'Brasil' : (tipo === 'mes' ? String(mesNum) : valores[tipo][0]));
      ok = conferido(tipo);
    } else {
      // Dropdown personalizado: abre e clica na opcao real (agora ou na
      // proxima rodada, quando a lista estiver visivel).
      var tent = (window.__roboDataTent || {})[tipo] || 0;
      if (tent >= 8) { esgotado = true; faltando.push(tipo); return; }
      window.__roboDataTent = window.__roboDataTent || {};
      window.__roboDataTent[tipo] = tent + 1;
      e.focus();
      disparar(e, ['pointerdown', 'mousedown']);
      e.click();
      disparar(e, ['pointerup', 'mouseup']);
      window.__roboDataAberto = tipo;
      window.__roboDataAbertoT = Date.now();
      if (clicarOpcao(valores[tipo], e)) {
        window.__roboDataAberto = '';
        disparar(e, ['input', 'change', 'blur', 'focusout']);
        ok = conferido(tipo);
      }
      if (!ok) abriuDropdown = true;
    }
    if (!ok) faltando.push(tipo);
  });
  if (temData || campos.pais) {
    var dataCompleta = temData
      ? (campos.dia && campos.mes && campos.ano &&
         conferido('dia') && conferido('mes') && conferido('ano') &&
         (!campos.pais || conferido('pais')))
      : conferido('pais');
    if (dataCompleta) {
      window.__roboDataAberto = '';
      window.__roboDataTent = {};
      avancar();
      return 'dados';
    }
    // Ainda falta dia/mes/ano: NAO clica em Avancar (era o erro da v1.2).
    // Continua corrigindo sozinho nas proximas rodadas, sem loop de clique.
    return esgotado ? 'aguardando-data' : 'dados-corrigindo';
  }
  if (fezNome) { avancar(); return 'dados'; }
  // 2+3. E-mail inventado + domínio, e clica Avançar sozinho
  var campoEmail = achar(['membername', 'email', 'e-mail', 'usuário', 'usuario', 'username'], ['email']);
  if (campoEmail) {
    if (tem('já está em uso', 'ja esta em uso', 'already taken', 'não está disponível',
            'nao esta disponivel', "isn't available", 'escolha outro endereço',
            'choose another')) {
      return 'email-ocupado';
    }
    if (campoEmail.value !== D.email) setVal(campoEmail, D.email);
    avancar();
    return 'email';
  }
  // 1. Botão criar conta na página inicial
  if (clicar(['criar conta gratuita', 'crie uma conta gratuita', 'criar conta',
              'create account', 'create a free account'])) return 'criar-conta';
  // Qualquer Avançar/Continuar solto (termos, boas-vindas)
  if (avancar()) return 'avancar';
  return 'aguardando-pagina';
  } catch (e) { return 'erro-js'; }
})()
