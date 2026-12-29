// Teste simulado de cliques do Robô Hotmail Superior v2.8
// Roda o motor real (assets/robo.js) contra telas falsas de cada etapa
// da Microsoft e confere: preencheu? clicou em Avançar sozinho?
const fs = require('fs');
const motor = fs.readFileSync(__dirname + '/assets/robo.js', 'utf8');

class Evento { constructor(tipo) { this.type = tipo; } }
class Input {
  constructor(o) { Object.assign(this, { tagName: 'INPUT', type: 'text', name: '', id: '', placeholder: '', maxLength: -1, disabled: false, innerText: '', options: null, selectedIndex: 0, parentElement: null, _v: '', eventos: [], clicado: false, filhos: [], rolou: false }, o); }
  get value() {
    if (this.tagName === 'SELECT' && this.options) {
      const o = this.options[this.selectedIndex];
      return o ? o.value : '';
    }
    return this._v;
  }
  set value(v) {
    this._v = v;
    if (this.tagName === 'SELECT' && this.options) {
      const i = this.options.findIndex(o => String(o.value) === String(v));
      if (i >= 0) this.selectedIndex = i;
    }
  }
  getBoundingClientRect() { return this.rect || { width: 200, height: 40, left: 100, top: 300 }; }
  getAttribute(n) {
    if (n === 'aria-label') return this.aria || (this.attrs && this.attrs[n]) || '';
    return (this.attrs && this.attrs[n]) || '';
  }
  focus() {}
  dispatchEvent(e) { this.eventos.push(e.type); return true; }
  click() { this.clicado = true; if (this.aoClicar) this.aoClicar(); }
  querySelectorAll() { return this.filhos || []; }
  contains(el) {
    if (el === this) return true;
    return (this.filhos || []).some(f => f === el || (f.contains && f.contains(el)));
  }
  scrollIntoView() { this.rolou = true; }
}
global.Event = Evento;
global.KeyboardEvent = Evento;
global.HTMLInputElement = Input;
global.HTMLTextAreaElement = Input;
class SelectMock { get value() { return this._v; } set value(v) { this._v = v; } }
global.HTMLSelectElement = SelectMock;
global.getComputedStyle = () => ({ visibility: 'visible', display: 'block' });
global.window = global;

function rodar(cenario, dados) {
  const d = Object.assign({
    email: 'crystian.teste99999@hotmail.com', senha: 'SenhaTeste!123', nome: 'Crystian',
    sobrenome: 'Teste', dia: '15', mes: '01', ano: '1985',
    recup: 'recuperacao@exemplo.com', codigo: '123456', posCaptcha: false, codigoConfirmado: false
  }, dados || {});
  global.document = {
    body: { innerText: cenario.body || '' },
    querySelectorAll(sel) {
      const todos = [...(cenario.campos || []), ...(cenario.botoes || []), ...(cenario.opcoes || [])];
      if (sel.includes('[role=option]')) return todos.filter(e =>
        ['option', 'menuitem', 'button'].includes(e.attrs && e.attrs.role) ||
        e.tagName === 'LI' || e.tagName === 'BUTTON' ||
        (e.attrs && e.attrs['data-value'] !== undefined));
      if (sel.includes('[role=combobox]')) return todos;
      if (sel.startsWith('button')) return cenario.botoes || [];
      if (sel === 'iframe') return cenario.iframes || [];
      return cenario.campos || [];
    },
    querySelector() { return null; },
    getElementById(id) {
      return [...(cenario.campos || []), ...(cenario.botoes || [])].find(e => e.id === id) || null;
    }
  };
  global.location = { href: cenario.href || 'https://signup.live.com/signup' };
  delete global.__roboClique; delete global.__roboCliqueT;
  delete global.__roboUltimoCliqueChave; delete global.__roboUltimoCliqueT;
  delete global.__roboCliqueQtd; delete global.__roboRecupValor;
  delete global.__roboRecupTentado; delete global.__roboCodigoValor;
  delete global.__roboCodigoTentado;
  if (!cenario.manterTrava) delete global.__roboUltimaRodada;
  if (!cenario.manterDados) {
    delete global.__roboDataAberto; delete global.__roboDataAbertoT; delete global.__roboDataTent;
    delete global.__roboCampo_pais; delete global.__roboCampo_dia;
    delete global.__roboCampo_mes; delete global.__roboCampo_ano;
  }
  if (cenario.antes) cenario.antes();
  let js = motor
    .replace('__EMAIL__', JSON.stringify(d.email)).replace('__SENHA__', JSON.stringify(d.senha))
    .replace('__NOME__', JSON.stringify(d.nome)).replace('__SOBRENOME__', JSON.stringify(d.sobrenome))
    .replace('__DIA__', JSON.stringify(d.dia)).replace('__MES__', JSON.stringify(d.mes))
    .replace('__ANO__', JSON.stringify(d.ano)).replace('__RECUP__', JSON.stringify(d.recup))
    .replace('__CODIGO__', JSON.stringify(d.codigo))
    .replace('__POS_CAPTCHA__', d.posCaptcha ? 'true' : 'false')
    .replace('__CODIGO_CONFIRMADO__', d.codigoConfirmado ? 'true' : 'false');
  return eval(js);
}
const btn = t => new Input({ tagName: 'BUTTON', type: 'submit', innerText: t });
let passou = 0, falhou = 0;
function confere(nome, cond) {
  if (cond) { passou++; console.log('✅ ' + nome); }
  else { falhou++; console.log('❌ ' + nome); }
}

// 1. Tela e-mail (a do print): preenche e CLICA Avançar sozinho
let campoEmail = new Input({ type: 'email', name: 'MemberName', placeholder: 'Email' });
let btnAvancar = btn('Avançar');
let estado = rodar({ body: 'Crie sua conta da Microsoft Insira seu endereço de email.', campos: [campoEmail], botoes: [btnAvancar] });
confere('e-mail: estado email', estado === 'email');
confere('e-mail: preenchido inteiro', campoEmail.value === 'crystian.teste99999@hotmail.com');
confere('e-mail: clicou Avançar sozinho', btnAvancar.clicado === true);

// 2. Usuário já existe -> avisa para gerar outro
estado = rodar({ body: 'Esse endereço já está em uso. Escolha outro.', campos: [new Input({ type: 'email', name: 'MemberName' })], botoes: [btn('Avançar')] });
confere('e-mail ocupado: detecta', estado === 'email-ocupado');

// 3. Senha definida no app: preenche e clica; sem senha: espera ele digitar
let campoSenha = new Input({ type: 'password', name: 'Password' });
let btnSenha = btn('Avançar');
estado = rodar({ body: 'Criar a sua senha', campos: [campoSenha], botoes: [btnSenha] });
confere('senha: preencheu e clicou', estado === 'senha' && campoSenha.value === 'SenhaTeste!123' && btnSenha.clicado);
let btnSenha2 = btn('Avançar');
estado = rodar({ body: 'Criar a sua senha', campos: [new Input({ type: 'password' })], botoes: [btnSenha2] }, { senha: '' });
confere('senha vazia: espera ele digitar, não clica', estado === 'aguardando-senha' && !btnSenha2.clicado);

// 4. Nome + país Brasil + data: preenche tudo e clica
let primeiro = new Input({ name: 'FirstName', placeholder: 'Nome' });
let ultimo = new Input({ name: 'LastName', placeholder: 'Sobrenome' });
let pais = new Input({ tagName: 'SELECT', name: 'Country', options: [{ text: 'Estados Unidos', value: 'US' }, { text: 'Brasil', value: 'BR' }] });
let dia = new Input({ tagName: 'SELECT', name: 'BirthDay', options: [{ text: '14', value: '14' }, { text: '15', value: '15' }] });
let mes = new Input({ tagName: 'SELECT', name: 'BirthMonth', options: [{ text: 'janeiro', value: '1' }, { text: 'fevereiro', value: '2' }] });
let ano = new Input({ tagName: 'SELECT', name: 'BirthYear', options: [{ text: '1985', value: '1985' }, { text: '1990', value: '1990' }] });
let btnDados = btn('Avançar');
estado = rodar({ body: 'Qual é o seu nome? Data de nascimento', campos: [primeiro, ultimo, pais, dia, mes, ano], botoes: [btnDados] });
confere('dados: estado dados', estado === 'dados');
confere('dados: nome e sobrenome', primeiro.value === 'Crystian' && ultimo.value === 'Teste');
confere('dados: Brasil selecionado', pais.selectedIndex === 1);
confere('dados: dia/mês/ano selecionados', dia.selectedIndex === 1 && mes.selectedIndex === 0 && ano.selectedIndex === 0);
confere('dados: clicou Avançar sozinho', btnDados.clicado === true);

// 5. Verificação humana: parte DELE, robô não automatiza nem toca no botão
let btnSegure = btn('Pressione e segure');
estado = rodar({ body: 'Vamos provar que você é um ser humano. Pressione e segure o botão', campos: [], botoes: [btnSegure] });
confere('verificação humana: robô espera ele, sem clicar/segurar',
  estado === 'captcha-manual' && !btnSegure.clicado && btnSegure.eventos.length === 0);

// 6. Recuperação: preenche e clica
let campoRecup = new Input({ type: 'email', name: 'RecoveryEmail', placeholder: 'Email de recuperação' });
let btnRecup = btn('Avançar');
estado = rodar({ body: 'Ajude a proteger sua conta. Adicione um endereço de email', campos: [campoRecup], botoes: [btnRecup] });
confere('recuperação: preencheu e clicou', estado === 'recuperacao' && campoRecup.value === 'recuperacao@exemplo.com' && btnRecup.clicado);

// 7. Código: 6 caixinhas preenchidas e clique; sem código: espera
let caixas = '123456'.split('').map(() => new Input({ type: 'text', maxLength: 1 }));
let btnCodigo = btn('Verificar');
estado = rodar({ body: 'Insira o código que enviamos para seu email', campos: caixas, botoes: [btnCodigo] });
confere('código: 6 caixinhas e clicou', estado === 'codigo' && caixas.map(c => c.value).join('') === '123456' && btnCodigo.clicado);
estado = rodar({ body: 'Insira o código', campos: '123456'.split('').map(() => new Input({ maxLength: 1 })), botoes: [btn('Verificar')] }, { codigo: '' });
confere('código vazio: espera ele digitar', estado === 'aguardando-codigo');

// 8. Conta pronta
estado = rodar({ body: 'Caixa de Entrada Novo email', campos: [], botoes: [], href: 'https://outlook.live.com/mail/0/' });
confere('pronto: caixa de entrada detectada', estado === 'pronto');

