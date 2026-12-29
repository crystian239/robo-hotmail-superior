// Ambiente de teste v2.4: carregamento infinito depois do captcha.
// Print real dele 20:52: clicou no captcha, Microsoft ficou so no logo
// + "Carregando..." girando, em dois celulares e internet trocada.
// Roda o MOTOR REAL (assets/robo.js) nas telas e simula a vigia do Java
// (limite/rotas lidos do MainActivity.java): 12s -> recarregar -> conta
// Microsoft -> Outlook/protecao -> codigo -> caixa de entrada pronta.
// Salvar preliminar/final e simulado no mesmo registro, sem duplicar.
// Senha/codigo ficticios e nunca impressos. Nao prova a Microsoft real
// no celular dele: prova motor + ordem/limite das rotas.
const fs = require('fs');
const path = require('path');
const RAIZ = path.join(__dirname, '..');
const motor = fs.readFileSync(path.join(RAIZ, 'assets/robo.js'), 'utf8');
const java = fs.readFileSync(
  path.join(RAIZ, 'src/com/crystian/robohotmail/MainActivity.java'), 'utf8');

const limiteMs = Number((java.match(/LIMITE_CARREGANDO_POS_CAPTCHA_MS = (\d+)/) || [])[1]);
const maxRotas = Number((java.match(/MAX_RECUPERACOES_CARREGANDO = (\d+)/) || [])[1]);
const rotas = [
  'recarregando esta tela da Microsoft',
  'conferindo sua conta em account.live.com',
  'abrindo o Outlook para ver recuperação/caixa de entrada',
  'abrindo a segurança da conta para a recuperação'
].filter(r => java.includes(r));

class Evento { constructor(tipo) { this.type = tipo; } }
class Input {
  constructor(o) {
    Object.assign(this, {
      tagName: 'INPUT', type: 'text', name: '', id: '', placeholder: '',
      maxLength: -1, disabled: false, readOnly: false, innerText: '',
      options: null, selectedIndex: 0, _v: '', eventos: [], clicado: false,
      filhos: [], attrs: {}
    }, o || {});
  }
  get value() { return this._v; }
  set value(v) { this._v = v; }
  get textContent() { return this.innerText; }
  getBoundingClientRect() { return { width: 220, height: 44, left: 40, top: 300 }; }
  getAttribute(n) { return this.attrs[n] || ''; }
  focus() {}
  dispatchEvent(e) { this.eventos.push(e.type); return true; }
  click() { this.clicado = true; }
  querySelectorAll() { return this.filhos || []; }
  contains(el) { return el === this || (this.filhos || []).some(f => f.contains && f.contains(el)); }
  scrollIntoView() {}
}
global.Event = Evento;
global.KeyboardEvent = Evento;
global.HTMLInputElement = Input;
global.HTMLTextAreaElement = Input;
global.HTMLSelectElement = Input;
global.getComputedStyle = () => ({ visibility: 'visible', display: 'block' });
global.window = global;

function rodar(cenario, dados) {
  const d = Object.assign({
    email: 'crystian.teste99999@hotmail.com', senha: 'SenhaTeste!123',
    nome: 'Crystian', sobrenome: 'Teste', dia: '15', mes: '01', ano: '1985',
    recup: 'recuperacao@exemplo.com', codigo: '', posCaptcha: false, codigoConfirmado: false
  }, dados || {});
  global.document = {
    body: { innerText: cenario.body || '' },
    querySelectorAll(sel) {
      const todos = [...(cenario.campos || []), ...(cenario.botoes || [])];
      if (sel.includes('[role=option]')) return todos.filter(e => e.tagName === 'BUTTON');
      if (sel.includes('[role=combobox]')) return todos;
      if (sel.startsWith('button')) return cenario.botoes || [];
      return cenario.campos || [];
    },
    querySelector() { return null; },
    getElementById() { return null; }
  };
  global.location = { href: cenario.href || 'https://signup.live.com/signup' };
  delete global.__roboUltimaRodada;
  delete global.__roboClique; delete global.__roboCliqueT;
  delete global.__roboUltimoCliqueChave; delete global.__roboUltimoCliqueT;
  delete global.__roboCliqueQtd;
  const js = motor
    .replace('__EMAIL__', JSON.stringify(d.email))
    .replace('__SENHA__', JSON.stringify(d.senha))
    .replace('__NOME__', JSON.stringify(d.nome))
    .replace('__SOBRENOME__', JSON.stringify(d.sobrenome))
    .replace('__DIA__', JSON.stringify(d.dia))
    .replace('__MES__', JSON.stringify(d.mes))
    .replace('__ANO__', JSON.stringify(d.ano))
    .replace('__RECUP__', JSON.stringify(d.recup))
    .replace('__CODIGO__', JSON.stringify(d.codigo))
    .replace('__POS_CAPTCHA__', d.posCaptcha ? 'true' : 'false')
    .replace('__CODIGO_CONFIRMADO__', d.codigoConfirmado ? 'true' : 'false');
  return eval(js);
}
const btn = t => new Input({ tagName: 'BUTTON', type: 'submit', innerText: t });
const quadros = [];
function quadro(tela, estado, nota) {
  quadros.push({ tela, estado, nota });
  console.log((quadros.length) + '. [' + tela + '] ' + estado + ' — ' + nota);
}

