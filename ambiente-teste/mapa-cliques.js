// Ambiente de teste Robô Hotmail Superior (PC, sem emulador Android aqui).
// Telas fiéis ao print real dele das 20:19 (Gmail celular com menu JA
// aberto: Entrada/Principal/Social/Promoções/Atualizações 1 novas/
// Marcadores, sem 3 tracinhos) -> linha "Equipe de contas da Micr." ->
// e-mail aberto -> linha "Código de segurança:" -> cadastro 6 caixinhas
// rodando o MOTOR REAL do app: assets/recup.js + assets/robo.js.
// Cada clique/estado vira um quadro do mapa. Código fictício, mascarado
// no registro. Não prova o Gmail real no celular dele: prova o motor.
const fs = require('fs');
const path = require('path');
const RAIZ = path.join(__dirname, '..');
const leitor = fs.readFileSync(path.join(RAIZ, 'assets/recup.js'), 'utf8');
const motor = fs.readFileSync(path.join(RAIZ, 'assets/robo.js'), 'utf8');

// ---------- mini-DOM fiel o bastante (árvore, seletores, cliques) ----------
const cliques = [];
let telaAtual = 'principal';
class El {
  constructor(tag, o) {
    o = o || {};
    this.tagName = tag.toUpperCase();
    this.attrs = o.attrs || {};
    this.filhos = o.filhos || [];
    this.texto = o.texto || '';
    this.rect = o.rect || { width: 300, height: 48, left: 40, top: 400 };
    this.type = o.type || (tag === 'input' ? 'text' : '');
    this.name = o.name || ''; this.id = o.id || '';
    this.placeholder = o.placeholder || ''; this.title = o.title || '';
    this.autocomplete = ''; this.maxLength = o.maxLength != null ? o.maxLength : -1;
    this.disabled = false; this.readOnly = false; this.options = null;
    this.selectedIndex = 0; this._v = ''; this.rotulo = o.rotulo || '';
    this.aoClicar = o.aoClicar || null; this.rolou = false; this.eventos = [];
    this.filhos.forEach(f => { f.pai = this; f.parentElement = this; });
  }
  get value() { return this._v; }
  set value(v) { this._v = v; }
  get innerText() {
    return [this.texto].concat(this.filhos.map(f => f.innerText))
      .filter(s => s && s.trim()).join('\n');
  }
  get textContent() { return this.innerText; }
  getAttribute(n) { return this.attrs[n] != null ? this.attrs[n] : null; }
  getBoundingClientRect() { return this.rect; }
  focus() {}
  dispatchEvent(e) { this.eventos.push(e.type); return true; }
  click() {
    cliques.push({ tela: telaAtual, alvo: this.rotulo || this.innerText.slice(0, 60) });
    if (this.aoClicar) this.aoClicar();
  }
  scrollIntoView() { this.rolou = true; cliques.push({ tela: telaAtual, alvo: 'rolou até: ' + (this.rotulo || this.innerText.slice(0, 40)) }); }
  contains(el) { return el === this || this.filhos.some(f => f.contains(el)); }
  todos() { return this.filhos.flatMap(f => [f].concat(f.todos())); }
  querySelectorAll(sel) { return this.todos().filter(e => casa(e, sel)); }
  querySelector(sel) { return this.querySelectorAll(sel)[0] || null; }
}
function casaUm(e, parte) {
  parte = parte.trim();
  const m = parte.match(/^([a-zA-Z][\w-]*)?((?:\[[^\]]+\])*)$/);
  if (!m) return false;
  if (m[1] && e.tagName !== m[1].toUpperCase()) return false;
  const ats = (m[2] || '').match(/\[[^\]]+\]/g) || [];
  return ats.every(a => {
    const mm = a.match(/^\[([\w-]+)(?:=([^\]]+))?\]$/);
    if (!mm) return false;
    const v = e.getAttribute(mm[1]);
    if (v == null) return false;
    return mm[2] == null || String(v) === mm[2].replace(/^["']|["']$/g, '');
  });
}
function casa(e, sel) { return sel.split(',').some(p => casaUm(e, p)); }