// 9. Trava anti-injeção repetida: segunda rodada imediata não clica de novo
let btnTrava = btn('Avançar');
let cenTrava = { body: 'Crie sua conta Insira seu endereço de email.', campos: [new Input({ type: 'email', name: 'MemberName' })], botoes: [btnTrava] };
estado = rodar(cenTrava);
let btnTrava2 = btn('Avançar');
estado = rodar({ body: cenTrava.body, campos: [new Input({ type: 'email', name: 'MemberName' })], botoes: [btnTrava2], manterTrava: true });
confere('trava: injeção repetida imediata espera, não clica', estado === 'aguardando-pagina' && !btnTrava2.clicado);

// 10. Regressão do fechamento ao clicar Começar (v1.1): recursão infinita
// comecarRobo -> alternarTela(false) -> comecarRobo ... estourava a pilha.
const java = fs.readFileSync(__dirname + '/src/com/crystian/robohotmail/MainActivity.java', 'utf8');
const trechoComecar = java.slice(java.indexOf('private void comecarRobo()'), java.indexOf('private void tentarDeNovo()'));
confere('começar: webAberta=true ANTES de alternarTela(false)', trechoComecar.indexOf('webAberta = true') >= 0 && trechoComecar.indexOf('webAberta = true') < trechoComecar.indexOf('alternarTela(false)'));
confere('começar: trava iniciando contra clique duplo/recursão', trechoComecar.includes('if (iniciando) return;') && java.includes('!webAberta && !iniciando'));
confere('começar: erro tratado sem fechar (try/catch + Tentar de novo)', trechoComecar.includes('catch (Throwable') && java.includes('tentarDeNovo()'));
confere('motor: trava motorRodando contra injeção repetida', java.includes('if (motorRodando &&') && java.includes('motorCache'));
confere('página quebrada: onRenderProcessGone troca WebView sem fechar', java.includes('onRenderProcessGone') && java.includes('return true;'));
confere('página sem carregar: onReceivedError avisa em português', java.includes('onReceivedError') && java.includes('Tentar de novo'));

// 11. Print dele 19:01 (v1.2): Brasil + ano 1985 entraram, Dia/Mês vazios
// vermelhos com "Insira sua data de nascimento". v1.3 corrige e só avança
// depois de conferir dia/mês/ano.
let paisPrint = new Input({ tagName: 'SELECT', name: 'Country', aria: 'País/Região', selectedIndex: 1,
  options: [{ text: 'Estados Unidos', value: 'US' }, { text: 'Brasil', value: 'BR' }] });
let diaPrint = new Input({ tagName: 'SELECT', name: 'BirthDay', aria: 'Dia', selectedIndex: 0,
  options: [{ text: 'Dia', value: '' }, { text: '14', value: '14' }, { text: '15', value: '15' }] });
let mesPrint = new Input({ tagName: 'SELECT', name: 'BirthMonth', aria: 'Mês', selectedIndex: 0,
  options: [{ text: 'Mês', value: '' }, { text: 'janeiro', value: '1' }, { text: 'fevereiro', value: '2' }] });
let anoPrint = new Input({ name: 'BirthYear', aria: 'Ano' }); anoPrint.value = '1985';
let btnPrint = btn('Avançar');
estado = rodar({ body: 'País/Região Brasil Dia Mês Ano Insira sua data de nascimento.',
  campos: [paisPrint, diaPrint, mesPrint, anoPrint], botoes: [btnPrint] });
confere('print 19:01: dia 15 selecionado de verdade', diaPrint.selectedIndex === 2 && diaPrint.value === '15');
confere('print 19:01: mês janeiro selecionado de verdade', mesPrint.selectedIndex === 1 && mesPrint.value === '1');
confere('print 19:01: eventos input/change/blur no dia e mês',
  ['input', 'change', 'blur'].every(t => diaPrint.eventos.includes(t) && mesPrint.eventos.includes(t)));
confere('print 19:01: só avançou depois de conferir tudo', estado === 'dados' && btnPrint.clicado === true);

// 12. Dropdown personalizado (combobox, sem select): abre, clica na opção
// real em rodadas seguintes e NÃO clica em Avançar enquanto falta dia/mês.
let opcoes = [];
let paisBtn = new Input({ tagName: 'BUTTON', aria: 'País/Região', innerText: 'Brasil', attrs: { role: 'combobox' } });
let diaBtn = new Input({ tagName: 'BUTTON', aria: 'Dia', innerText: 'Dia', attrs: { role: 'combobox' } });
let mesBtn = new Input({ tagName: 'BUTTON', aria: 'Mês', innerText: 'Mês', attrs: { role: 'combobox' } });
let anoBtn = new Input({ name: 'BirthYear', aria: 'Ano' }); anoBtn.value = '1985';
let btnCustom = btn('Avançar');
let cenCustom = { body: 'Data de nascimento País/Região Dia Mês Ano',
  campos: [paisBtn, diaBtn, mesBtn, anoBtn], botoes: [btnCustom], opcoes, manterDados: true };
delete global.__roboDataAberto; delete global.__roboDataTent;
delete global.__roboCampo_pais; delete global.__roboCampo_dia;
delete global.__roboCampo_mes; delete global.__roboCampo_ano;
estado = rodar(cenCustom);
confere('combobox: abriu Dia e não avançou sem data', estado === 'dados-corrigindo' && diaBtn.clicado && !btnCustom.clicado);
const opcaoDia = new Input({ tagName: 'LI', innerText: '15', attrs: { role: 'option' },
  aoClicar: () => { diaBtn.innerText = '15'; opcoes.length = 0; } });
opcoes.push(new Input({ tagName: 'LI', innerText: '14', attrs: { role: 'option' } }), opcaoDia);
estado = rodar(cenCustom);
confere('combobox: clicou na opção real 15 e abriu Mês sem avançar',
  diaBtn.innerText === '15' && mesBtn.clicado && estado === 'dados-corrigindo' && !btnCustom.clicado);
opcoes.push(new Input({ tagName: 'LI', innerText: 'janeiro', attrs: { role: 'option' },
  aoClicar: () => { mesBtn.innerText = 'janeiro'; opcoes.length = 0; } }));
estado = rodar(cenCustom);
confere('combobox: mês janeiro escolhido e só então avançou',
  mesBtn.innerText === 'janeiro' && estado === 'dados' && btnCustom.clicado === true);

// 13. Dia sem a opção certa: não clica em Avançar de jeito nenhum
let diaSem = new Input({ tagName: 'SELECT', name: 'BirthDay', aria: 'Dia',
  options: [{ text: 'Dia', value: '' }, { text: '14', value: '14' }] });
let mesOk = new Input({ tagName: 'SELECT', name: 'BirthMonth', aria: 'Mês', selectedIndex: 1,
  options: [{ text: 'Mês', value: '' }, { text: 'janeiro', value: '1' }] });
let anoOk = new Input({ name: 'BirthYear', aria: 'Ano' }); anoOk.value = '1985';
let btnSem = btn('Avançar');
estado = rodar({ body: 'Data de nascimento Dia Mês Ano Insira sua data de nascimento.',
  campos: [diaSem, mesOk, anoOk], botoes: [btnSem] });
confere('data incompleta: corrige sem clicar em Avançar', estado === 'dados-corrigindo' && !btnSem.clicado);

// 14. Mês como número nas opções (1, 2) também é reconhecido
let diaNumSel = new Input({ tagName: 'SELECT', name: 'BirthDay', aria: 'Dia',
  options: [{ text: 'Dia', value: '' }, { text: '15', value: '15' }] });
let mesNumSel = new Input({ tagName: 'SELECT', name: 'BirthMonth', aria: 'Mês',
  options: [{ text: 'Mês', value: '' }, { text: '1', value: '1' }, { text: '2', value: '2' }] });
let anoNum = new Input({ name: 'BirthYear', aria: 'Ano' }); anoNum.value = '';
let btnNum = btn('Avançar');
estado = rodar({ body: 'Data de nascimento Dia Mês Ano',
  campos: [diaNumSel, mesNumSel, anoNum], botoes: [btnNum] });
confere('mês numérico + ano preenchido: avançou conferido',
  estado === 'dados' && diaNumSel.value === '15' && mesNumSel.value === '1' &&
  anoNum.value === '1985' && btnNum.clicado === true);

// 15. v1.4: travamento na recuperação depois da verificação humana.
// Variantes reais da tela "Ajude a proteger sua conta".
// 15a. Só botão Adicionar email (telefone antes na página): clica no e-mail
let btnTel = btn('Adicionar telefone');
let btnAddEmail = btn('Adicionar email');
estado = rodar({ body: 'Ajude a proteger sua conta Adicionar email Adicionar telefone',
  campos: [], botoes: [btnTel, btnAddEmail] });
confere('recuperação botão: clicou Adicionar email, não telefone',
  estado === 'recuperacao-botao' && btnAddEmail.clicado && !btnTel.clicado);
// 15b. Opção E-mail (cartão) sem campo ainda: clica na opção
let opcaoEmail = btn('Email');
let opcaoTel = btn('Telefone');
estado = rodar({ body: 'Ajude a proteger sua conta Como você quer receber o código?',
  campos: [], botoes: [opcaoTel, opcaoEmail] });
confere('recuperação opção: clicou na opção Email',
  estado === 'recuperacao-botao' && opcaoEmail.clicado && !opcaoTel.clicado);
// 15c. Campo texto "Endereço de email alternativo" + botão Enviar código
// (botão que a v1.3 não conhecia: preenchia e travava sem clicar)
let campoAlt = new Input({ type: 'text', name: 'AltEmail', placeholder: 'Endereço de email alternativo' });
let btnEnviarCodigo = btn('Enviar código');
estado = rodar({ body: 'Adicione um endereço de email Enviar código',
  campos: [campoAlt], botoes: [btnEnviarCodigo] });
confere('recuperação Enviar código: preencheu e clicou sozinho',
  estado === 'recuperacao' && campoAlt.value === 'recuperacao@exemplo.com' && btnEnviarCodigo.clicado);
// 15d. Campo + Adicionar telefone ANTES do Avançar: clica Avançar, não telefone
let campoRec2 = new Input({ type: 'email', placeholder: 'Email de recuperação' });
let btnTel2 = btn('Adicionar telefone');
let btnAvRec = btn('Avançar');
estado = rodar({ body: 'Ajude a proteger sua conta',
  campos: [campoRec2], botoes: [btnTel2, btnAvRec] });
