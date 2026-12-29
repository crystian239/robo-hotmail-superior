// Ambiente de teste v2.8: tirar voz e voltar como antes (v2.4).
// Confere no fonte real: sem assistente de voz, sem lista numerada, sem
// selos 1/2, sem painel no captcha, sem permissao de microfone e sem o
// asset do assistente. Captcha manual dele (bonequinho + segurar) e as
// correcoes boas ficam: vigia 12s/4 rotas, salvar conta no arquivo,
// recuperacao/codigo pela caixa Atualizacoes. Nao prova o celular dele.
const fs = require('fs');
const path = require('path');
const RAIZ = path.join(__dirname, '..');
const java = fs.readFileSync(
  path.join(RAIZ, 'src/com/crystian/robohotmail/MainActivity.java'), 'utf8');
const manifesto = fs.readFileSync(path.join(RAIZ, 'AndroidManifest.xml'), 'utf8');
const robo = fs.readFileSync(path.join(RAIZ, 'assets/robo.js'), 'utf8');
const recup = fs.readFileSync(path.join(RAIZ, 'assets/recup.js'), 'utf8');

let passou = 0, falhou = 0;
function confere(nome, ok) {
  console.log((ok ? '✅ ' : '❌ ') + nome);
  if (ok) passou++; else falhou++;
}
confere('sem voz: Java sem TTS/reconhecimento/botoes de falar',
  !java.includes('TextToSpeech') && !java.includes('SpeechRecognizer') &&
  !java.includes('RecognizerIntent') && !java.includes('Falar número') &&
  !java.includes('Repetir lista'));
confere('sem lista/selos/painel: nada de assistente no captcha',
  !java.includes('painelAcess') && !java.includes('mostrarAssistenteCaptcha') &&
  !java.includes('esconderAssistenteCaptcha') &&
  !java.includes('acessibilidade.js') && !java.includes('robo-acess-selo') &&
  !fs.existsSync(path.join(RAIZ, 'assets/acessibilidade.js')));
confere('manifesto sem microfone/servico de voz, versao 19/2.8',
  !manifesto.includes('RECORD_AUDIO') &&
  !manifesto.includes('android.speech.RecognitionService') &&
  manifesto.includes('versionCode="19"') &&
  manifesto.includes('versionName="2.8"'));
confere('captcha manual como v2.4: barra manda bonequinho + segurar',
  java.includes('Verificação humana é sua parte: clique no bonequinho') &&
  java.includes('depois pressione e segure') &&
  java.includes('Quando passar, o robô continua sozinho na recuperação') &&
  robo.includes("return 'captcha-manual'"));
confere('tela volta ao normal: setContentView(raiz), sem palco sobreposto',
  java.includes('setContentView(raiz)') && !java.includes('FrameLayout palco'));
confere('correcoes boas ficam: vigia 12s, 4 rotas, popup mesma tela',
  java.includes('LIMITE_CARREGANDO_POS_CAPTCHA_MS = 12000') &&
  java.includes('MAX_RECUPERACOES_CARREGANDO = 4') &&
  java.includes('onCreateWindow'));
confere('correcoes boas ficam: salvar conta e botoes de contas salvas',
  java.includes('contas-salvas.txt') &&
  java.includes('salvarContaPronta("criada - recuperação pendente")') &&
  java.includes('salvarContaPronta("pronta")') &&
  java.includes('📂 Ver contas salvas') &&
  java.includes('Baixar/compartilhar arquivo contas-salvas.txt'));
confere('correcoes boas ficam: recuperacao/codigo Atualizacoes/menu',
  recup.includes('Atualizações') && java.includes('iniciarBuscaCodigoVisivel'));

const mapa = {
  ambiente: 'PC, fonte real v2.8 (Java/manifesto/assets), sem voz/lista/selos/painel',
  captcha: 'manual dele: bonequinho + Pressione e segure; robo continua depois',
  mantido: 'vigia 12s/4 rotas, salvar conta no arquivo, recuperacao/codigo Atualizacoes',
  passou, falhou,
  naoProva: 'captcha/Microsoft reais so o celular dele prova'
};
fs.writeFileSync(path.join(__dirname, 'sem-voz-v28.json'),
  JSON.stringify(mapa, null, 2));
console.log('\nResultado ambiente sem voz v2.8: ' + passou +
  ' passaram, ' + falhou + ' falharam');
process.exit(falhou ? 1 : 0);