class Evento { constructor(t) { this.type = t; } }
global.Event = Evento; global.KeyboardEvent = Evento;
global.HTMLInputElement = El; global.HTMLTextAreaElement = El;
global.HTMLSelectElement = El;
global.getComputedStyle = () => ({ visibility: 'visible', display: 'block' });
global.window = global;
global.innerHeight = 800;
global.scrollBy = () => { cliques.push({ tela: telaAtual, alvo: 'rolou a página' }); };

// ---------- horários do cenário (pedido -> e-mail 1 min depois) ----------
const agora = Date.now();
const pedidoEm = agora - 2 * 60000;
const hhmm = ts => { const d = new Date(ts); return ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2); };
const HORA_EMAIL = hhmm(agora - 60000);
const CODIGO_TESTE = '482910'; // fictício; mascarado em todo registro

// ---------- telas fiéis (print 20:02 / vídeo dele) ----------
function cabecalhoGmail(titulo) {
  return new El('div', { rotulo: 'cabeçalho Gmail', filhos: [
    new El('button', { texto: '☰', rotulo: 'menu 3 tracinhos (☰)',
      attrs: { 'aria-label': 'Menu principal' },
      rect: { width: 48, height: 48, left: 8, top: 590 },
      aoClicar: () => montar('menu') }),
    new El('button', { texto: '↻', rotulo: 'atualizar caixa (↻)',
      attrs: { 'aria-label': 'Atualizar' },
      rect: { width: 48, height: 48, left: 70, top: 590 } }),
    new El('span', { texto: titulo, rotulo: 'título ' + titulo }),
    new El('div', { texto: 'Pesquisar', rotulo: 'pesquisar' })
  ]});
}
function linhaEmail(remetente, assunto, previa, hora, aoClicar) {
  // v2.2 (relato 20:25): linha comum do Gmail celular, SEM papel/link
  // clicavel no assunto, caixinha a esquerda e estrela a direita.
  // Quem abre o e-mail e o clique na LINHA INTEIRA.
  return new El('div', { rotulo: 'linha inteira: ' + remetente,
    rect: { width: 500, height: 118, left: 0, top: 388 }, aoClicar,
    filhos: [
      new El('input', { type: 'checkbox', rotulo: 'caixinha (nunca clicar)',
        rect: { width: 24, height: 24, left: 18, top: 430 } }),
      new El('span', { texto: remetente,
        rect: { width: 260, height: 28, left: 56, top: 400 } }),
      new El('span', { texto: assunto, rotulo: 'assunto sem link: ' + assunto,
        rect: { width: 300, height: 28, left: 56, top: 432 } }),
      new El('span', { texto: previa,
        rect: { width: 300, height: 28, left: 56, top: 464 } }),
      new El('span', { texto: hora,
        rect: { width: 52, height: 28, left: 430, top: 400 } }),
      new El('button', { texto: '☆', rotulo: 'estrela (nunca clicar)',
        attrs: { 'aria-label': 'Estrela' },
        rect: { width: 40, height: 40, left: 452, top: 452 } })
    ]});
}
const telas = {
  principal: () => new El('div', { attrs: { role: 'main' }, filhos: [
    cabecalhoGmail('Principal'),
    linhaEmail('Google', 'Alerta de segurança', 'Novo login no aparelho', hhmm(agora - 3 * 60000)),
    linhaEmail('Loja', 'Promoção da semana', 'Confira as ofertas', hhmm(agora - 30 * 60000))
  ]}),
  menu: () => new El('div', { rotulo: 'menu de categorias aberto (print 20:19)', filhos: [
    new El('div', { texto: 'recuperacao@exemplo.com' }),
    new El('div', { texto: 'Entrada' }),
    ...[
      ['Principal', '99+'], ['Social', '5 novas'],
      ['Promoções', '99+ novas'], ['Atualizações', '1 novas']
    ].map(([nome, selo]) =>
      new El('div', {
        attrs: { role: 'menuitem', 'aria-label': nome + ', ' + selo,
          title: nome + ', ' + selo },
        texto: (nome === 'Atualizações' ? 'ⓘ ' : '') + nome + '\n' + selo,
        rotulo: 'linha do menu aberto: ' + nome + ' ' + selo,
        aoClicar: nome === 'Atualizações' ? () => montar('atualizacoes') : null
      })),
    new El('div', { texto: 'Marcadores' })
  ]}),
  atualizacoes: () => new El('div', { attrs: { role: 'main' }, filhos: [
    cabecalhoGmail('Atualizações'),
    linhaEmail('Equipe de contas da Micr.',
      'Código de segurança da conta Microsoft pessoal',
      'Conta Microsoft Código de segurança Use o código …', HORA_EMAIL,
      () => montar('email-aberto')),
    linhaEmail('Google', 'Alerta de segurança', 'Novo login no aparelho', hhmm(agora - 3 * 60000))
  ]}),
  'email-aberto': () => new El('div', { attrs: { role: 'main' }, filhos: [
    new El('div', { attrs: { role: 'document' }, filhos: [
      new El('div', { texto: 'Código de segurança da conta Microsoft pessoal' }),
      new El('div', { texto: 'Equipe de contas da Microsoft\naccount-security-noreply@accountprotection.microsoft.com\n' + HORA_EMAIL }),
      new El('div', { rotulo: 'corpo do e-mail', filhos: [
        new El('p', { texto: 'Conta Microsoft' }),
        new El('p', { texto: 'Código de segurança' }),
        new El('p', { rotulo: 'linha Código de segurança: ••••••',
          texto: 'Use o código a seguir para a conta Microsoft pessoal.\nCódigo de segurança: ' + CODIGO_TESTE }),
        new El('p', { texto: 'Se você não pediu este código, ignore este e-mail.' })
      ]})
    ]})
  ]}),
  cadastro: () => null // montada à parte (6 caixinhas)
};
let raiz = null;
function montar(nome) {
  telaAtual = nome;
  raiz = telas[nome]();
  global.document = {
    body: raiz, readyState: 'complete', documentElement: { scrollTop: 0 },
    querySelectorAll: sel => raiz.querySelectorAll(sel),
    querySelector: sel => raiz.querySelector(sel),
    getElementById: () => null
  };
  global.location = { href: 'https://mail.google.com/mail/u/0/#inbox' };
}
function rodarLeitor() {
  return eval(leitor
    .replaceAll('__EVITAR__', JSON.stringify(''))
    .replaceAll('__PEDIDO_EM__', String(pedidoEm))
    .replaceAll('__BUSCAR__', 'true'));
}