confere('recuperação prioridade: Avançar antes de Adicionar telefone',
  estado === 'recuperacao' && btnAvRec.clicado && !btnTel2.clicado);
// 15e. E-mail da conta nova no campo + campo de recuperação: usa o certo
let campoConta = new Input({ type: 'email', name: 'AccountEmail' });
campoConta.value = 'crystian.teste99999@hotmail.com';
let campoRec3 = new Input({ type: 'text', name: 'RecoveryEmail', placeholder: 'Email' });
let btnRec3 = btn('Avançar');
estado = rodar({ body: 'Informações de segurança Adicione um email de recuperação',
  campos: [campoConta, campoRec3], botoes: [btnRec3] });
confere('recuperação campo certo: não sobrescreve e-mail da conta',
  estado === 'recuperacao' && campoRec3.value === 'recuperacao@exemplo.com' &&
  campoConta.value === 'crystian.teste99999@hotmail.com' && btnRec3.clicado);
// 15f. Sem recuperação configurada: espera, não clica
let btnRec4 = btn('Enviar código');
estado = rodar({ body: 'Ajude a proteger sua conta',
  campos: [new Input({ type: 'email', placeholder: 'Email de recuperação' })],
  botoes: [btnRec4] }, { recup: '' });
confere('recuperação vazia: espera configurar, não clica',
  estado === 'aguardando-recuperacao' && !btnRec4.clicado);
// 15g. Sem campo e sem botão: avisa sem loop de cliques
estado = rodar({ body: 'Ajude a proteger sua conta', campos: [], botoes: [btn('Voltar')] });
confere('recuperação sem campo/botão: estado claro, sem travar calado',
  estado === 'recuperacao-sem-campo');
// 15h. Microsoft recusou a recuperação já tentada: não clica de novo
let campoRec5 = new Input({ type: 'email', placeholder: 'Email de recuperação' });
campoRec5.value = 'recuperacao@exemplo.com';
let btnRec5 = btn('Avançar');
estado = rodar({ body: 'Ajude a proteger sua conta Esse email já está em uso',
  campos: [campoRec5], botoes: [btnRec5],
  antes: () => { global.__roboRecupTentado = 'recuperacao@exemplo.com'; } });
confere('recuperação recusada: avisa e não clica de novo',
  estado === 'recuperacao-erro' && !btnRec5.clicado);
// 15i. Código com botão Confirmar nas 6 caixinhas
let caixas2 = '654321'.split('').map(() => new Input({ type: 'text', maxLength: 1 }));
let btnConfirmar = btn('Confirmar');
estado = rodar({ body: 'Insira seu código de verificação', campos: caixas2, botoes: [btnConfirmar] },
  { codigo: '654321' });
confere('código Confirmar: 6 caixinhas preenchidas e clicou',
  estado === 'codigo' && caixas2.map(c => c.value).join('') === '654321' && btnConfirmar.clicado);
// 15j. Código recusado já tentado: avisa, não clica de novo no mesmo
let caixas3 = '123456'.split('').map(() => new Input({ type: 'text', maxLength: 1 }));
let btnCod3 = btn('Verificar');
estado = rodar({ body: 'Insira o código Código incorreto', campos: caixas3, botoes: [btnCod3],
  antes: () => { global.__roboCodigoTentado = '123456'; } });
confere('código recusado: avisa e não clica de novo',
  estado === 'codigo-erro' && !btnCod3.clicado);
// 15k. Java v1.4: Tentar de novo destrava na mesma tela, sem recarregar etapa
confere('tentar de novo: destrava sem reload da etapa',
  java.includes('__roboCliqueQtd={}') && !java.includes('else web.reload()'));
confere('verificação humana no Java: manual como antes, sem clique automático',
  java.includes('Verificação humana é sua parte: clique no bonequinho') &&
  java.includes('depois pressione e segure') && !java.includes('captcha-tentando'));


// 16. v1.5/v1.6: e-mail de recuperação logado, robô pega o código sozinho.
// Roda o leitor real (assets/recup.js) contra caixas falsas. Códigos de
// teste fictícios, nunca impressos nas conferências.
const leitor = fs.readFileSync(__dirname + '/assets/recup.js', 'utf8');
function horaOffset(min) {
  const d = new Date(Date.now() + min * 60000);
  return ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2);
}
function rodarRecup(cenario, evitar, opcoes) {
  const op = Object.assign({ pedidoEm: Date.now() - 5 * 60000, buscar: true }, opcoes || {});
  global.document = {
    body: { innerText: cenario.body || '' },
    querySelectorAll(sel) {
      if (sel.includes('role=tab')) return cenario.abas || [];
      if (sel.includes('role=document')) return cenario.pane || [];
      if (sel.includes('role=option')) return cenario.itens || [];
      if (sel === 'div,span,td,section,article') return cenario.genericos || [];
      if (sel.startsWith('button')) return cenario.botoes || [];
      return [];
    },
    querySelector() { return null; },
    getElementById() { return null; },
    elementFromPoint() { return cenario.elementoPonto || null; }
  };
  global.location = { href: cenario.href || 'https://outlook.live.com/mail/0/' };
  if (!cenario.manterRecup) {
    delete global.__recupUsados; delete global.__recupAbertoChave;
    delete global.__recupAbertoHora; delete global.__recupAbertoT;
    delete global.__recupAtualizouT; delete global.__recupAtualizacoes;
    delete global.__recupAbaAtualizacoes;
    delete global.__recupMenuAberto; delete global.__recupMenuTentativas;
    delete global.__recupEntrouAtualizacoes;
    delete global.__recupRolagens; delete global.__recupRecliques;
    delete global.__recupCliqueTentativa;
  }
  global.scrollBy = () => { global.__rolouPagina = true; };
  if (cenario.antes) cenario.antes();
  return eval(leitor
    .replaceAll('__EVITAR__', JSON.stringify(evitar || ''))
    .replaceAll('__PEDIDO_EM__', String(op.pedidoEm))
    .replaceAll('__BUSCAR__', op.buscar ? 'true' : 'false'));
}
const item = t => new Input({ tagName: 'DIV', innerText: t, attrs: { role: 'option' } });
const pane = t => new Input({ tagName: 'DIV', innerText: t, attrs: { role: 'document' } });
const remetente = 'Equipe de contas da Microsoft <account-security-noreply@accountprotection.microsoft.com>';
// 16a. Lista: abre sozinho o e-mail oficial da Microsoft sobre código
let emailMs = item(remetente + ' Código de segurança da sua conta ' + horaOffset(-1));
let emailOutro = item('Loja Promoção da semana ' + horaOffset(0));
estado = rodarRecup({ body: 'Caixa de Entrada', itens: [emailOutro, emailMs] });
confere('recuperação logada: abre e-mail oficial da Microsoft sozinho',
  estado === 'recup-abrindo-email:' + horaOffset(-1) && emailMs.clicado && !emailOutro.clicado);
// 16b. Rodada seguinte: extrai o código do corpo aberto, com a hora do e-mail
let paneMs = pane(remetente + ' Código de segurança da sua conta Microsoft. ' +
  'Use este código de segurança para a conta: 482910. Se você não pediu, ignore.');
estado = rodarRecup({ body: 'Caixa de Entrada', itens: [emailOutro, emailMs],
  pane: [paneMs], manterRecup: true });
confere('recuperação logada: pegou o código do e-mail aberto com a hora',
  estado === 'codigo:' + '482910' + '|' + horaOffset(-1));
// 16c. Sessão caiu (tela de login): pede logar de novo, sem inventar código
estado = rodarRecup({ body: 'Fazer login Insira sua senha', href: 'https://login.live.com/' });
confere('recuperação sem sessão: estado login para ele entrar de novo',
  estado === 'recup-login');
// 16d. Google barrando WebView: avisa com franqueza, sem fingir
estado = rodarRecup({ body: 'Não foi possível fazer login. Este navegador ou app pode não ser seguro.',
  href: 'https://accounts.google.com/signin' });
confere('gmail barrado: estado claro de bloqueio do Google',
  estado === 'recup-bloqueado-google');
// 16e. Caixa sem e-mail novo: procura/atualiza, sem pegar número errado
let btnAtualizar = new Input({ tagName: 'BUTTON', innerText: '', aria: 'Atualizar' });
estado = rodarRecup({ body: 'Caixa de Entrada Loja Promoção',
  itens: [item('Loja Promoção código 123456 ' + horaOffset(0))], botoes: [btnAtualizar] });
confere('recuperação esperando: atualiza a caixa sem pegar número errado',
  estado === 'recup-atualizando' && btnAtualizar.clicado);
// 16f. Java: botão entrar, desconectar, campo mascarado, sem log de código
confere('java: botão Entrar no e-mail de recuperação',
  java.includes('Entrar no e-mail de recuperação') && java.includes('abrirRecuperacao()'));
confere('java: botão Desconectar recuperação apaga sessão',
  java.includes('Desconectar recuperação') && java.includes('desconectarRecuperacao()'));
confere('java: código mascarado e nunca em status/log/txt',
  java.includes('TYPE_NUMBER_VARIATION_PASSWORD') &&
  !java.includes('Log.') && !/status\.setText\([^)]*digitos/.test(java) &&
  !java.includes('putString("codigo"') && !java.includes('putString("senha"'));
confere('java: busca código sozinho quando aguardando-codigo',
  java.includes('"aguardando-codigo".equals(ultimoEstado)') && java.includes('buscarCodigoRecup()'));
confere('java: sessão guardada pelo Android (cookies), sem guardar senha',
  java.includes('setAcceptThirdPartyCookies') && java.includes('CookieManager.getInstance().flush()'));

// 17. v1.6: relato dele 19:41 — robô pegava "um codigo nao sei da onde".
// Agora: só remetente oficial Microsoft, só depois do pedido, último pela
// hora, código só do corpo aberto, recusado nunca reusado.
// 17a. Vários e-mails: antigo da Microsoft (antes do pedido), outro
// remetente recente com código, Microsoft recente e Microsoft mais novo
// sem assunto de código -> abre o Microsoft de código mais recente.
let msAntigo = item(remetente + ' Código de segurança da sua conta ' + horaOffset(-30));
let outroRecente = item('Banco <avisos@banco.exemplo> Código de segurança 999999 ' + horaOffset(0));
let msRecente = item(remetente + ' Código de segurança da sua conta ' + horaOffset(-2));
let msNovoSemCodigo = item(remetente + ' Bem-vindo à sua conta Microsoft ' + horaOffset(0));
let cen17 = { body: 'Caixa de Entrada',
  itens: [msNovoSemCodigo, outroRecente, msRecente, msAntigo], manterRecup: true };
