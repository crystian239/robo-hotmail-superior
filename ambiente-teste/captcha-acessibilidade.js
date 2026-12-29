// Ambiente de teste v2.7: captcha numerado + comando simulado.
// Roda o acessibilidade.js real contra uma tela falsa fiel ao print:
// bonequinho cinza a esquerda, Pressione e segure, links da pagina.
// Prova principal: mapear/localizar NAO clica; so o modo clicar, chamado
// pelo Java depois do numero falado + confirmacao, toca no elemento.
const fs = require('fs');
const path = require('path');
const motor = fs.readFileSync(path.join(__dirname, '..', 'assets', 'acessibilidade.js'), 'utf8');

class Evento { constructor(tipo) { this.type = tipo; } }
global.Event = Evento;
global.getComputedStyle = () => ({ visibility: 'visible', display: 'block' });
global.window = global;
global.innerWidth = 412;
global.innerHeight = 760;
const ouvintes = {};
global.addEventListener = (tipo, fn) => { ouvintes[tipo] = fn; };

class El {
  constructor(o) {
    Object.assign(this, {
      tagName: 'BUTTON', type: 'button', innerText: '', textContent: '',
      value: '', placeholder: '', title: '', name: '', id: '', className: '',
      disabled: false, attrs: {}, style: {}, eventos: [], clicado: false,
      rect: { left: 0, top: 0, width: 80, height: 48 }
    }, o);
    this.textContent = this.textContent || this.innerText;
  }
  getBoundingClientRect() {
    return Object.assign({}, this.rect, {
      right: this.rect.left + this.rect.width,
      bottom: this.rect.top + this.rect.height
    });
  }
  getAttribute(n) { return this.attrs[n] || ''; }
  setAttribute(n, v) { this.attrs[n] = v; }
  focus() { this.focado = true; }
  dispatchEvent(e) { this.eventos.push(e.type); return true; }
  click() { this.clicado = true; }
  scrollIntoView() { this.rolou = true; }
  remove() { this.removido = true; }
}

const boneco = new El({
  innerText: '', attrs: { 'aria-label': 'Acessibilidade' },
  rect: { left: 58, top: 610, width: 62, height: 62 }
});
const segure = new El({
  innerText: 'Pressione e segure',
  rect: { left: 132, top: 610, width: 230, height: 62 }
});
const ajuda = new El({
  tagName: 'A', innerText: 'Ajuda e comentários',
  rect: { left: 30, top: 700, width: 150, height: 32 }
});
const termos = new El({
  tagName: 'A', innerText: 'Termos de uso',
  rect: { left: 210, top: 700, width: 120, height: 32 }
});
const wrapperSegure = new El({
  tagName: 'DIV', innerText: 'Pressione e segure o botão',
  rect: { left: 40, top: 590, width: 340, height: 110 }
});
const acessLonge = new El({
  innerText: '', attrs: { 'aria-label': 'Acessibilidade' },
  rect: { left: 20, top: 120, width: 62, height: 62 }
});
const elementos = [wrapperSegure, acessLonge, boneco, segure, ajuda, termos];
let selos = [];

global.document = {
  body: {
    appendChild(el) { selos.push(el); }
  },
  createElement() {
    return new El({ tagName: 'DIV', type: '', rect: { left: 0, top: 0, width: 38, height: 38 } });
  },
  querySelectorAll(sel) {
    if (sel === '.robo-acess-selo') return selos.filter(s => !s.removido);
    return elementos;
  }
};

function rodar(modo, numero, segurarMs) {
  const js = motor
    .replace('__MODO__', JSON.stringify(modo))
    .replace('__NUMERO__', String(numero || 0))
    .replace('__SEGURAR_MS__', String(segurarMs == null ? 3500 : segurarMs));
  return eval(js);
}

let passou = 0, falhou = 0;
function confere(nome, cond) {
  if (cond) { passou++; console.log('✅ ' + nome); }
  else { falhou++; console.log('❌ ' + nome); }
}