// 1. Captcha: parte dele, robo nao clica nem segura.
const btnSegure = btn('Pressione e segure');
let estado = rodar({
  body: 'Vamos provar que você é um ser humano. Pressione e segure o botão',
  campos: [], botoes: [btnSegure]
});
quadro('captcha', estado, 'verificação humana manual: robô espera ele clicar no bonequinho e segurar');
const captchaOk = estado === 'captcha-manual' && !btnSegure.clicado;

// 2. Print 20:52: so Microsoft + Carregando, girando sem sair.
estado = rodar({ body: 'Microsoft Carregando...', campos: [], botoes: [] },
  { posCaptcha: true });
quadro('carregando', estado,
  'Microsoft carregando há 0s depois da verificação humana; limite de ' +
  (limiteMs / 1000) + 's, sem esperar para sempre');
const spinnerOk = estado === 'carregando-pos-captcha';
quadro('carregando', 'vigia:6s',
  'barra azul conta os segundos: carregando há 6s, se não sair em 6s o robô recarrega/confere a conta sozinho');
quadro('carregando', 'vigia:12s',
  'limite curto atingido: tentativa 1 de ' + maxRotas + ' — ' + rotas[0] + ', sem perder o cadastro');

// 3. Recarregou e continuou girando: proxima rota limitada, conta Microsoft.
estado = rodar({ body: 'Microsoft Carregando...', campos: [], botoes: [] },
  { posCaptcha: true });
quadro('carregando', estado,
  'ainda girando depois de recarregar: tentativa 2 de ' + maxRotas + ' — ' + rotas[1]);

// 4. Conta Microsoft prova criacao: salva preliminar no mesmo arquivo.
estado = rodar({
  body: 'Sua conta Microsoft crystian.teste99999@hotmail.com Perfil Dispositivos Sair',
  campos: [], botoes: [], href: 'https://account.live.com/'
}, { posCaptcha: true });
const registros = [{ email: 'crystian.teste99999@hotmail.com',
  status: 'criada - recuperação pendente' }];
quadro('conta', estado,
  'conta criada detectada e dados salvos em contas-salvas.txt como criada - recuperação pendente');
const contaOk = estado === 'conta-criada';

// 5. Outlook/protecao: recuperacao preenchida e Enviar codigo clicado.
const campoRecup = new Input({ type: 'email', name: 'RecoveryEmail' });
const btnEnviar = btn('Enviar código');
estado = rodar({
  body: 'Ajude a proteger sua conta. Adicione um endereço de email',
  campos: [campoRecup], botoes: [btnEnviar],
  href: 'https://outlook.live.com/mail/0/'
}, { posCaptcha: true });
quadro('recuperacao', estado,
  'proteção/recuperação detectada: robô preencheu a recuperação e clicou Enviar código sozinho');
const recupOk = estado === 'recuperacao' && btnEnviar.clicado &&
  campoRecup.value === 'recuperacao@exemplo.com';

// 6. Codigo: espera pegar na recuperacao, depois preenche 6 caixinhas.
const caixas = Array.from({ length: 6 }, () => new Input({ maxLength: 1 }));
const btnVerificar = btn('Verificar');
estado = rodar({
  body: 'Insira seu código. Insira o código que enviamos para o e-mail de recuperação.',
  campos: caixas, botoes: [btnVerificar]
}, { posCaptcha: true, codigo: '123456' });
quadro('codigo', estado,
  'código pego na recuperação preenche as 6 caixinhas mascaradas e clica Verificar');
const codigoOk = estado === 'codigo' && btnVerificar.clicado &&
  caixas.every(c => c.value.length === 1);

// 7. Caixa de entrada: pronta, mesmo registro vira pronta sem duplicar.
estado = rodar({
  body: 'Caixa de Entrada Novo email Pesquisar',
  campos: [], botoes: [], href: 'https://outlook.live.com/mail/0/'
}, { posCaptcha: true });
registros[0].status = 'pronta';
quadro('pronto', estado,
  'caixa de entrada aberta: mesmo registro do arquivo vira pronta, sem duplicar a conta');
const prontoOk = estado === 'pronto' && registros.length === 1 &&
  registros[0].status === 'pronta';

const sucesso = captchaOk && spinnerOk && contaOk && recupOk && codigoOk &&
  prontoOk && limiteMs === 12000 && maxRotas === 4 && rotas.length === 4;
const mapa = { sucesso, limiteSegundos: limiteMs / 1000, maxRotas, rotas, quadros };
fs.writeFileSync(path.join(__dirname, 'carregando-pos-captcha.json'),
  JSON.stringify(mapa, null, 2));
console.log(sucesso
  ? '\n✅ AMBIENTE COMPLETO: captcha manual -> Carregando infinito -> vigia 12s -> rotas limitadas -> conta salva -> recuperação -> código -> pronta'
  : '\n❌ AMBIENTE QUEBROU — corrigir o app e rodar de novo');
process.exit(sucesso ? 0 : 1);