delete global.__recupUsados; delete global.__recupAbertoChave;
estado = rodarRecup(cen17);
confere('v1.6 último pela hora: abre o Microsoft de código mais recente depois do pedido',
  estado === 'recup-abrindo-email:' + horaOffset(-2) &&
  msRecente.clicado && !msAntigo.clicado && !outroRecente.clicado && !msNovoSemCodigo.clicado);
// 17b. Corpo aberto desse e-mail: código dele, não o do outro remetente
cen17.pane = [pane(remetente + ' Código de segurança da sua conta Microsoft. ' +
  'Use este código de segurança para a conta: 731205. Ignore se não pediu.')];
estado = rodarRecup(cen17);
confere('v1.6 corpo aberto: código do último e-mail Microsoft, com a hora dele',
  estado === 'codigo:' + '731205' + '|' + horaOffset(-2));
// 17c. Só e-mail antigo (antes do pedido): não abre, não pega código velho
let msSoAntigo = item(remetente + ' Código de segurança da sua conta ' + horaOffset(-30));
estado = rodarRecup({ body: 'Caixa de Entrada', itens: [msSoAntigo],
  pane: [pane(remetente + ' Código de segurança. Use este código de segurança: 555555')] });
confere('v1.6 código antigo: ignora e-mail de antes do pedido',
  estado === 'recup-procurando' && !msSoAntigo.clicado);
// 17d. Antes de pedir o código (buscar=false): não abre nem pega nada,
// mesmo com código visível na caixa
let msVisivel = item(remetente + ' Código de segurança da sua conta ' + horaOffset(0));
estado = rodarRecup({ body: 'Caixa de Entrada', itens: [msVisivel],
  pane: [pane(remetente + ' Código de segurança. Use este código de segurança: 666666')] },
  '', { buscar: false, pedidoEm: 0 });
confere('v1.6 antes do pedido: não pega código nenhum da caixa',
  estado === 'recup-procurando' && !msVisivel.clicado);
// 17e. Corpo de outro remetente com código: nunca extrai
let msParaAbrir = item(remetente + ' Código de segurança da sua conta ' + horaOffset(-1));
let cen17e = { body: 'Caixa de Entrada', itens: [msParaAbrir], manterRecup: true,
  pane: [pane('Banco <avisos@banco.exemplo> Código de segurança. Use este código de segurança: 777777')] };
delete global.__recupUsados; delete global.__recupAbertoChave;
estado = rodarRecup(cen17e);
estado = rodarRecup(cen17e);
confere('v1.6 outro remetente: corpo sem remetente oficial não rende código',
  estado === 'recup-rolando-email:' + horaOffset(-1));
// 17f. Recusado: mesmo e-mail não é reusado; espera e pega o mais novo
let msRecusado = item(remetente + ' Código de segurança da sua conta ' + horaOffset(-3));
let cen17f = { body: 'Caixa de Entrada', itens: [msRecusado], manterRecup: true,
  pane: [pane(remetente + ' Código de segurança. Use este código de segurança: 111111')] };
delete global.__recupUsados; delete global.__recupAbertoChave;
estado = rodarRecup(cen17f, '111111'); // abre
estado = rodarRecup(cen17f, '111111'); // corpo é o recusado -> espera novo
confere('v1.6 recusado: não reusa, espera e-mail Microsoft mais novo',
  estado === 'recup-esperando-novo:' + horaOffset(-3));
let msMaisNovo = item(remetente + ' Código de segurança da sua conta ' + horaOffset(-1));
cen17f.itens = [msMaisNovo, msRecusado];
cen17f.pane = [pane(remetente + ' Código de segurança. Use este código de segurança: 222222')];
estado = rodarRecup(cen17f, '111111'); // abre o mais novo
confere('v1.6 recusado: abre o e-mail Microsoft mais novo que chegou',
  estado === 'recup-abrindo-email:' + horaOffset(-1) && msMaisNovo.clicado);
estado = rodarRecup(cen17f, '111111'); // extrai o código novo
confere('v1.6 recusado: código novo do e-mail mais novo, sem reusar o velho',
  estado === 'codigo:' + '222222' + '|' + horaOffset(-1));
// 17g. Empate de minuto: primeiro da lista é o mais novo
let msEmpateNovo = item(remetente + ' Código de segurança da sua conta ' + horaOffset(-1));
let msEmpateVelho = item(remetente + ' Código de segurança da sua conta ' + horaOffset(-1));
estado = rodarRecup({ body: 'Caixa de Entrada', itens: [msEmpateNovo, msEmpateVelho] });
confere('v1.6 empate de hora: escolhe o primeiro da lista (mais novo)',
  estado === 'recup-abrindo-email:' + horaOffset(-1) &&
  msEmpateNovo.clicado && !msEmpateVelho.clicado);
// 17h. Gmail troca lista pelo e-mail aberto: corpo aberto rende o código
let msGmail = item(remetente + ' Código de segurança da sua conta ' + horaOffset(-1));
let cen17h = { body: 'Atualizações', itens: [msGmail], manterRecup: true,
  abas: [new Input({ tagName: 'DIV', innerText: 'Atualizações',
    attrs: { role: 'tab', 'aria-selected': 'true' } })],
  href: 'https://mail.google.com/mail/u/0/' };
delete global.__recupUsados; delete global.__recupAbertoChave;
estado = rodarRecup(cen17h); // abre
cen17h.itens = []; // lista some, fica só o e-mail aberto
cen17h.pane = [pane(remetente + ' Código de segurança. Use este código de segurança: 333333')];
estado = rodarRecup(cen17h);
confere('v1.6 e-mail aberto sem lista: código do corpo que o robô abriu',
  estado === 'codigo:' + '333333' + '|' + horaOffset(-1));
// 17i. Java v1.6: hora do pedido, busca só depois dele, status com a hora
confere('java v1.6: grava hora do pedido ao clicar Enviar código',
  java.includes('codigoPedidoEm = System.currentTimeMillis()') &&
  java.includes('__PEDIDO_EM__') && java.includes('__BUSCAR__'));
confere('java v1.6: só busca depois do pedido e aguardando-codigo',
  java.includes('boolean buscarCodigo = codigoPedidoEm > 0'));
confere('java v1.6: status diz último e-mail da Microsoft das HH:MM, sem código',
  java.includes('último e-mail da Microsoft') && java.includes('horaEmail') &&
  !/status\.setText\([^)]*digitos/.test(java));
confere('java v1.6: pedido limpo ao começar',
  java.includes('Robô Hotmail Superior v2.8') &&
  java.includes('codigoPedidoEm = 0; codigoEvitar = "";'));

// 18. v1.7: relato dele 19:47 — "ele ainda nao esta entrando la e pegando
// o codigo". Causa: a busca rodava na WebView escondida e buscarCodigoRecup
// retornava sem sondar se recupLogado estivesse falso. Agora a entrada na
// caixa e VISIVEL, com status de cada passo e volta sozinha ao cadastro.
// 18a. Caixa carregando: espera, sem concluir sessão caída/sem e-mail
estado = rodarRecup({ body: 'Carregando...', itens: [] });
confere('v1.7 caixa carregando: estado de espera, sem inventar',
  estado === 'recup-carregando');
// 18b. Atualização limitada: depois de 8 atualizações sem e-mail novo,
// para de atualizar e avisa (sem loop sondando escondido)
let btnAtualizar2 = new Input({ tagName: 'BUTTON', innerText: '', aria: 'Atualizar' });
estado = rodarRecup({ body: 'Caixa de Entrada', itens: [], botoes: [btnAtualizar2],
  antes: () => { global.__recupAtualizacoes = 8; global.__recupAtualizouT = 0; } });
confere('v1.7 atualizar limitado: esgotou e avisa, sem loop',
  estado === 'recup-sem-email-novo' && !btnAtualizar2.clicado);
// 18c. Java: entrada visível na etapa do código, sem depender de recupLogado
confere('java v1.7: ao aguardar código abre a recuperação visível',
  java.includes('iniciarBuscaCodigoVisivel()') &&
  java.includes('mostrarRecuperacao()') &&
  java.includes('webRecup.setVisibility(View.VISIBLE)') &&
  java.includes('webRecup.loadUrl(urlCaixaRecuperacao())'));
confere('java v1.7: busca não depende mais do sinal recupLogado',
  !java.includes('if (!recupLogado) return;') &&
  java.includes('nunca sondar escondido'));
confere('java v1.7: status de cada passo em português',
  java.includes('abrindo o e-mail de recuperação') &&
  java.includes('Atualizando a caixa de recuperação') &&
  java.includes('procurando o último e-mail da Equipe de contas da Microsoft depois das') &&
  java.includes('está voltando para o cadastro, preenchendo as 6 caixinhas'));
confere('java v1.7: sem sessão diz exatamente entrar e tocar Já entrei',
  java.includes('Entre no e-mail de recuperação nesta página oficial') &&
  java.includes('sem perder a etapa'));
confere('java v1.7: código achado volta visível para o cadastro',
  java.includes('buscaCodigoVisivel = false;') &&
  java.includes('if (webAberta) alternarTela(false); // volta VISIVEL'));
confere('java v1.7: Tentar de novo na etapa do código reabre a caixa',
  java.includes('recupAtualizacoes=0') && java.includes('iniciarBuscaCodigoVisivel();'));
confere('java v2.2: versão 2.2 no título', java.includes('Robô Hotmail Superior v2.8'));


// 19. v1.8: relato dele 19:53 — e-mail da Microsoft fica na caixa
// Atualizações, remetente "Equipe de contas da Microsoft"
// <account-security-noreply@accountprotection.microsoft.com>. So falta
// clicar entrar nesse e-mail e pegar o codigo dele.
// 19a. Aba Atualizacoes nao selecionada: clica nela ANTES de procurar,
// nao clica no e-mail ainda; rodada seguinte entra no e-mail exato.
let abaAtualizacoes = new Input({ tagName: 'DIV', innerText: 'Atualizações',
  attrs: { role: 'tab', 'aria-selected': 'false' } });
let abaPrincipal = new Input({ tagName: 'DIV', innerText: 'Principal',
  attrs: { role: 'tab', 'aria-selected': 'true' } });
let msAtualizacoes = item(remetente + ' Código de segurança da sua conta ' + horaOffset(-1));
let cen19 = { body: 'Caixa de Entrada Principal Atualizações',
  abas: [abaPrincipal, abaAtualizacoes], itens: [msAtualizacoes], manterRecup: true };