async function principal() {
  // 1. Mapear: numera e desenha selos, sem clicar em nada.
  const mapa = JSON.parse(rodar('mapear', 0));
  confere('mapear: achou bonequinho e Pressione e segure',
    mapa.ok && mapa.temBonequinho && mapa.temSegure);
  confere('mapear: numero 1 bonequinho, 2 segure, extras 11+',
    mapa.elementos.map(e => e.numero).join(',') === '1,2,11,12,13,14' &&
    mapa.elementos[0].rotulo.includes('Bonequinho') &&
    mapa.elementos[1].rotulo.includes('Pressione e segure'));
  confere('mapear: selos grandes desenhados 1, 2 e extras',
    selos.length === 6 && selos.map(s => s.textContent).join(',') === '1,2,11,12,13,14' &&
    selos[0].style.width === '34px' && selos[0].style.pointerEvents === 'none');
  confere('mapear: NENHUM clique automatico',
    elementos.every(e => !e.clicado && e.eventos.length === 0));

  const selo1 = selos.find(s => s.textContent === '1');
  const selo2 = selos.find(s => s.textContent === '2');
  confere('selo 1 exatamente no centro do bonequinho',
    selo1.style.left === '89px' && selo1.style.top === '641px' &&
    selo1.style.transform === 'translate(-50%, -50%)' &&
    selo1.style.boxSizing === 'border-box');
  confere('selo 2 exatamente no centro do botao oval',
    selo2.style.left === '247px' && selo2.style.top === '641px' &&
    selo2.style.transform === 'translate(-50%, -50%)');
  confere('distratores: wrapper maior e acessibilidade longe nao viram 1/2',
    !wrapperSegure.clicado && !acessLonge.clicado);

  // Rolagem/redimensionar: elementos mudam de lugar e selos acompanham.
  boneco.rect.top -= 90; segure.rect.top -= 90;
  boneco.rect.left -= 18; segure.rect.left -= 18; segure.rect.width = 210;
  ouvintes.scroll();
  confere('rolagem/redimensionar: selos 1 e 2 acompanham os centros reais',
    selo1.style.left === '71px' && selo1.style.top === '551px' &&
    selo2.style.left === '219px' && selo2.style.top === '551px');
  ouvintes.resize();
  confere('resize: selos continuam centrados sem clicar',
    selo1.style.left === '71px' && selo2.style.left === '219px' &&
    elementos.every(e => !e.clicado && e.eventos.length === 0));
  // Volta a posicao da imagem de referencia para os cliques abaixo.
  boneco.rect.top += 90; segure.rect.top += 90;
  boneco.rect.left += 18; segure.rect.left += 18; segure.rect.width = 230;
  ouvintes.scroll();

  // 2. Localizar numero falado: so devolve centro, ainda sem clicar.
  const local1 = JSON.parse(rodar('localizar', 1));
  confere('localizar 1: centro do bonequinho para o toque nativo',
    local1.ok && local1.numero === 1 && local1.x === 89 && local1.y === 641);
  confere('localizar: continua sem clicar', !boneco.clicado && boneco.eventos.length === 0);
  const local2 = JSON.parse(rodar('localizar', 2));
  confere('localizar 2: clique cai no centro real do botao, nao no selo deslocado',
    local2.ok && local2.x === 247 && local2.y === 641 &&
    selo2.style.left === local2.x + 'px' && selo2.style.top === local2.y + 'px');

  // 3. Comando simulado: ele falou "um" e confirmou -> Java chama clicar 1.
  const clique1 = rodar('clicar', 1);
  confere('comando confirmado numero 1: clicou so no bonequinho',
    clique1 === 'clicado' && boneco.clicado && !segure.clicado &&
    boneco.eventos.includes('pointerdown') && boneco.eventos.includes('pointerup'));

  // 4. Numero 2: segura pelo tempo combinado, nao e clique instantaneo.
  const clique2 = rodar('clicar', 2, 25);
  confere('comando confirmado numero 2: comecou a segurar',
    clique2 === 'segurando' && segure.eventos.includes('pointerdown') && !segure.clicado);
  await new Promise(r => setTimeout(r, 60));
  confere('numero 2: soltou e clicou depois de segurar',
    segure.clicado && segure.eventos.includes('pointerup'));

  // 5. Numero inexistente nao clica em nada novo.
  ajuda.clicado = false; termos.clicado = false;
  const local99 = JSON.parse(rodar('localizar', 99));
  confere('numero inexistente: nao acha e nao clica',
    !local99.ok && !ajuda.clicado && !termos.clicado);

  // 6. v2.7: abrir/fechar/recolher a lista (painel nativo SOBREPOSTO)
  // nao empurra a pagina: os retangulos nao mudam, o remapeamento
  // redesenha os selos e 1/2 continuam nos centros exatos, sem clicar.
  boneco.clicado = false; segure.clicado = false;
  boneco.eventos = []; segure.eventos = [];
  const selosAtivos = () => selos.filter(x => !x.removido);
  rodar('mapear', 0); // lista abriu
  let ativo1 = selosAtivos().find(x => x.textContent === '1');
  let ativo2 = selosAtivos().find(x => x.textContent === '2');
  confere('v2.7 lista aberta: selos 1/2 nao saem do lugar',
    ativo1.style.left === '89px' && ativo1.style.top === '641px' &&
    ativo2.style.left === '247px' && ativo2.style.top === '641px' &&
    !boneco.clicado && !segure.clicado);
  rodar('mapear', 0); // lista recolheu/fechou e remapeou de novo
  ativo1 = selosAtivos().find(x => x.textContent === '1');
  ativo2 = selosAtivos().find(x => x.textContent === '2');
  confere('v2.7 lista recolhida/fechada: selos 1/2 continuam centrados',
    ativo1.style.left === '89px' && ativo1.style.top === '641px' &&
    ativo2.style.left === '247px' && ativo2.style.top === '641px' &&
    boneco.eventos.length === 0 && segure.eventos.length === 0);
  // Timer de reposicionamento renasce apos remapear: elemento anda sem
  // scroll/resize e o selo acompanha sozinho.
  boneco.rect.top -= 40; segure.rect.top -= 40;
  await new Promise(r => setTimeout(r, 320));
  confere('v2.7 timer renascido: selos acompanham sem scroll/resize',
    ativo1.style.top === '601px' && ativo2.style.top === '601px');
  boneco.rect.top += 40; segure.rect.top += 40;
  await new Promise(r => setTimeout(r, 320));
  confere('v2.7 volta ao lugar: selos de novo nos centros da referencia',
    ativo1.style.left === '89px' && ativo1.style.top === '641px' &&
    ativo2.style.left === '247px' && ativo2.style.top === '641px');

  // 7. Limpar ao sair do captcha remove os selos.
  const limpo = rodar('limpar', 0);
  confere('limpar: selos removidos ao sair do captcha',
    limpo === 'limpo' && selos.every(s => s.removido));

  const resultado = {
    versao: '2.7',
    ambiente: 'PC, tela falsa fiel ao print + acessibilidade.js real',
    mapa: mapa.elementos,
    comandoSimulado: 'falou um -> confirmou -> clicou numero 1; depois numero 2 segurado',
    painel: 'sobreposto compacto recolhivel: abrir/fechar/recolher nao empurra a pagina nem desloca selos 1/2',
    passou, falhou,
    prova: 'mapear/localizar nao clicam; clique so no modo chamado apos numero + confirmacao',
    naoProva: 'reconhecimento de voz, TTS e toque no captcha real so o celular dele prova'
  };
  fs.writeFileSync(path.join(__dirname, 'captcha-acessibilidade.json'),
    JSON.stringify(resultado, null, 2) + '\n');
  console.log('\nResultado ambiente captcha acessibilidade: ' + passou + ' passaram, ' + falhou + ' falharam');
  process.exit(falhou ? 1 : 0);
}

principal();