// ---------- execução: motor real, rodada a rodada (igual ao app) ----------
const quadros = [];
function quadro(tela, estado, nota) {
  quadros.push({ tela, estado: String(estado).replace(/\d{6}/, '••••••'), nota,
    cliques: cliques.splice(0) });
}
montar('menu');
quadro('menu', '(print 20:19, antes da rodada)',
  'Menu de categorias já aberto, sem 3 tracinhos: Entrada, Principal 99+, Social, Promoções, Atualizações 1 novas, Marcadores');
global.__recupMenuTentativas = 99; // tentativas antigas não barram a linha visível
let estado = rodarLeitor();
quadro(telaAtual, estado, 'robô reconheceu o menu aberto e clicou na linha Atualizações 1 novas visível');
estado = rodarLeitor();
quadro(telaAtual, estado, 'robô achou a linha sem link "Equipe de contas da Micr." das ' + HORA_EMAIL + ' e clicou na linha inteira para entrar, sem caixinha/estrela');
estado = rodarLeitor();
const pegou = /^codigo:\d{6}\|/.test(estado);
quadro(telaAtual, estado, pegou
  ? 'robô rolou até a linha "Código de segurança: ••••••", pegou o código das ' + HORA_EMAIL + ' e parou de procurar'
  : 'FALHA: não pegou o código do e-mail aberto');