delete global.__recupUsados; delete global.__recupAbertoChave;
delete global.__recupAbaAtualizacoes;
estado = rodarRecup(cen19);
confere('v1.8 Atualizações: clica na aba antes de procurar o e-mail',
  estado === 'recup-atualizacoes' && abaAtualizacoes.clicado &&
  !abaPrincipal.clicado && !msAtualizacoes.clicado);
estado = rodarRecup(cen19);
confere('v1.8 Atualizações: entra no último e-mail da Equipe de contas da Microsoft',
  estado === 'recup-abrindo-email:' + horaOffset(-1) && msAtualizacoes.clicado);
cen19.pane = [pane(remetente + ' Código de segurança da sua conta Microsoft. ' +
  'Use este código de segurança para a conta: 904812. Ignore se não pediu.')];
estado = rodarRecup(cen19);
confere('v1.8 Atualizações: pegou o código de dentro desse e-mail, com a hora',
  estado === 'codigo:' + '904812' + '|' + horaOffset(-1));
// 19b. Remetente parecido NAO entra: outro @microsoft.com / nome em ingles
// sem o endereco exato sao ignorados, mesmo recentes e com codigo.
let msParecido = item('Microsoft account team <noreply@microsoft.com> Código de segurança da sua conta ' + horaOffset(0));
let msOutroEndereco = item('Equipe Microsoft <account-security@microsoft.com> Código de segurança da sua conta ' + horaOffset(0));
estado = rodarRecup({ body: 'Caixa de Entrada Atualizações',
  itens: [msParecido, msOutroEndereco] });
confere('v1.8 remetente exato: parecido sem nome/endereço exatos não entra',
  estado === 'recup-procurando' && !msParecido.clicado && !msOutroEndereco.clicado);
// 19c. Na lista so o nome exato (sem endereco): entra; endereco exato no corpo
let msSoNome = item('Equipe de contas da Microsoft Código de segurança da sua conta ' + horaOffset(-1));
let cen19c = { body: 'Caixa de Entrada Atualizações', itens: [msSoNome], manterRecup: true };
delete global.__recupUsados; delete global.__recupAbertoChave;
estado = rodarRecup(cen19c);
confere('v1.8 remetente exato: nome exato na lista já entra no e-mail',
  estado === 'recup-abrindo-email:' + horaOffset(-1) && msSoNome.clicado);
// 19d. Aba Atualizacoes ja selecionada: nao clica de novo, procura direto
let abaJaAberta = new Input({ tagName: 'DIV', innerText: 'Atualizações',
  attrs: { role: 'tab', 'aria-selected': 'true' } });
let msDireto = item(remetente + ' Código de segurança da sua conta ' + horaOffset(-1));
estado = rodarRecup({ body: 'Caixa de Entrada Atualizações',
  abas: [abaJaAberta], itens: [msDireto] });
confere('v1.8 Atualizações já aberta: não reclica, entra no e-mail direto',
  estado === 'recup-abrindo-email:' + horaOffset(-1) &&
  !abaJaAberta.clicado && msDireto.clicado);
// 19e. Sem aba Atualizacoes (Outlook): comportamento anterior continua
let msSemAba = item(remetente + ' Código de segurança da sua conta ' + horaOffset(-1));
estado = rodarRecup({ body: 'Caixa de Entrada', itens: [msSemAba] });
confere('v1.8 sem aba: entra no e-mail exato como antes',
  estado === 'recup-abrindo-email:' + horaOffset(-1) && msSemAba.clicado);
// 19f. Java v1.8: status de cada passo em portugues, sem mostrar codigo
confere('java v1.8: status abrindo Atualizações / achou / entrando / pegou / voltando',
  java.includes('Clicando em Atualizações') &&
  java.includes('Achou o último e-mail da Equipe de contas da Microsoft') &&
  java.includes('clicando na linha inteira dele para entrar e pegar o código') &&
  java.includes('Pegou o código do último e-mail da Equipe de contas da Microsoft') &&
  java.includes('está voltando para o cadastro') &&
  java.includes('case "recup-atualizacoes"'));
confere('java v1.8: aba Atualizações resetada ao começar/tentar de novo',
  (java.match(/__recupAbaAtualizacoes=0/g) || []).length >= 2);
confere('leitor v1.8: remetente exato e clique na aba Atualizações',
  leitor.includes('equipe de contas da microsoft') &&
  leitor.includes('account-security-noreply@accountprotection.microsoft.com') &&
  leitor.includes('irParaAtualizacoes') && leitor.includes('entrarNoEmail') &&
  !leitor.includes('@(accountprotection'));


// 20. v1.9: print/vídeo reais dele 20:02-20:03. Quem fez o caminho no
// vídeo foi ELE manualmente: Atualizações -> linha truncada "Equipe de
// contas da Micr." + assunto exato + hora -> entrar no e-mail -> rolar
// até "Código de segurança" -> pegar o código da linha. A v1.8 exigia
// nome completo (linha nunca virava candidata) e nem lia corpo aberto
// na mão: ficava procurando/atualizando. Códigos fictícios aqui.
let abaAtualizacoes20 = new Input({ tagName: 'DIV', innerText: 'Atualizações',
  attrs: { role: 'tab', 'aria-selected': 'true' } });
let linkEstrela20 = new Input({ tagName: 'A', innerText: '☆', aria: 'Estrela' });
let linkAssunto20 = new Input({ tagName: 'A',
  innerText: 'Código de segurança da conta Microsoft pessoal Conta Microsoft Código de segurança Use o código ...' });
let linha20 = item('Equipe de contas da Micr. Código de segurança da conta Microsoft pessoal ' +
  'Conta Microsoft Código de segurança Use o código ... ' + horaOffset(-1));
linha20.filhos = [linkEstrela20, linkAssunto20];
let google20 = item('Google Alerta de segurança Novo login ' + horaOffset(0));
let cen20 = { body: 'Atualizações Pesquisar Equipe de contas da Micr. ' +
    'Código de segurança da conta Microsoft pessoal ' + horaOffset(-1),
  abas: [abaAtualizacoes20], itens: [linha20, google20], manterRecup: true,
  href: 'https://mail.google.com/mail/u/0/' };
delete global.__recupUsados; delete global.__recupAbertoChave;
delete global.__recupAbertoHora; delete global.__recupAbaAtualizacoes;
delete global.__recupRolagens; delete global.__recupRecliques;
    delete global.__recupCliqueTentativa;
estado = rodarRecup(cen20);
confere('v1.9 vídeo: linha truncada + assunto exato + hora vira candidata e entra',
  estado === 'recup-abrindo-email:' + horaOffset(-1) && !google20.clicado);
confere('v2.2 vídeo: clica na linha inteira, não no link nem na estrela',
  linha20.clicado && !linkAssunto20.clicado && !linkEstrela20.clicado &&
  ['pointerdown', 'mousedown', 'pointerup', 'mouseup']
    .every(t => linha20.eventos.includes(t)));
// Lista some, corpo aberto: rola até a linha e pega o código dela
let pane20 = pane(remetente + ' ' + horaOffset(-1) +
  ' Código de segurança da conta Microsoft pessoal Conta Microsoft ' +
  'Código de segurança Use o código de segurança a seguir para a conta Microsoft. ' +
  'Código de segurança: 246810 Se você não reconhece esta atividade, ignore.');
cen20.itens = []; cen20.pane = [pane20];
cen20.body = 'Código de segurança da conta Microsoft pessoal';
estado = rodarRecup(cen20);
confere('v1.9 vídeo: rolou até a linha e pegou o código dela, com a hora do e-mail',
  estado === 'codigo:' + '246810' + '|' + horaOffset(-1) && pane20.rolou === true);
// Ele entrou na mão (robô não abriu): sem a linha ainda, rola dentro do
// e-mail sem atualizar a caixa nem voltar para a lista; com a linha, pega
let btnAtualizar20 = new Input({ tagName: 'BUTTON', innerText: '', aria: 'Atualizar' });
let paneSemLinha20 = pane(remetente + ' ' + horaOffset(-1) +
  ' Código de segurança da conta Microsoft pessoal Conta Microsoft ' +
  'Código de segurança Use o código de segurança a seguir para a conta Microsoft.');
let cen20c = { body: 'Código de segurança da conta Microsoft pessoal',
  itens: [], pane: [paneSemLinha20], botoes: [btnAtualizar20], manterRecup: true,
  href: 'https://mail.google.com/mail/u/0/' };
delete global.__recupUsados; delete global.__recupAbertoChave;
delete global.__recupAbertoHora; delete global.__recupRolagens;
estado = rodarRecup(cen20c);
confere('v1.9 manual: e-mail aberto sem a linha rola dentro, sem atualizar/voltar',
  estado === 'recup-rolando-email:' + horaOffset(-1) &&
  paneSemLinha20.rolou === true && !btnAtualizar20.clicado);
cen20c.pane = [pane(remetente + ' ' + horaOffset(-1) +
  ' Código de segurança da conta Microsoft pessoal Conta Microsoft ' +
  'Código de segurança: 135790 Se você não reconhece, ignore.')];
estado = rodarRecup(cen20c);
confere('v1.9 manual: pegou o código do corpo aberto na mão e parou de procurar',
  estado === 'codigo:' + '135790' + '|' + horaOffset(-1) && !btnAtualizar20.clicado);
// Truncado sem assunto exato, e truncado com assunto exato mas antigo:
// nenhum dos dois entra
let linhaTruncadaOutro = item('Equipe de contas da Micr. Promoção da conta Microsoft ' + horaOffset(0));
let linhaTruncadaAntiga = item('Equipe de contas da Micr. Código de segurança da conta Microsoft pessoal ' + horaOffset(-30));
estado = rodarRecup({ body: 'Atualizações', itens: [linhaTruncadaOutro, linhaTruncadaAntiga],
  abas: [new Input({ tagName: 'DIV', innerText: 'Atualizações',
    attrs: { role: 'tab', 'aria-selected': 'true' } })],
  href: 'https://mail.google.com/mail/u/0/' });
confere('v1.9 truncado: sem assunto exato ou antigo não entra',
  estado === 'recup-procurando' && !linhaTruncadaOutro.clicado && !linhaTruncadaAntiga.clicado);
// Escolhido aberto mas corpo sem a linha: rolando, sem atualizar; quando
// a linha aparece, código dela e fim da busca
let linha21 = item('Equipe de contas da Micr. Código de segurança da conta Microsoft pessoal ' + horaOffset(-1));
let btnAtualizar21 = new Input({ tagName: 'BUTTON', innerText: '', aria: 'Atualizar' });
let cen21 = { body: 'Atualizações', itens: [linha21], botoes: [btnAtualizar21],
  abas: [new Input({ tagName: 'DIV', innerText: 'Atualizações',
    attrs: { role: 'tab', 'aria-selected': 'true' } })],
  manterRecup: true, href: 'https://mail.google.com/mail/u/0/' };
delete global.__recupUsados; delete global.__recupAbertoChave;
delete global.__recupAbertoHora; delete global.__recupRolagens;
estado = rodarRecup(cen21); // entra na linha truncada
cen21.pane = [pane(remetente + ' ' + horaOffset(-1) +
  ' Código de segurança da conta Microsoft pessoal Conta Microsoft Código de segurança')];
estado = rodarRecup(cen21); // corpo sem a linha ainda
confere('v1.9 escolhido: corpo sem a linha rola dentro, sem atualizar a caixa',
  estado === 'recup-rolando-email:' + horaOffset(-1) && !btnAtualizar21.clicado);
cen21.pane = [pane(remetente + ' ' + horaOffset(-1) +
  ' Código de segurança da conta Microsoft pessoal Código de segurança: 975310')];
estado = rodarRecup(cen21);
confere('v1.9 escolhido: linha apareceu, pegou o código e parou de procurar',
  estado === 'codigo:' + '975310' + '|' + horaOffset(-1) && !btnAtualizar21.clicado);
// Java/leitor v1.9: status rolando, versão, resets, caminho gravado
confere('java v1.9: status rolando até a linha Código de segurança, sem código',
  java.includes('case "recup-rolando-email"') === false &&
  java.includes('estado.startsWith("recup-rolando-email")') &&
  java.includes('rolando até a linha Código de segurança') &&
  java.includes('Robô Hotmail Superior v2.8') &&
  (java.match(/__recupRolagens=0/g) || []).length >= 2);
confere('leitor v1.9: truncado + assunto exato, rolar até a linha, extrair dela',
  leitor.includes('remetenteTruncado') && leitor.includes('assuntoExato') &&
  leitor.includes('rolarAteCodigo') && leitor.includes('extrairCodigoLinha') &&
  leitor.includes('equipe de contas da micr'));

// 21. v2.0: relato dele 20:11 — robô ficava na caixa Principal e não
// clicava nos 3 tracinhos para depois ir a Atualizações. No Gmail
// celular Atualizações fica dentro do menu ☰. Caminho real:
// Principal -> menu 3 tracinhos -> Atualizações -> e-mail -> código.
// NÃO procura e-mail na Principal antes do menu.
let menuTres = new Input({ tagName: 'BUTTON', innerText: '☰', aria: 'Menu principal',
  rect: { width: 48, height: 48, left: 8, top: 120 } });
let btnPesquisar22 = new Input({ tagName: 'BUTTON', innerText: '', aria: 'Pesquisar',
  rect: { width: 48, height: 48, left: 300, top: 120 } });
let linhaPrincipal22 = item('Equipe de contas da Micr. Código de segurança da conta Microsoft pessoal ' + horaOffset(-1));
let cen22 = { body: 'Principal Pesquisar Equipe de contas da Micr. Código de segurança da conta Microsoft pessoal',
  botoes: [btnPesquisar22, menuTres], itens: [linhaPrincipal22], abas: [],
  manterRecup: true, href: 'https://mail.google.com/mail/u/0/' };
delete global.__recupUsados; delete global.__recupAbertoChave;
delete global.__recupMenuAberto; delete global.__recupMenuTentativas;
delete global.__recupEntrouAtualizacoes; delete global.__recupAbaAtualizacoes;
estado = rodarRecup(cen22);
confere('v2.0 Principal: clica nos 3 tracinhos antes de procurar e-mail',
  estado === 'recup-menu' && menuTres.clicado &&
  !btnPesquisar22.clicado && !linhaPrincipal22.clicado);
// Menu abriu: Atualizações aparece no menu; clica nela, ainda sem e-mail
let itemAtualizacoes22 = new Input({ tagName: 'DIV', innerText: 'Atualizações',
  attrs: { role: 'tab', 'aria-selected': 'false' } });
let itemPrincipal22 = new Input({ tagName: 'DIV', innerText: 'Principal',
  attrs: { role: 'tab', 'aria-selected': 'true' } });
cen22.abas = [itemPrincipal22, itemAtualizacoes22];
cen22.body = 'Menu Principal Atualizações Promoções Social';
estado = rodarRecup(cen22);
confere('v2.0 menu aberto: clica em Atualizações, não no e-mail ainda',
  estado === 'recup-atualizacoes' && itemAtualizacoes22.clicado &&
  !itemPrincipal22.clicado && !linhaPrincipal22.clicado);
// Lista de Atualizações: entra no último e-mail da Microsoft e pega o código
cen22.body = 'Atualizações Pesquisar Equipe de contas da Micr. Código de segurança da conta Microsoft pessoal';
estado = rodarRecup(cen22);
confere('v2.0 Atualizações: entra no último e-mail da Equipe de contas da Micr.',
  estado === 'recup-abrindo-email:' + horaOffset(-1) && linhaPrincipal22.clicado);
cen22.itens = [];
cen22.pane = [pane(remetente + ' ' + horaOffset(-1) +
  ' Código de segurança da conta Microsoft pessoal Conta Microsoft ' +
  'Código de segurança: 864209 Se você não reconhece, ignore.')];
cen22.body = 'Código de segurança da conta Microsoft pessoal';
estado = rodarRecup(cen22);
confere('v2.0 caminho completo: pegou o código e volta para o cadastro',
  estado === 'codigo:' + '864209' + '|' + horaOffset(-1));
// Principal sem menu achado: avisa sem procurar e-mail na Principal
let linhaSemMenu = item('Equipe de contas da Micr. Código de segurança da conta Microsoft pessoal ' + horaOffset(-1));
let cenSemMenu = { body: 'Principal Pesquisar', botoes: [btnPesquisar22],
  itens: [linhaSemMenu], abas: [], manterRecup: true,
  href: 'https://mail.google.com/mail/u/0/' };
delete global.__recupMenuTentativas; delete global.__recupEntrouAtualizacoes;
delete global.__recupAbertoChave; delete global.__recupUsados;
estado = rodarRecup(cenSemMenu);
estado = rodarRecup(cenSemMenu);
estado = rodarRecup(cenSemMenu);
confere('v2.0 sem menu: avisa e não procura e-mail na Principal',
  estado === 'recup-menu-nao-achou' && !linhaSemMenu.clicado);
// Java/leitor v2.0: status menu/atualizações, resets, caminho gravado
confere('java v2.0: status abrindo menu 3 tracinhos e clicando Atualizações',
  java.includes('case "recup-menu"') &&
  java.includes('abrindo o menu dos 3 tracinhos') &&
  java.includes('Clicando em Atualizações') &&
  java.includes('case "recup-menu-nao-achou"') &&
  (java.match(/__recupMenuTentativas=0/g) || []).length >= 2 &&
  (java.match(/__recupEntrouAtualizacoes=0/g) || []).length >= 2);
confere('leitor v2.0: menu 3 tracinhos antes de Atualizações, sem buscar na Principal',
  leitor.includes('botaoMenuTresTracinhos') &&
  leitor.includes('menu principal') &&
  leitor.includes('irParaAtualizacoes') &&
  leitor.includes('recup-menu'));


// 22. v2.1: print real dele 20:19 — menu JA aberto mostrando Entrada,
// Principal 99+, Social 5 novas, Promocoes 99+ novas, Atualizacoes
// 1 novas, Marcadores; sem 3 tracinhos na tela. A barra azul dizia que
// nao achou menu nem Atualizacoes porque texto+aria+title repetidos da
// linha passavam do limite de 40 caracteres da v2.0.
let linhaPrincipal23 = new Input({ tagName: 'DIV', innerText: 'Principal\n99+',
  aria: 'Principal, 99+', attrs: { title: 'Principal, 99+' } });
let linhaSocial23 = new Input({ tagName: 'DIV', innerText: 'Social\n5 novas',
  aria: 'Social, 5 novas', attrs: { title: 'Social, 5 novas' } });
let linhaPromocoes23 = new Input({ tagName: 'DIV', innerText: 'Promoções\n99+ novas',
  aria: 'Promoções, 99+ novas', attrs: { title: 'Promoções, 99+ novas' } });
let linhaAtualizacoes23 = new Input({ tagName: 'DIV',
  innerText: 'ⓘ Atualizações\n1 novas', aria: 'Atualizações, 1 novas',
  attrs: { title: 'Atualizações, 1 novas' } });
let listaCategorias23 = new Input({ tagName: 'DIV',
  innerText: 'Entrada Principal 99+ Social 5 novas Promoções 99+ novas Atualizações 1 novas Marcadores' });
let linhaMs23 = item('Equipe de contas da Micr. Código de segurança da conta Microsoft pessoal ' + horaOffset(-1));
let cen23 = { body: 'Entrada Principal 99+ Social 5 novas Promoções 99+ novas Atualizações 1 novas Marcadores',
  abas: [listaCategorias23, linhaPrincipal23, linhaSocial23, linhaPromocoes23, linhaAtualizacoes23],
  botoes: [], itens: [linhaMs23], manterRecup: true,
  href: 'https://mail.google.com/mail/u/0/' };
delete global.__recupUsados; delete global.__recupAbertoChave;
delete global.__recupEntrouAtualizacoes; delete global.__recupAbaAtualizacoes;
global.__recupMenuTentativas = 99; // tentativas antigas nao podem barrar a linha visivel
estado = rodarRecup(cen23);
confere('v2.1 print 20:19: menu aberto, clica na linha Atualizações 1 novas visível',
  estado === 'recup-atualizacoes' && linhaAtualizacoes23.clicado &&
  !listaCategorias23.clicado && !linhaPrincipal23.clicado &&
  !linhaSocial23.clicado && !linhaPromocoes23.clicado && !linhaMs23.clicado);
cen23.body = 'Atualizações Pesquisar Equipe de contas da Micr. Código de segurança da conta Microsoft pessoal';
cen23.abas = [];
estado = rodarRecup(cen23);
confere('v2.1 depois de Atualizações: entra no último e-mail da Equipe de contas da Micr.',
  estado === 'recup-abrindo-email:' + horaOffset(-1) && linhaMs23.clicado);
cen23.itens = [];
cen23.pane = [pane(remetente + ' ' + horaOffset(-1) +
  ' Código de segurança da conta Microsoft pessoal Conta Microsoft ' +
  'Código de segurança: 579310 Se você não reconhece, ignore.')];