const codigoPego = pegou ? estado.split(':')[1].split('|')[0] : '';

// ---------- volta ao cadastro: robo.js preenche as 6 caixinhas ----------
const caixas = Array.from({ length: 6 }, (_, i) =>
  new El('input', { type: 'text', maxLength: 1, rotulo: 'caixinha ' + (i + 1) }));
const btnVerificar = new El('button', { texto: 'Verificar', rotulo: 'botão Verificar' });
raiz = new El('div', { filhos: [
  new El('div', { texto: 'Insira seu código\nInsira o código que enviamos para o e-mail de recuperação.' }),
  ...caixas, btnVerificar
]});
telaAtual = 'cadastro';
global.document = { body: raiz, readyState: 'complete',
  querySelectorAll: sel => raiz.querySelectorAll(sel),
  querySelector: sel => raiz.querySelector(sel), getElementById: () => null };
global.location = { href: 'https://signup.live.com/signup' };
delete global.__roboUltimaRodada;
const estadoCadastro = eval(motor
  .replace('__EMAIL__', JSON.stringify('crystian.teste99999@hotmail.com'))
  .replace('__SENHA__', JSON.stringify('SenhaTeste!123'))
  .replace('__NOME__', JSON.stringify('Crystian'))
  .replace('__SOBRENOME__', JSON.stringify('Teste'))
  .replace('__DIA__', JSON.stringify('15')).replace('__MES__', JSON.stringify('01'))
  .replace('__ANO__', JSON.stringify('1985'))
  .replace('__RECUP__', JSON.stringify('recuperacao@exemplo.com'))
  .replace('__CODIGO__', JSON.stringify(codigoPego)));
const caixasOk = caixas.every(c => c.value.length === 1);
quadro('cadastro', estadoCadastro,
  'voltou ao cadastro: 6 caixinhas preenchidas (' + (caixasOk ? '••••••' : 'FALHA') +
  ') e clicou Verificar: ' + (btnVerificar.eventos.length || cliques.length ? 'sim' : 'ver cliques'));

const clicouAtualizacoes = quadros.some(q => q.cliques.some(c => c.alvo === 'linha do menu aberto: Atualizações 1 novas'));
const clicouLinhaInteira = quadros.some(q => q.cliques.some(c => c.alvo === 'linha inteira: Equipe de contas da Micr.'));
const naoClicouControles = !quadros.some(q => q.cliques.some(c =>
  c.alvo === 'caixinha (nunca clicar)' || c.alvo === 'estrela (nunca clicar)'));
const sucesso = clicouAtualizacoes && clicouLinhaInteira && naoClicouControles && pegou && caixasOk && estadoCadastro === 'codigo';
const mapa = { sucesso, horaEmail: HORA_EMAIL, quadros };
fs.writeFileSync(path.join(__dirname, 'mapa-cliques.json'), JSON.stringify(mapa, null, 2));
quadros.forEach((q, i) => {
  console.log((i + 1) + '. [' + q.tela + '] estado=' + q.estado + ' — ' + q.nota);
  q.cliques.forEach(c => console.log('   clique: ' + c.alvo + ' (tela ' + c.tela + ')'));
});
console.log(sucesso
  ? '\n✅ MAPA COMPLETO: menu aberto -> Atualizações -> linha inteira sem link do e-mail Microsoft -> código -> 6 caixinhas'
  : '\n❌ MAPA QUEBROU — corrigir o app e rodar de novo');
process.exit(sucesso ? 0 : 1);