cen23.body = 'Código de segurança da conta Microsoft pessoal';
estado = rodarRecup(cen23);
confere('v2.1 caminho do print completo: pegou o código e volta para o cadastro',
  estado === 'codigo:' + '579310' + '|' + horaOffset(-1));
// Menu aberto ainda renderizando a linha: estado proprio, nao "nao achei"
let cen23b = { body: 'Entrada Principal Social Promoções Atualizações Marcadores',
  abas: [linhaPrincipal23], botoes: [], itens: [], manterRecup: true,
  href: 'https://mail.google.com/mail/u/0/' };
delete global.__recupEntrouAtualizacoes; delete global.__recupMenuTentativas;
delete global.__recupUsados; delete global.__recupAbertoChave;
estado = rodarRecup(cen23b);
confere('v2.1 menu aberto sem linha ainda: espera a linha, sem dizer não achei',
  estado === 'recup-menu-aberto');
confere('java v2.2: status menu de categorias já aberto e versão 2.2',
  java.includes('case "recup-menu-aberto"') &&
  java.includes('Menu de categorias já aberto') &&
  java.includes('linha Atualizações visível') &&
  java.includes('Robô Hotmail Superior v2.8'));
confere('leitor v2.1: reconhece categorias abertas e selo novas sem limite de 40',
  leitor.includes('menuCategoriasAberto') &&
  leitor.includes('fontesCurtas') &&
  leitor.includes('alvoClicavelCategoria') &&
  leitor.includes('recup-menu-aberto') &&
  !leitor.includes('ta.length > 40'));


// 23. v2.2: relato dele 20:25 — ultimo e-mail da Microsoft visivel em
// Atualizacoes, "ta na cara dele mas nao clica". Linha real: div comum
// sem papel/link, caixinha a esquerda, remetente truncado, assunto,
// previa, hora e estrela a direita. O robo tem que clicar na LINHA
// INTEIRA (centro seguro), nunca na caixinha/estrela.
let caixinha24 = new Input({ tagName: 'INPUT', type: 'checkbox',
  rect: { width: 24, height: 24, left: 18, top: 430 } });
let remetente24 = new Input({ tagName: 'SPAN', innerText: 'Equipe de contas da Micr.',
  rect: { width: 260, height: 28, left: 56, top: 400 } });
let assunto24 = new Input({ tagName: 'SPAN',
  innerText: 'Código de segurança da conta Microsoft pessoal',
  rect: { width: 300, height: 28, left: 56, top: 432 } });
let previa24 = new Input({ tagName: 'SPAN',
  innerText: 'Conta Microsoft Código de segurança Use o código …',
  rect: { width: 300, height: 28, left: 56, top: 464 } });
let hora24 = new Input({ tagName: 'SPAN', innerText: horaOffset(-1),
  rect: { width: 52, height: 28, left: 430, top: 400 } });
let estrela24 = new Input({ tagName: 'BUTTON', innerText: '☆', aria: 'Estrela',
  rect: { width: 40, height: 40, left: 452, top: 452 } });
let linha24 = new Input({ tagName: 'DIV',
  innerText: 'Equipe de contas da Micr. ' + horaOffset(-1) +
    '\nCódigo de segurança da conta Microsoft pessoal' +
    '\nConta Microsoft Código de segurança Use o código …',
  rect: { width: 500, height: 118, left: 0, top: 388 },
  filhos: [caixinha24, remetente24, assunto24, previa24, hora24, estrela24] });
let google24 = new Input({ tagName: 'DIV',
  innerText: 'Google ' + horaOffset(0) + '\nAlerta de segurança\nNovo login no aparelho',
  rect: { width: 500, height: 118, left: 0, top: 506 } });
let cen24 = { body: 'Atualizações Pesquisar Equipe de contas da Micr. ' +
    'Código de segurança da conta Microsoft pessoal ' + horaOffset(-1),
  abas: [new Input({ tagName: 'DIV', innerText: 'Atualizações',
    attrs: { role: 'tab', 'aria-selected': 'true' } })],
  itens: [], genericos: [linha24, remetente24, assunto24, previa24, google24],
  manterRecup: true, href: 'https://mail.google.com/mail/u/0/' };
delete global.__recupUsados; delete global.__recupAbertoChave;
delete global.__recupAbertoHora; delete global.__recupRecliques;
delete global.__recupCliqueTentativa; delete global.__recupRolagens;
estado = rodarRecup(cen24);
confere('v2.2 linha sem link: reconhece a linha inteira e clica nela',
  estado === 'recup-abrindo-email:' + horaOffset(-1) && linha24.clicado &&
  ['pointerdown', 'mousedown', 'pointerup', 'mouseup']
    .every(t => linha24.eventos.includes(t)));
confere('v2.2 linha sem link: nunca clica na caixinha nem na estrela',
  !caixinha24.clicado && !estrela24.clicado && !google24.clicado);
// Nao abriu: recliques limitados filho de texto -> pai/original ->
// coordenada segura da linha, sem tocar caixinha/estrela.
let pai24 = new Input({ tagName: 'DIV', innerText: linha24.innerText,
  rect: { width: 500, height: 118, left: 0, top: 388 }, filhos: [linha24] });
linha24.parentElement = pai24;
cen24.antes = () => { global.__recupAbertoT = Date.now() - 7000; };
estado = rodarRecup(cen24);
confere('v2.2 reclique 1: filho de texto do assunto, sem caixinha/estrela',
  estado === 'recup-abrindo-email:' + horaOffset(-1) && assunto24.clicado &&
  !caixinha24.clicado && !estrela24.clicado);
estado = rodarRecup(cen24);
confere('v2.2 reclique 2: elemento pai da linha, limitado',
  estado === 'recup-abrindo-email:' + horaOffset(-1) && pai24.clicado &&
  !caixinha24.clicado && !estrela24.clicado);
let ponto24 = new Input({ tagName: 'SPAN',
  innerText: 'Código de segurança da conta Microsoft pessoal',
  rect: { width: 300, height: 28, left: 56, top: 432 } });
cen24.elementoPonto = ponto24;
estado = rodarRecup(cen24);
confere('v2.2 reclique 3: coordenada segura da linha via elementFromPoint',
  estado === 'recup-abrindo-email:' + horaOffset(-1) && ponto24.clicado &&
  !caixinha24.clicado && !estrela24.clicado);
estado = rodarRecup(cen24);
confere('v2.2 recliques limitados: depois de 3 nao clica em loop',
  estado === 'recup-rolando-email:' + horaOffset(-1));
// Abriu de verdade: rola ate a linha do codigo e pega, volta ao cadastro
cen24.antes = null; cen24.genericos = []; cen24.itens = [];
cen24.pane = [pane(remetente + ' ' + horaOffset(-1) +
  ' Código de segurança da conta Microsoft pessoal Conta Microsoft ' +
  'Código de segurança: 112233 Se você não reconhece, ignore.')];
cen24.body = 'Código de segurança da conta Microsoft pessoal';
estado = rodarRecup(cen24);
confere('v2.2 abriu: pegou o código da linha e volta para o cadastro',
  estado === 'codigo:' + '112233' + '|' + horaOffset(-1));
confere('java/leitor v2.2: linha inteira, tentativa resetada, versao atual',
  java.includes('clicando na linha inteira dele') &&
  java.includes('Robô Hotmail Superior v2.8') &&
  (java.match(/__recupCliqueTentativa=0/g) || []).length >= 2 &&
  leitor.includes('linhaPareceEmail') && leitor.includes('pontoSeguroLinha') &&
  leitor.includes('dispararToqueClique') && leitor.includes('elementFromPoint'));


// ===== v2.3: conta pronta salva dados no arquivo contas-salvas.txt =====
// Simula o texto do arquivo com dados ficticios (mesmo formato do Java).
function textoArquivoSimulado(contas) {
  let t = 'Robô Hotmail Superior — contas criadas e salvas\n' +
    'Arquivo: contas-salvas.txt (pasta Downloads)\n' +
    'A senha de cada conta NÃO fica neste arquivo: fica cifrada no armazenamento protegido do Android, só dentro do aplicativo. Para ver a senha guardada, abra o aplicativo e toque em Ver contas salvas.\n';
  for (const c of contas) {
    t += '\n----------------------------------------\n' +
      'E-mail criado: ' + c.email + '\nNome: ' + c.nome + '\nPaís: Brasil\n' +
      'Data de nascimento usada: ' + c.nascimento + '\n' +
      'E-mail de recuperação: ' + c.recuperacao + '\n' +
      'Data/hora da criação: ' + c.criada_em + '\nStatus: pronta\n' +
      'Senha: •••••••• (guardada cifrada no aplicativo, fora deste arquivo)\n';
  }
  return t;
}
const arquivoSimulado = textoArquivoSimulado([{
  email: 'crystian.teste00000@hotmail.com', nome: 'Crystian Teste',
  nascimento: '15/01/1985', recuperacao: 'recuperacao@exemplo.com',
  criada_em: '28/12/2026 20:40' }]);
confere('v2.3 arquivo: tem e-mail, nome, pais, nascimento, recuperacao, data/hora e status',
  ['E-mail criado: crystian.teste00000@hotmail.com', 'Nome: Crystian Teste',
   'País: Brasil', 'Data de nascimento usada: 15/01/1985',
   'E-mail de recuperação: recuperacao@exemplo.com',
   'Data/hora da criação: 28/12/2026 20:40', 'Status: pronta']
   .every(x => arquivoSimulado.includes(x)));
confere('v2.3 arquivo: senha mascarada e explicada, sem senha pura',
  arquivoSimulado.includes('Senha: •••••••• (guardada cifrada no aplicativo, fora deste arquivo)') &&
  arquivoSimulado.includes('A senha de cada conta NÃO fica neste arquivo'));
const trechoArquivo = java.slice(java.indexOf('private String textoArquivoContas'),
                                 java.indexOf('private String salvarContaPronta'));
confere('java v2.3: texto do arquivo nunca usa a senha em memoria',
  !trechoArquivo.includes('senhaContaMemoria') && !trechoArquivo.includes('senha.getText'));
confere('java v2.3: pronto salva no arquivo e limpa senha/codigo da memoria',
  java.includes('String ondeSalvou = salvarContaPronta("pronta");') &&
  java.includes('dados salvos no arquivo contas-salvas.txt') &&
  java.includes('senhaContaMemoria = "";'));
confere('java v2.3: Downloads via MediaStore + fallback pasta do aplicativo',
  java.includes('MediaStore.Downloads.EXTERNAL_CONTENT_URI') &&
  java.includes('Environment.DIRECTORY_DOWNLOADS') &&
  java.includes('getExternalFilesDir'));
confere('java v2.3: senha cifrada AES-GCM com chave no Android Keystore',
  java.includes('AES/GCM/NoPadding') && java.includes('AndroidKeyStore') &&
  java.includes('guardarSenhaProtegida') && java.includes('senha_protegida_'));
confere('java v2.3: botoes ver, baixar/compartilhar e apagar registro',
  java.includes('📂 Ver contas salvas') &&
  java.includes('⬇ Baixar/compartilhar arquivo contas-salvas.txt') &&
  java.includes('🗑 Apagar registro de conta salva') &&
  java.includes('Intent.ACTION_SEND'));
confere('java v2.3: nao salva a mesma conta duas vezes nem duplica registro',
  java.includes('contaSalvaChave') &&
  java.includes('chave.equals(c.optString("email").toLowerCase(Locale.US))') &&
  java.includes('chaveStatus.equals(contaSalvaChave)'));


// ===== v2.4: carregamento infinito depois do captcha (print 20:52) =====
// Ele clicou no captcha e a Microsoft ficou so no logo + "Carregando..."
// girando, em dois celulares e com internet trocada. Antes: aguardando-
// pagina para sempre. Agora: estado proprio + vigia Java de 12s + rotas
// limitadas (recarregar -> conta -> Outlook -> seguranca), sem perder
// cadastro, salvando a conta criada quando houver prova.
estado = rodar({ body: 'Microsoft Carregando...', campos: [], botoes: [] },
  { posCaptcha: true });
confere('v2.4 print 20:52: so Carregando pos-captcha vira estado da vigia',
  estado === 'carregando-pos-captcha');
estado = rodar({ body: 'Microsoft Carregando...', campos: [], botoes: [] });
confere('v2.4 carregando antes do captcha nao dispara vigia pos-captcha',
  estado === 'carregando-pagina');
estado = rodar({ body: 'Vamos provar que você é um ser humano Carregando...',
  campos: [], botoes: [] }, { posCaptcha: true });
confere('v2.4 texto do captcha sem botao segure + girando = carregando',
  estado === 'carregando-pos-captcha');
let btnSegure24 = btn('Pressione e segure');
estado = rodar({ body: 'Vamos provar que você é um ser humano. Pressione e segure o botão Carregando',
  campos: [], botoes: [btnSegure24] }, { posCaptcha: true });
confere('v2.4 botao segure visivel continua captcha manual dele, sem clique',
  estado === 'captcha-manual' && !btnSegure24.clicado);
estado = rodar({ body: 'Microsoft Carregando...', campos: [], botoes: [],
  href: 'https://outlook.live.com/mail/0/' }, { posCaptcha: true });
confere('v2.4 Outlook girando nao e conta pronta',
  estado === 'carregando-pos-captcha');
estado = rodar({ body: 'Sua conta Microsoft crystian.teste99999@hotmail.com Perfil Dispositivos Sair',
  campos: [], botoes: [], href: 'https://account.live.com/' }, { posCaptcha: true });
confere('v2.4 pagina da conta com e-mail gerado prova conta criada',
  estado === 'conta-criada');
estado = rodar({ body: 'Conta Microsoft Entrar com sua conta',
  campos: [new Input({ type: 'email', name: 'loginfmt' })], botoes: [btn('Avançar')],
  href: 'https://account.live.com/' }, { posCaptcha: true });
confere('v2.4 pagina de login generica nao finge conta criada',
  estado !== 'conta-criada');
let campoRec24 = new Input({ type: 'email', name: 'RecoveryEmail' });
let btnRec24 = btn('Enviar código');
estado = rodar({ body: 'Ajude a proteger sua conta. Adicione um endereço de email',
  campos: [campoRec24], botoes: [btnRec24],
  href: 'https://account.live.com/proofs/Manage' }, { posCaptcha: true });
confere('v2.4 rota seguranca cai na recuperacao e preenche/clica',
  estado === 'recuperacao' && campoRec24.value === 'recuperacao@exemplo.com' && btnRec24.clicado);
let campoSenha24 = new Input({ type: 'password', name: 'passwd' });
let btnEntrar24 = btn('Entrar');
estado = rodar({ body: 'Entrar crystian.teste99999@hotmail.com Insira sua senha',
  campos: [campoSenha24], botoes: [btnEntrar24],
  href: 'https://login.live.com/' }, { posCaptcha: true });
confere('v2.4 login pos-captcha preenche senha guardada e prova conta criada',
  estado === 'senha-conta-criada' && campoSenha24.value.length >= 8);

estado = rodar({ body: 'Sua conta Microsoft Perfil Dispositivos Sair',
  campos: [], botoes: [], href: 'https://account.live.com/' }, { posCaptcha: true });
confere('v2.4 conta generica sem e-mail gerado nao salva como criada',
  estado !== 'conta-criada');
estado = rodar({ body: 'Caixa de Entrada Novo email recuperacao@exemplo.com',
  campos: [], botoes: [], href: 'https://outlook.live.com/mail/0/' },
  { posCaptcha: true });
confere('v2.4 caixa da recuperacao nao finge conta nova pronta',
  estado === 'carregando-pos-captcha');
confere('java v2.4: vigia 12s, status em segundos e maximo de rotas',
  java.includes('LIMITE_CARREGANDO_POS_CAPTCHA_MS = 12000') &&
  java.includes('MAX_RECUPERACOES_CARREGANDO = 4') &&
  java.includes('vigiarCarregandoPosCaptcha()') &&
  java.includes('Microsoft carregando há ') &&
  java.includes('sem perder o cadastro'));
confere('java v2.4: rotas recarregar -> conta -> Outlook -> seguranca',
  java.includes('recarregando esta tela da Microsoft') &&
  java.includes('URL_CONTA_MICROSOFT = "https://account.live.com/"') &&
  java.includes('URL_OUTLOOK = "https://outlook.live.com/mail/0/"') &&
  java.includes('URL_SEGURANCA_CONTA = "https://account.live.com/proofs/Manage"') &&
  java.includes('conferindo sua conta em account.live.com') &&
  java.includes('abrindo o Outlook para ver recuperação/caixa de entrada'));
confere('java v2.4: conta criada salva preliminar e pronta atualiza sem duplicar',
  java.includes('salvarContaPronta("criada - recuperação pendente")') &&
  java.includes('salvarContaPronta("pronta")') &&
  java.includes('Conta ja pronta nao volta') &&
  java.includes('contaCriadaSalvaPreliminar'));
confere('java v2.4: e-mail ocupado pos-captcha nao gera outro usuario',
  java.includes('e-mail ocupado e prova de que a conta') &&
  java.includes('abrirRotaPosCaptcha(URL_CONTA_MICROSOFT)'));
confere('java v2.4: popup pos-captcha na mesma tela e UA sem marcador wv',
  java.includes('onCreateWindow') && java.includes('setSupportMultipleWindows(true)') &&
  java.includes('replace("; wv", "")'));
confere('java v2.4: tentar de novo pos-captcha dispara rota imediata limitada',
  java.includes('recuperarCarregandoPosCaptcha(true)') &&
  java.includes('tentativasCarregandoPosCaptcha >= MAX_RECUPERACOES_CARREGANDO'));
confere('java v2.4: versao atual no titulo e motor recebe pos-captcha',
  java.includes('Robô Hotmail Superior v2.8') &&
  java.includes('__POS_CAPTCHA__') && java.includes('captchaVisto = true'));
const manifesto24 = fs.readFileSync(__dirname + '/AndroidManifest.xml', 'utf8');
confere('manifesto atual: versionCode 19 versionName 2.8 instala por cima',
  manifesto24.includes('versionCode="19"') && manifesto24.includes('versionName="2.8"'));



// ===== v2.8: tirar voz e voltar como antes (v2.4) =====
// Pedido dele 21:57: sem assistente de voz, sem lista numerada, sem
// selos 1/2 e sem painel no captcha. Captcha manual dele; correcoes
// boas ficam: vigia 12s/rotas, salvar conta, recuperacao/codigo.
const manifesto28 = fs.readFileSync(__dirname + '/AndroidManifest.xml', 'utf8');
confere('v2.8 sem voz: Java sem TTS, reconhecimento, painel, lista e selos',
  !java.includes('TextToSpeech') && !java.includes('SpeechRecognizer') &&
  !java.includes('RecognizerIntent') && !java.includes('Falar número') &&
  !java.includes('Repetir lista') && !java.includes('painelAcess') &&
  !java.includes('mostrarAssistenteCaptcha') &&
  !java.includes('esconderAssistenteCaptcha') &&
  !java.includes('acessibilidade.js') && !java.includes('robo-acess-selo'));
confere('v2.8 sem voz: asset do assistente fora do APK',
  !fs.existsSync(__dirname + '/assets/acessibilidade.js') &&
  fs.existsSync(__dirname + '/assets/robo.js') &&
  fs.existsSync(__dirname + '/assets/recup.js'));
confere('v2.8 manifesto: sem microfone/servico de voz, versao 19/2.8',
  !manifesto28.includes('RECORD_AUDIO') &&
  !manifesto28.includes('android.speech.RecognitionService') &&
  manifesto28.includes('versionCode="19"') &&
  manifesto28.includes('versionName="2.8"'));
confere('v2.8 captcha manual como v2.4: bonequinho + segurar, robo continua',
  java.includes('Verificação humana é sua parte: clique no bonequinho') &&
  java.includes('Quando passar, o robô continua sozinho na recuperação') &&
  java.includes('6. Verificação humana manual: bonequinho e Pressione e segure') &&
  java.includes('setContentView(raiz)'));
confere('v2.8 mantem correcoes boas: vigia 12s/4 rotas e salvar conta',
  java.includes('LIMITE_CARREGANDO_POS_CAPTCHA_MS = 12000') &&
  java.includes('MAX_RECUPERACOES_CARREGANDO = 4') &&
  java.includes('salvarContaPronta("criada - recuperação pendente")') &&
  java.includes('salvarContaPronta("pronta")') &&
  java.includes('contas-salvas.txt') &&
  java.includes('📂 Ver contas salvas'));
confere('v2.8 mantem recuperacao/codigo: Atualizacoes, menu e ultimo Microsoft',
  java.includes('iniciarBuscaCodigoVisivel') &&
  fs.readFileSync(__dirname + '/assets/recup.js', 'utf8').includes('Atualizações'));
console.log('\nResultado simulado: ' + passou + ' passaram, ' + falhou + ' falharam');
process.exit(falhou ? 1 : 0);
