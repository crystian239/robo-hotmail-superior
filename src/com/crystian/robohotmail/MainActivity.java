package com.crystian.robohotmail;

import android.app.Activity;
import android.app.AlertDialog;
import android.content.ClipData;
import android.content.ContentResolver;
import android.content.ContentValues;
import android.content.Intent;
import android.database.Cursor;
import android.net.Uri;
import android.os.Build;
import android.os.Environment;
import android.provider.MediaStore;
import android.security.keystore.KeyGenParameterSpec;
import android.security.keystore.KeyProperties;
import android.util.Base64;
import android.content.ClipboardManager;
import android.content.Context;
import android.content.SharedPreferences;
import android.graphics.Bitmap;
import android.graphics.Color;
import android.os.Bundle;
import android.os.Handler;
import android.os.Message;
import android.os.Looper;
import android.os.SystemClock;
import android.text.InputType;
import android.view.MotionEvent;
import android.view.View;
import android.webkit.CookieManager;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebChromeClient;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Button;
import android.widget.EditText;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import android.widget.TextView;
import android.widget.Toast;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.File;
import java.io.FileOutputStream;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;
import java.security.KeyStore;
import java.text.SimpleDateFormat;
import java.util.Date;
import java.util.Locale;

import javax.crypto.Cipher;
import javax.crypto.KeyGenerator;
import javax.crypto.SecretKey;
import javax.crypto.spec.GCMParameterSpec;

import java.io.BufferedReader;
import java.io.InputStreamReader;
import java.util.Random;

public class MainActivity extends Activity {
    private static final String URL_OFICIAL = "https://signup.live.com/signup";
    private static final String URL_CONTA_MICROSOFT = "https://account.live.com/";
    private static final String URL_OUTLOOK = "https://outlook.live.com/mail/0/";
    private static final String URL_SEGURANCA_CONTA = "https://account.live.com/proofs/Manage";
    // v2.8: sem assistente de voz, sem lista numerada, sem selos e sem
    // painel no captcha. Volta como na v2.4: verificacao humana manual
    // dele (bonequinho + Pressione e segure) e o robo continua depois.
    // v2.4: depois do captcha, "Carregando..." infinito nao espera para
    // sempre. Vigia curto com rotas limitadas e status em segundos.
    private static final long LIMITE_CARREGANDO_POS_CAPTCHA_MS = 12000;
    private static final int MAX_RECUPERACOES_CARREGANDO = 4;
    private static final long CAPTCHA_SEGURAR_MS = 3500;
    private static final long CAPTCHA_TOQUE_MS = 80;
    private static final long CAPTCHA_ESPERA_BONECO_SEGURE_MS = 900;
    private final String[] etapas = {
        "1. Clicar em Criar conta na página oficial",
        "2. Usuário inventado pelo robô",
        "3. Domínio @hotmail.com (ou @outlook.com)",
        "4. Senha que você define no aplicativo",
        "5. Nome, país Brasil e data de nascimento",
        "6. Verificação humana manual: bonequinho e Pressione e segure",
        "7. E-mail de recuperação",
        "8. Código: robô pega sozinho do último e-mail da Microsoft na recuperação",
        "9. Conta pronta e salva no arquivo contas-salvas.txt"
    };
    private SharedPreferences prefs;
    private int etapa;
    private EditText usuario, nome, nascimento, recuperacao, senha, codigo;
    private TextView status, emailGerado, lista;
    private Button dominioBtn, pausarBtn, alternarBtn, tentarBtn, comecarBtn;
    private Button entrarRecupBtn, desconectarRecupBtn, voltarRoboBtn;
    private TextView statusRecup;
    private LinearLayout raiz;
    private boolean hotmail = true;
    private WebView web;
    private WebView webRecup;
    private int telaAtual = 0; // 0 formulario, 1 pagina do robo, 2 email de recuperacao
    private boolean recupLogado = false;
    private boolean recupBuscando = false;
    private long recupUltimaBusca = 0;
    private String codigoEvitar = ""; // so memoria: codigo recusado nao e pego de novo
    // v2.3: senha da conta em criacao fica SO em memoria ate a conta ficar
    // pronta; ai e cifrada no armazenamento protegido do Android (Keystore).
    // Nunca vai para o arquivo txt nem para log.
    private String senhaContaMemoria = "";
    private String contaSalvaChave = ""; // evita salvar a mesma conta 2x
    // v1.6: hora em que o robo pediu o codigo. O leitor da recuperacao so
    // aceita e-mail oficial da Microsoft DEPOIS disso, o mais recente pela
    // hora (a v1.5 pegava numero solto/antigo da caixa: "codigo de nao sei onde").
    private long codigoPedidoEm = 0;
    private String codigoEmailHora = ""; // HH:MM do e-mail usado, sem o codigo
    // v1.7: a busca do codigo e VISIVEL. A v1.6 sondava a segunda WebView
    // escondida (GONE) e nem sondava se o sinal recupLogado estivesse falso:
    // para ele, o robo "nao entrava la". Agora, ao chegar na etapa do
    // codigo, o app mostra a caixa de recuperacao, atualiza, abre o ultimo
    // e-mail da Microsoft e volta sozinho para o cadastro.
    private boolean buscaCodigoVisivel = false;
    private boolean recupCarregando = false;
    private boolean recupAguardandoLogin = false;
    private int recupRecarregamentos = 0;
    private ScrollView scrollForm;
    private boolean webAberta = false;
    private boolean robotAtivo = false;
    private boolean pausado = false;
    private boolean mostrandoForm = true;
    private int tentativasEmail = 0;
    private String ultimoEstado = "";
    private String motorCache = null;
    private boolean motorRodando = false;
    private long motorDesde = 0;
    private boolean iniciando = false;
    // v2.4: vigia do carregamento infinito depois da verificacao humana.
    private boolean captchaVisto = false;
    private boolean captchaAutoFeito = false;
    private String acessCache = null;
    private long carregandoPosCaptchaDesde = 0;
    private int tentativasCarregandoPosCaptcha = 0;
    private boolean contaCriadaSalvaPreliminar = false;
    private final Handler handler = new Handler(Looper.getMainLooper());
    private final Runnable ciclo = new Runnable() {
        @Override public void run() {
            if (!robotAtivo) return;
            try {
                if (motorRodando && System.currentTimeMillis() - motorDesde > 5000) motorRodando = false;
                if (!pausado && webAberta) rodarMotor();
                if (!pausado && "aguardando-codigo".equals(ultimoEstado)
                        && codigo.getText().toString().trim().length() < 6) {
                    if (!buscaCodigoVisivel) iniciarBuscaCodigoVisivel();
                    else buscarCodigoRecup();
                }
                if (!pausado) vigiarCarregandoPosCaptcha();
            } catch (Throwable t) {
                motorRodando = false;
                status.setText("⚠️ O robô tropeçou numa etapa, mas o aplicativo continua aberto. Toque em Tentar de novo.");
            } finally {
                if (robotAtivo) handler.postDelayed(this, 2000);
            }
        }
    };

    @Override public void onCreate(Bundle b) {
        super.onCreate(b);
        prefs = getSharedPreferences("robo_hotmail", MODE_PRIVATE);
        etapa = prefs.getInt("etapa", 0);
        hotmail = prefs.getBoolean("hotmail", true);
        montarTela();
        if (prefs.getString("usuario", "").isEmpty()) gerarUsuario();
        carregarCampos();
        recupLogado = prefs.getBoolean("recup_logado", false);
        atualizar();
        atualizarStatusRecup();
        status.setText("🤖 Confira os dados, digite a senha no campo acima e toque em Começar. O robô avança as etapas sozinho.");
    }

    private TextView texto(String s, int sp, int cor, boolean negrito) {
        TextView t = new TextView(this); t.setText(s); t.setTextSize(sp); t.setTextColor(cor);
        if (negrito) t.setTypeface(android.graphics.Typeface.DEFAULT_BOLD);
        t.setPadding(0, 8, 0, 8); return t;
    }
    private EditText campo(String dicaTxt) {
        EditText e = new EditText(this); e.setHint(dicaTxt); e.setSingleLine(true);
        e.setTextColor(Color.rgb(20, 30, 45)); e.setHintTextColor(Color.GRAY);
        e.setBackgroundColor(Color.WHITE); e.setPadding(24, 18, 24, 18);
        LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(-1, -2);
        lp.setMargins(0, 6, 0, 6); e.setLayoutParams(lp);
        return e;
    }
    private Button botao(String s, int cor) {
        Button btn = new Button(this); btn.setText(s); btn.setTextColor(Color.WHITE); btn.setAllCaps(false);
        btn.setBackgroundColor(cor); btn.setPadding(20, 18, 20, 18);
        LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(-1, -2);
        lp.setMargins(0, 7, 0, 7); btn.setLayoutParams(lp);
        return btn;
    }

    private void montarTela() {
        raiz = new LinearLayout(this); raiz.setOrientation(LinearLayout.VERTICAL);
        raiz.setBackgroundColor(Color.rgb(235, 244, 255));

        LinearLayout topo = new LinearLayout(this); topo.setOrientation(LinearLayout.VERTICAL);
        topo.setBackgroundColor(Color.rgb(0, 90, 180)); topo.setPadding(36, 26, 36, 18);
        topo.addView(texto("🤖 Robô Hotmail Superior v2.8", 24, Color.WHITE, true));
        topo.addView(texto("Uma conta por vez • no captcha você clica no bonequinho e segura; o código o robô pega na recuperação", 14, Color.WHITE, false));
        raiz.addView(topo);

        status = texto("", 16, Color.WHITE, true);
        status.setBackgroundColor(Color.rgb(20, 60, 110));
        status.setPadding(36, 20, 36, 20);
        raiz.addView(status);

        // Barra compacta sempre visível: senha e código só em memória temporária
        LinearLayout barra = new LinearLayout(this); barra.setOrientation(LinearLayout.VERTICAL);
        barra.setPadding(36, 10, 36, 4);
        LinearLayout linhaCampos = new LinearLayout(this); linhaCampos.setOrientation(LinearLayout.HORIZONTAL);
        senha = campo("Senha que você define");
        senha.setInputType(InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_VARIATION_PASSWORD);
        codigo = campo("Código do e-mail");
        codigo.setInputType(InputType.TYPE_CLASS_NUMBER | InputType.TYPE_NUMBER_VARIATION_PASSWORD); // codigo nao aparece na tela
        linhaCampos.addView(senha, new LinearLayout.LayoutParams(0, -2, 1.4f));
        LinearLayout.LayoutParams lpCod = new LinearLayout.LayoutParams(0, -2, 1f);
        lpCod.setMargins(16, 6, 0, 6);
        linhaCampos.addView(codigo, lpCod);
        barra.addView(linhaCampos);
        LinearLayout linhaBotoes = new LinearLayout(this); linhaBotoes.setOrientation(LinearLayout.HORIZONTAL);
        pausarBtn = botao("⏸ Pausar robô", Color.rgb(120, 120, 120));
        pausarBtn.setOnClickListener(v -> {
            pausado = !pausado;
            pausarBtn.setText(pausado ? "▶ Continuar robô" : "⏸ Pausar robô");
            if (!pausado) status.setText("🤖 Robô continuando sozinho...");
        });
        alternarBtn = botao("📝 Formulário", Color.rgb(90, 90, 160));
        alternarBtn.setOnClickListener(v -> {
            if (buscaCodigoVisivel && telaAtual == 2
                    && "aguardando-codigo".equals(ultimoEstado)) {
                status.setText("📧 O robô está na caixa de recuperação pegando o código. Não precisa tocar em nada: ele volta sozinho para o cadastro.");
                return;
            }
            alternarTela(!mostrandoForm);
        });
        tentarBtn = botao("↻ Tentar de novo", Color.rgb(200, 120, 0));
        tentarBtn.setOnClickListener(v -> tentarDeNovo());
        pausarBtn.setTextSize(13); alternarBtn.setTextSize(13); tentarBtn.setTextSize(13);
        linhaBotoes.addView(pausarBtn, new LinearLayout.LayoutParams(0, -2, 1));
        LinearLayout.LayoutParams lpAlt = new LinearLayout.LayoutParams(0, -2, 1);
        lpAlt.setMargins(12, 7, 0, 7);
        linhaBotoes.addView(alternarBtn, lpAlt);
        LinearLayout.LayoutParams lpTent = new LinearLayout.LayoutParams(0, -2, 1);
        lpTent.setMargins(12, 7, 0, 7);
        linhaBotoes.addView(tentarBtn, lpTent);
        barra.addView(linhaBotoes);
        LinearLayout linhaRecup = new LinearLayout(this); linhaRecup.setOrientation(LinearLayout.HORIZONTAL);
        entrarRecupBtn = botao("📧 Entrar no e-mail de recuperação", Color.rgb(0, 120, 215));
        entrarRecupBtn.setTextSize(13);
        entrarRecupBtn.setOnClickListener(v -> abrirRecuperacao());
        desconectarRecupBtn = botao("🔌 Desconectar recuperação", Color.rgb(150, 60, 60));
        desconectarRecupBtn.setTextSize(13);
        desconectarRecupBtn.setOnClickListener(v -> desconectarRecuperacao());
        linhaRecup.addView(entrarRecupBtn, new LinearLayout.LayoutParams(0, -2, 1.3f));
        LinearLayout.LayoutParams lpDesc = new LinearLayout.LayoutParams(0, -2, 1f);
        lpDesc.setMargins(12, 7, 0, 7);
        linhaRecup.addView(desconectarRecupBtn, lpDesc);
        barra.addView(linhaRecup);
        voltarRoboBtn = botao("✅ Já entrei: voltar para o robô", Color.rgb(0, 150, 80));
        voltarRoboBtn.setVisibility(View.GONE);
        voltarRoboBtn.setOnClickListener(v -> {
            if ("aguardando-codigo".equals(ultimoEstado)
                    && codigo.getText().toString().trim().length() < 6) {
                // No meio da etapa do codigo: confirma a sessao e CONTINUA na
                // caixa visivel procurando; nao volta para o cadastro sem codigo.
                buscaCodigoVisivel = true;
                recupAguardandoLogin = false;
                status.setText("📧 Conferindo se você entrou: abrindo a caixa de recuperação e procurando o último e-mail da Microsoft depois das " + horaPedido() + "...");
                String atual = webRecup.getUrl();
                if (atual == null || atual.equals("about:blank")
                        || atual.contains("accounts.google.com")
                        || atual.contains("login.live.com")
                        || atual.contains("login.microsoftonline.com")) {
                    recupCarregando = true;
                    webRecup.loadUrl(urlCaixaRecuperacao());
                } else {
                    recupUltimaBusca = 0;
                    sondarRecuperacao(true);
                }
                return;
            }
            sondarRecuperacao(true);
            alternarTela(!webAberta);
            if (webAberta) status.setText("🤖 Voltando para o robô. Quando o código chegar, ele pega sozinho no e-mail de recuperação.");
        });
        barra.addView(voltarRoboBtn);
        raiz.addView(barra);


        // Formulário rolável (some quando o robô está na página, sem cortar nada)
        scrollForm = new ScrollView(this);
        LinearLayout painel = new LinearLayout(this); painel.setOrientation(LinearLayout.VERTICAL);
        painel.setPadding(36, 16, 36, 36);
        scrollForm.addView(painel);
        raiz.addView(scrollForm, new LinearLayout.LayoutParams(-1, 0, 1));

        painel.addView(texto("Usuário inventado", 15, Color.DKGRAY, true));
        usuario = campo("ex.: crystian.teste12345"); painel.addView(usuario);
        dominioBtn = botao("", Color.rgb(0, 120, 215));
        dominioBtn.setOnClickListener(v -> { hotmail = !hotmail; salvar(); atualizar(); });
        painel.addView(dominioBtn);
        emailGerado = texto("", 16, Color.rgb(0, 90, 180), true);
        emailGerado.setSingleLine(false);
        painel.addView(emailGerado);
        Button gerar = botao("🎲 Gerar outro usuário", Color.rgb(90, 90, 160));
        gerar.setOnClickListener(v -> { gerarUsuario(); atualizar(); toast("Usuário novo gerado"); });
        painel.addView(gerar);
        Button copiar = botao("📋 Copiar e-mail gerado", Color.rgb(0, 150, 110));
        copiar.setOnClickListener(v -> copiar(email()));
        painel.addView(copiar);

        painel.addView(texto("Nome na conta", 15, Color.DKGRAY, true));
        nome = campo("Nome e sobrenome"); painel.addView(nome);
        painel.addView(texto("País: Brasil", 16, Color.rgb(40, 55, 75), true));
        painel.addView(texto("Data de nascimento (dd/mm/aaaa)", 15, Color.DKGRAY, true));
        nascimento = campo("15/01/1985"); painel.addView(nascimento);
        painel.addView(texto("E-mail de recuperação", 15, Color.DKGRAY, true));
        recuperacao = campo("seu e-mail de recuperação"); painel.addView(recuperacao);
        statusRecup = texto("", 14, Color.rgb(0, 70, 140), true);
        painel.addView(statusRecup);
        painel.addView(texto("Toque em \u201cEntrar no e-mail de recuperação\u201d aqui em cima e faça login uma vez na página oficial do provedor (Gmail/Outlook). A sessão fica guardada pelo Android; o aplicativo não pede nem guarda sua senha. Depois, quando a Microsoft enviar o código, o robô abre o último e-mail da Microsoft (pela hora, depois do pedido), pega o código sozinho e preenche as 6 caixinhas sem mostrar o código.", 14, Color.rgb(40, 55, 75), false));

        comecarBtn = botao("🤖 Começar: robô avança sozinho", Color.rgb(0, 150, 80));
        comecarBtn.setTextSize(18);
        comecarBtn.setOnClickListener(v -> comecarRobo());
        painel.addView(comecarBtn);

        painel.addView(texto("Etapas que o robô faz sozinho", 18, Color.rgb(0, 70, 140), true));
        lista = texto("", 15, Color.rgb(40, 55, 75), false); painel.addView(lista);

        painel.addView(texto("Contas salvas no arquivo", 18, Color.rgb(0, 70, 140), true));
        painel.addView(texto("Quando a conta fica pronta, o robô salva sozinho os dados dela no arquivo contas-salvas.txt na pasta Downloads: e-mail criado, nome, país, data de nascimento usada, e-mail de recuperação, data/hora da criação e status pronta. A senha NÃO vai para o arquivo: fica cifrada no armazenamento protegido do Android, só neste aplicativo.", 14, Color.rgb(40, 55, 75), false));
        Button verContas = botao("📂 Ver contas salvas", Color.rgb(0, 120, 215));
        verContas.setOnClickListener(v -> verContasSalvas());
        painel.addView(verContas);
        Button compartilharArquivo = botao("⬇ Baixar/compartilhar arquivo contas-salvas.txt", Color.rgb(0, 150, 110));
        compartilharArquivo.setOnClickListener(v -> compartilharArquivoContas());
        painel.addView(compartilharArquivo);
        Button apagarRegistro = botao("🗑 Apagar registro de conta salva", Color.rgb(150, 60, 60));
        apagarRegistro.setOnClickListener(v -> apagarRegistroConta());
        painel.addView(apagarRegistro);

        Button recomecar = botao("↺ Recomeçar (nova conta, com confirmação)", Color.rgb(180, 70, 70));
        recomecar.setOnClickListener(v -> new AlertDialog.Builder(this)
            .setTitle("Recomeçar?")
            .setMessage("Só depois de terminar a conta atual. Uma conta por vez, sem criação em massa.")
            .setNegativeButton("Cancelar", null)
            .setPositiveButton("Recomeçar", (d, w) -> {
                pararRobo(); etapa = 0; tentativasEmail = 0;
                codigoPedidoEm = 0; codigoEvitar = ""; codigoEmailHora = "";
                buscaCodigoVisivel = false; recupAguardandoLogin = false; recupRecarregamentos = 0;
                captchaVisto = false; captchaAutoFeito = false; carregandoPosCaptchaDesde = 0;
                tentativasCarregandoPosCaptcha = 0; contaCriadaSalvaPreliminar = false;
                senha.setText(""); codigo.setText(""); senhaContaMemoria = ""; contaSalvaChave = "";
                gerarUsuario(); salvar(); atualizar();
                alternarTela(true);
            }).show());
        painel.addView(recomecar);
        painel.addView(texto("Segurança: o código fica só na memória temporária e nunca é salvo. A senha da conta pronta fica cifrada no armazenamento protegido do Android, nunca em texto puro nem no arquivo txt.", 14, Color.rgb(150, 40, 40), true));

        web = criarWebView();
        raiz.addView(web, new LinearLayout.LayoutParams(-1, 0, 1));
        webRecup = criarWebViewRecup();
        raiz.addView(webRecup, new LinearLayout.LayoutParams(-1, 0, 1));
        setContentView(raiz);
    }

    private WebView criarWebView() {
        WebView w = new WebView(this);
        WebSettings s = w.getSettings();
        s.setJavaScriptEnabled(true); s.setDomStorageEnabled(true);
        s.setLoadWithOverviewMode(true); s.setUseWideViewPort(true);
        // A Microsoft pode tratar WebView embutida ("; wv") diferente e
        // travar no redirecionamento pos-captcha. Usa UA Chrome comum do
        // proprio aparelho, sem inventar aparelho nem esconder login.
        try {
            String ua = s.getUserAgentString();
            if (ua != null) s.setUserAgentString(ua.replace("; wv", "").replace(" Version/4.0", ""));
        } catch (Throwable ignored) {}
        s.setJavaScriptCanOpenWindowsAutomatically(true);
        s.setSupportMultipleWindows(true);
        if (Build.VERSION.SDK_INT >= 21) {
            try { s.setMixedContentMode(WebSettings.MIXED_CONTENT_COMPATIBILITY_MODE); } catch (Throwable ignored) {}
        }
        CookieManager.getInstance().setAcceptCookie(true);
        try { CookieManager.getInstance().setAcceptThirdPartyCookies(w, true); } catch (Throwable ignored) {}
        w.setWebChromeClient(new WebChromeClient() {
            @Override public boolean onCreateWindow(WebView view, boolean isDialog,
                    boolean isUserGesture, Message resultMsg) {
                // Redirecionamento pos-captcha em janela nova abre NA MESMA
                // tela do robo; sem isso podia ficar so no Carregando.
                try {
                    WebView.WebViewTransport transporte = (WebView.WebViewTransport) resultMsg.obj;
                    transporte.setWebView(view);
                    resultMsg.sendToTarget();
                    return true;
                } catch (Throwable t) { return false; }
            }
        });
        w.setWebViewClient(new WebViewClient() {
            @Override public void onPageStarted(WebView view, String url, Bitmap favicon) {
                if (captchaVisto && carregandoPosCaptchaDesde == 0
                        && !buscaCodigoVisivel && telaAtual == 1) {
                    carregandoPosCaptchaDesde = System.currentTimeMillis();
                }
            }
            @Override public void onPageFinished(WebView view, String url) {
                try { CookieManager.getInstance().flush(); } catch (Throwable ignored) {}
                try { if (robotAtivo && !pausado) rodarMotor(); } catch (Throwable t) { motorRodando = false; }
            }
            @Override public void onReceivedError(WebView view, WebResourceRequest req, WebResourceError err) {
                if (req != null && req.isForMainFrame()) {
                    motorRodando = false;
                    if (captchaVisto && !buscaCodigoVisivel) {
                        // Erro depois do captcha: nao espera o limite inteiro;
                        // a vigia tenta a proxima rota em poucos segundos.
                        carregandoPosCaptchaDesde = System.currentTimeMillis()
                            - LIMITE_CARREGANDO_POS_CAPTCHA_MS + 3000;
                        status.setText("⚠️ A página da Microsoft falhou depois da verificação humana. O cadastro está guardado: em poucos segundos o robô tenta outra rota sozinho, sem começar do zero.");
                    } else {
                        status.setText("⚠️ A página oficial não carregou (internet ou Microsoft fora do ar). O aplicativo continua aberto: confira a internet e toque em Tentar de novo.");
                    }
                }
            }
            @Override public boolean onRenderProcessGone(WebView view, RenderProcessGoneDetail detail) {
                // A pagina quebrou por dentro: troca a WebView sem fechar o aplicativo.
                try {
                    boolean continuarPosCaptcha = captchaVisto && view == web;
                    if (!continuarPosCaptcha) { pararRobo(); webAberta = false; }
                    motorRodando = false;
                    int idx = raiz.indexOfChild(view);
                    raiz.removeView(view);
                    try { view.destroy(); } catch (Throwable ignored) {}
                    if (view == webRecup) {
                        webRecup = criarWebViewRecup();
                        webRecup.setVisibility(telaAtual == 2 ? View.VISIBLE : View.GONE);
                        raiz.addView(webRecup, idx < 0 ? raiz.getChildCount() : idx, new LinearLayout.LayoutParams(-1, 0, 1));
                        status.setText("⚠️ A página do e-mail de recuperação quebrou e foi trocada sem fechar o aplicativo. Toque em Entrar no e-mail de recuperação para continuar.");
                        return true;
                    }
                    web = criarWebView();
                    web.setVisibility(mostrandoForm ? View.GONE : View.VISIBLE);
                    raiz.addView(web, idx < 0 ? raiz.getChildCount() : idx, new LinearLayout.LayoutParams(-1, 0, 1));
                    if (continuarPosCaptcha) {
                        webAberta = true; robotAtivo = true; pausado = false;
                        carregandoPosCaptchaDesde = System.currentTimeMillis();
                        status.setText("⚠️ A página da Microsoft quebrou depois da verificação humana e foi trocada sem fechar. Conferindo sua conta em account.live.com, sem perder o cadastro...");
                        web.loadUrl(URL_CONTA_MICROSOFT);
                        handler.removeCallbacks(ciclo);
                        handler.postDelayed(ciclo, 2000);
                    } else {
                        status.setText("⚠️ A página da Microsoft quebrou e foi trocada sem fechar o aplicativo. Toque em Tentar de novo para continuar.");
                    }
                } catch (Throwable t) {
                    status.setText("⚠️ A página quebrou. Toque em Tentar de novo.");
                }
                return true;
            }
        });
        w.setVisibility(View.GONE);
        return w;
    }

    private void alternarTela(boolean mostrarForm) {
        mostrandoForm = mostrarForm;
        telaAtual = mostrarForm ? 0 : 1;
        scrollForm.setVisibility(mostrarForm ? View.VISIBLE : View.GONE);
        web.setVisibility(mostrarForm ? View.GONE : View.VISIBLE);
        if (webRecup != null) webRecup.setVisibility(View.GONE);
        if (voltarRoboBtn != null) voltarRoboBtn.setVisibility(View.GONE);
        alternarBtn.setText(mostrarForm ? "🌐 Página do robô" : "📝 Formulário");
        // Trava anti-recursao: comecarRobo marca webAberta/iniciando ANTES de
        // chamar alternarTela, entao esta linha nunca chama de volta em loop.
        if (!mostrarForm && !webAberta && !iniciando) comecarRobo();
    }

    private void comecarRobo() {
        if (iniciando) return;
        try {
            salvar(); atualizar();
            if (senha.getText().toString().length() < 8) {
                toast("Defina uma senha com pelo menos 8 caracteres no campo acima");
                status.setText("🔐 Primeiro digite a senha que você quer no campo \"Senha que você define\" aqui em cima. Ela fica só na memória temporária.");
                senha.requestFocus();
                return;
            }
            iniciando = true;
            // ORDEM CORRIGIDA (causa do fechamento na v1.1): marcar aberta/ativo
            // ANTES de alternar a tela. Antes, alternarTela chamava comecarRobo
            // de volta sem parar ate estourar a pilha e fechar o aplicativo.
            webAberta = true;
            robotAtivo = true;
            pausado = false;
            pausarBtn.setText("⏸ Pausar robô");
            senhaContaMemoria = senha.getText().toString();
            contaSalvaChave = "";
            tentativasEmail = 0;
            codigoPedidoEm = 0; codigoEvitar = ""; codigoEmailHora = "";
                buscaCodigoVisivel = false; recupAguardandoLogin = false; recupRecarregamentos = 0;
                captchaVisto = false; captchaAutoFeito = false; carregandoPosCaptchaDesde = 0;
                tentativasCarregandoPosCaptcha = 0; contaCriadaSalvaPreliminar = false;
            codigo.setText("");
            try {
                webRecup.evaluateJavascript(
                    "window.__recupUsados=[];window.__recupAbertoChave='';" +
                    "window.__recupAbertoHora=0;window.__recupAbertoT=0;" +
                    "window.__recupAtualizouT=0;window.__recupAtualizacoes=0;window.__recupAbaAtualizacoes=0;window.__recupMenuAberto=0;window.__recupMenuTentativas=0;window.__recupEntrouAtualizacoes=0;window.__recupRolagens=0;window.__recupRecliques=0;window.__recupCliqueTentativa=0;", null);
            } catch (Throwable ignored) {}
            ultimoEstado = "";
            motorRodando = false;
            alternarTela(false);
            status.setText("🤖 Robô trabalhando sozinho: abrindo a página oficial e avançando as etapas...");
            web.loadUrl(URL_OFICIAL);
            handler.removeCallbacks(ciclo);
            handler.postDelayed(ciclo, 2000);
        } catch (Throwable t) {
            robotAtivo = false;
            status.setText("⚠️ Não consegui começar agora, mas o aplicativo continua aberto. Toque em Tentar de novo.");
        } finally {
            iniciando = false;
        }
    }

    private void tentarDeNovo() {
        try {
            if ("aguardando-codigo".equals(ultimoEstado)
                    && codigo.getText().toString().trim().length() < 6) {
                pausado = false; robotAtivo = true;
                pausarBtn.setText("⏸ Pausar robô");
                buscaCodigoVisivel = false;
                recupRecarregamentos = 0;
                try {
                    webRecup.evaluateJavascript(
                        "window.__recupAtualizouT=0;window.__recupAtualizacoes=0;window.__recupAbaAtualizacoes=0;window.__recupMenuAberto=0;window.__recupMenuTentativas=0;window.__recupEntrouAtualizacoes=0;window.__recupRolagens=0;window.__recupRecliques=0;window.__recupCliqueTentativa=0;", null);
                } catch (Throwable ignored) {}
                iniciarBuscaCodigoVisivel();
                handler.removeCallbacks(ciclo);
                handler.postDelayed(ciclo, 600);
                return;
            }
            if (captchaVisto && webAberta && (carregandoPosCaptchaDesde > 0
                    || tentativasCarregandoPosCaptcha > 0
                    || "carregando-pos-captcha".equals(ultimoEstado)
                    || "aguardando-pagina".equals(ultimoEstado)
                    || "erro-js".equals(ultimoEstado))) {
                pausado = false; robotAtivo = true; motorRodando = false;
                pausarBtn.setText("⏸ Pausar robô");
                tentativasCarregandoPosCaptcha = 0;
                alternarTela(false);
                recuperarCarregandoPosCaptcha(true);
                handler.removeCallbacks(ciclo);
                handler.postDelayed(ciclo, 600);
                return;
            }
            if (!webAberta) { comecarRobo(); return; }
            captchaAutoFeito = false;
            pausado = false;
            robotAtivo = true;
            motorRodando = false;
            ultimoEstado = "";
            pausarBtn.setText("⏸ Pausar robô");
            alternarTela(false);
            status.setText("🤖 Tentando de novo nesta mesma tela: destravando o robô e continuando sozinho, sem perder a etapa...");
            // Limpa as travas/limites de clique do motor e roda ja, sem
            // recarregar a pagina (recarregar podia perder a recuperacao).
            try {
                web.evaluateJavascript(
                    "window.__roboClique='';window.__roboCliqueT=0;" +
                    "window.__roboUltimaRodada=0;window.__roboUltimoCliqueChave='';" +
                    "window.__roboUltimoCliqueT=0;window.__roboCliqueQtd={};", null);
            } catch (Throwable ignored) {}
            if (web.getUrl() == null) web.loadUrl(URL_OFICIAL);
            handler.removeCallbacks(ciclo);
            handler.postDelayed(ciclo, 600);
        } catch (Throwable t) {
            status.setText("⚠️ Não consegui tentar de novo agora. Confira a internet e toque em Tentar de novo outra vez.");
        }
    }

    private void pararRobo() {
        robotAtivo = false;
        handler.removeCallbacks(ciclo);
    }

    private String lerMotor() {
        if (motorCache != null) return motorCache;
        try {
            BufferedReader br = new BufferedReader(new InputStreamReader(getAssets().open("robo.js"), "UTF-8"));
            StringBuilder sb = new StringBuilder(); String linha;
            while ((linha = br.readLine()) != null) sb.append(linha).append('\n');
            br.close();
            motorCache = sb.toString();
            return motorCache;
        } catch (Exception e) {
            return "";
        }
    }

    private String lerAcessibilidade() {
        if (acessCache != null) return acessCache;
        try {
            BufferedReader br = new BufferedReader(new InputStreamReader(getAssets().open("acessibilidade.js"), "UTF-8"));
            StringBuilder sb = new StringBuilder();
            String linha;
            while ((linha = br.readLine()) != null) sb.append(linha).append('\n');
            br.close();
            acessCache = sb.toString();
            return acessCache;
        } catch (Exception e) { return ""; }
    }

    private void dispararCaptchaAutomatico() {
        if (captchaAutoFeito) return;
        captchaAutoFeito = true;
        String js = lerAcessibilidade();
        if (js.isEmpty()) {
            status.setText("✋ Verificação humana é sua parte: clique no bonequinho ao lado de Pressione e segure e depois pressione e segure.");
            return;
        }
        try {
            web.evaluateJavascript(js, valor -> {
                try {
                    if (valor == null || valor.equals("null")) { captchaAutoFeito = false; return; }
                    // evaluateJavascript devolve string JSON entre aspas escapadas
                    String limpo = valor;
                    if (limpo.startsWith("\"")) {
                        limpo = new JSONObject("{\"v\":" + limpo + "}").getString("v");
                    }
                    JSONObject r = new JSONObject(limpo);
                    if (!r.optBoolean("ok")) {
                        captchaAutoFeito = false;
                        status.setText("✋ Não achei o bonequinho sozinho. Clique no bonequinho ao lado de Pressione e segure e depois pressione e segure.");
                        return;
                    }
                    float esc = web.getScale();
                    JSONObject b = r.getJSONObject("boneco");
                    JSONObject s = r.getJSONObject("segure");
                    final float bx = (float) (b.getDouble("x") * esc), by = (float) (b.getDouble("y") * esc);
                    final float sx = (float) (s.getDouble("x") * esc), sy = (float) (s.getDouble("y") * esc);
                    tocarNativo(bx, by);
                    handler.postDelayed(() -> segurarNativo(sx, sy, CAPTCHA_SEGURAR_MS), CAPTCHA_ESPERA_BONECO_SEGURE_MS);
                    status.setText("🤖 Cliquei no bonequinho e estou segurando o botão ao lado. Quando passar, continuo sozinho na recuperação.");
                } catch (Throwable t) {
                    captchaAutoFeito = false;
                    status.setText("✋ Verificação humana é sua parte: clique no bonequinho ao lado de Pressione e segure e depois pressione e segure.");
                }
            });
        } catch (Throwable t) {
            captchaAutoFeito = false;
        }
    }

    private void eventoToque(int acao, float x, float y) {
        long agora = SystemClock.uptimeMillis();
        MotionEvent ev = MotionEvent.obtain(agora, agora, acao, x, y, 0);
        try { web.dispatchTouchEvent(ev); } finally { ev.recycle(); }
    }

    private void tocarNativo(float x, float y) {
        eventoToque(MotionEvent.ACTION_DOWN, x, y);
        handler.postDelayed(() -> eventoToque(MotionEvent.ACTION_UP, x, y), CAPTCHA_TOQUE_MS);
    }

    private void segurarNativo(float x, float y, long ms) {
        eventoToque(MotionEvent.ACTION_DOWN, x, y);
        handler.postDelayed(() -> eventoToque(MotionEvent.ACTION_UP, x, y), ms);
    }

    private void rodarMotor() {
        if (motorRodando && System.currentTimeMillis() - motorDesde < 5000) return;
        motorRodando = true;
        motorDesde = System.currentTimeMillis();
        try {
        String js = lerMotor();
        if (js.isEmpty()) { motorRodando = false; status.setText("⚠️ Motor do robô não carregou. Toque em Tentar de novo."); return; }
        String[] nasc = nascimento.getText().toString().trim().split("/");
        String dia = nasc.length > 0 ? nasc[0].trim() : "15";
        String mes = nasc.length > 1 ? nasc[1].trim() : "01";
        String ano = nasc.length > 2 ? nasc[2].trim() : "1985";
        String nomeCompleto = nome.getText().toString().trim();
        String primeiro = nomeCompleto, sobrenome = "Teste";
        int espaco = nomeCompleto.indexOf(' ');
        if (espaco > 0) {
            primeiro = nomeCompleto.substring(0, espaco);
            sobrenome = nomeCompleto.substring(espaco + 1).trim();
            if (sobrenome.isEmpty()) sobrenome = "Teste";
        }
        js = js.replace("__EMAIL__", JSONObject.quote(email()))
               .replace("__SENHA__", JSONObject.quote(
                   senha.getText().toString().length() >= 8
                       ? senha.getText().toString() : senhaContaMemoria))
               .replace("__NOME__", JSONObject.quote(primeiro))
               .replace("__SOBRENOME__", JSONObject.quote(sobrenome))
               .replace("__DIA__", JSONObject.quote(dia))
               .replace("__MES__", JSONObject.quote(mes))
               .replace("__ANO__", JSONObject.quote(ano))
               .replace("__RECUP__", JSONObject.quote(recuperacao.getText().toString().trim()))
               .replace("__CODIGO__", JSONObject.quote(codigo.getText().toString().trim()))
               .replace("__POS_CAPTCHA__", captchaVisto ? "true" : "false")
               .replace("__CODIGO_CONFIRMADO__",
                   (etapa >= 7 || codigoPedidoEm > 0) ? "true" : "false");
        web.evaluateJavascript(js, valor -> {
            motorRodando = false;
            try { tratarEstado(valor); }
            catch (Throwable t) { status.setText("⚠️ O robô tropeçou numa etapa, mas continua aberto. Toque em Tentar de novo."); }
        });
        } catch (Throwable t) {
            motorRodando = false;
            status.setText("⚠️ O robô tropeçou numa etapa, mas o aplicativo continua aberto. Toque em Tentar de novo.");
        }
    }

    private void tratarEstado(String valor) {
        if (valor == null) return;
        String estado = valor.replace("\"", "").trim();
        if (estado.equals(ultimoEstado) && !estado.equals("aguardando-pagina")
                && !estado.equals("carregando-pos-captcha")
                && !estado.equals("carregando-pagina")) {
            // mesmo estado repetido: só mantém o aviso, sem piscar a tela
            if (!estado.startsWith("aguardando") && !estado.equals("captcha-manual")) return;
        }
        boolean mudou = !estado.equals(ultimoEstado);
        ultimoEstado = estado;
        switch (estado) {
            case "criar-conta":
                etapa = 0; status.setText("🤖 Robô clicou em Criar conta sozinho..."); break;
            case "email":
                etapa = 2; status.setText("🤖 Robô preencheu " + email() + " e clicou em Avançar sozinho..."); break;
            case "email-ocupado":
                if (captchaVisto) {
                    // Depois do captcha, e-mail ocupado e prova de que a conta
                    // foi criada. Nao gera outro usuario nem perde o cadastro:
                    // salva os dados e confere na pagina da conta.
                    etapa = 6;
                    String ondeOcupado = salvarContaCriadaPreliminar();
                    status.setText("✅ A Microsoft diz que " + email() + " já está em uso depois da verificação humana: a conta foi criada. Dados salvos no arquivo contas-salvas.txt (" + ondeOcupado + "). Conferindo a conta e a recuperação, sem começar do zero...");
                    abrirRotaPosCaptcha(URL_CONTA_MICROSOFT);
                    break;
                }
                tentativasEmail++;
                if (tentativasEmail > 5) {
                    pausado = true; pausarBtn.setText("▶ Continuar robô");
                    status.setText("⚠️ Vários usuários já existiam. Toque em Formulário, gere outro usuário e continue.");
                } else {
                    gerarUsuario(); salvar(); atualizar();
                    status.setText("🤖 Esse usuário já existia. Robô gerou outro sozinho: " + email());
                }
                break;
            case "aguardando-senha":
                etapa = 3;
                status.setText("🔐 Digite a senha no campo \"Senha que você define\" aqui em cima. Assim que digitar, o robô preenche e avança sozinho.");
                break;
            case "senha":
            case "senha-conta-criada":
                etapa = "senha-conta-criada".equals(estado) ? 6 : 3;
                if (senha.getText().toString().length() >= 8) senhaContaMemoria = senha.getText().toString();
                if ("senha-conta-criada".equals(estado)) {
                    String ondeSenha = salvarContaCriadaPreliminar();
                    status.setText("✅ Conta criada detectada no login da Microsoft. Dados salvos no arquivo contas-salvas.txt (" + ondeSenha + "). Robô entrando para conferir recuperação/caixa de entrada...");
                } else {
                    status.setText("🤖 Robô preencheu sua senha e clicou em Avançar sozinho...");
                }
                break;
            case "dados":
                etapa = 4; senha.setText("");
                status.setText("🤖 Robô preencheu nome, Brasil e dia/mês/ano de nascimento, conferiu e clicou em Avançar sozinho..."); break;
            case "dados-corrigindo":
                etapa = 4;
                status.setText("🤖 Robô preenchendo dia e mês de nascimento nos seletores e conferindo antes de avançar..."); break;
            case "aguardando-data":
                etapa = 4;
                status.setText("⚠️ O robô não conseguiu preencher dia/mês nos seletores da Microsoft. Escolha dia e mês na página abaixo que ele confere e continua sozinho.");
                if (mudou) toast("Escolha dia e mês na página. Depois o robô continua sozinho.");
                break;
            case "captcha-manual":
                etapa = 5;
                captchaVisto = true;
                carregandoPosCaptchaDesde = 0;
                tentativasCarregandoPosCaptcha = 0;
                status.setText("🤖 Verificação humana: clicando no bonequinho e segurando o botão ao lado sozinho...");
                dispararCaptchaAutomatico();
                break;
            case "recuperacao-botao":
                etapa = 6;
                status.setText("🤖 Robô clicou em Adicionar e-mail de recuperação sozinho..."
                    + notaContaCriadaSalva()); break;
            case "aguardando-recuperacao":
                etapa = 6;
                status.setText("📧 Falta o e-mail de recuperação. Toque em Formulário, preencha e volte para a página do robô.");
                break;
            case "recuperacao-corrigindo":
                etapa = 6; status.setText("🤖 Robô preenchendo o e-mail de recuperação e conferindo antes de clicar..."); break;
            case "recuperacao-aguardando":
                etapa = 6; status.setText("🤖 Robô na etapa de recuperação, esperando a página responder para continuar sozinho..."); break;
            case "recuperacao-sem-campo":
                etapa = 6;
                status.setText("⚠️ Robô chegou na recuperação, mas a página ainda não mostrou o campo nem o botão Adicionar e-mail. Ele continua tentando; se ficar aqui, toque em Tentar de novo e me mande um print.");
                break;
            case "recuperacao-sem-botao":
                etapa = 6;
                status.setText("⚠️ Robô preencheu o e-mail de recuperação, mas não achou o botão Avançar/Enviar código. Ele continua tentando; se ficar aqui, toque em Tentar de novo e me mande um print.");
                break;
            case "recuperacao-travada":
                etapa = 6;
                status.setText("⚠️ Robô tentou na recuperação e a página não avançou. Toque em Tentar de novo nesta mesma tela; se continuar, me mande um print da barra azul.");
                if (mudou) toast("Toque em Tentar de novo. Se continuar, mande um print.");
                break;
            case "recuperacao-erro":
                etapa = 6;
                status.setText("⚠️ A Microsoft recusou esse e-mail de recuperação. Toque em Formulário, confira/troque o e-mail de recuperação e volte para a página do robô.");
                if (mudou) toast("Confira o e-mail de recuperação no Formulário.");
                break;
            case "recuperacao":
                etapa = 6;
                if (codigoPedidoEm == 0) codigoPedidoEm = System.currentTimeMillis();
                status.setText("🤖 Robô preencheu o e-mail de recuperação e clicou em Avançar/Enviar código sozinho. Vai chegar um código nele."
                    + notaContaCriadaSalva()); break;
            case "aguardando-codigo":
                etapa = 7;
                salvarContaCriadaPreliminar();
                if (codigoPedidoEm == 0) codigoPedidoEm = System.currentTimeMillis();
                if (codigo.getText().toString().trim().length() < 6 && !buscaCodigoVisivel) {
                    iniciarBuscaCodigoVisivel();
                }
                // Se a busca visivel ja comecou, quem manda na barra e ela
                // (abrindo/atualizando/procurando/abrinho e-mail), sem o
                // motor do cadastro sobrescrever o passo a cada rodada.
                break;
            case "codigo-corrigindo":
                etapa = 7; status.setText("🤖 Robô preenchendo as 6 caixinhas do código e conferindo..."); break;
            case "codigo-aguardando":
                etapa = 7; status.setText("🤖 Robô esperando a página responder o código para continuar sozinho..."); break;
            case "codigo-sem-campo":
            case "codigo-sem-botao":
                etapa = 7;
                status.setText("⚠️ Robô não achou o campo ou o botão do código nesta tela. Ele continua tentando; se ficar aqui, toque em Tentar de novo e me mande um print.");
                break;
            case "codigo-travada":
                etapa = 7;
                status.setText("⚠️ Robô tentou o código e a página não avançou. Toque em Tentar de novo nesta mesma tela; se continuar, me mande um print.");
                if (mudou) toast("Toque em Tentar de novo. Se continuar, mande um print.");
                break;
            case "codigo-erro":
                etapa = 7; codigoEvitar = codigo.getText().toString().trim(); codigo.setText("");
                buscaCodigoVisivel = false; recupRecarregamentos = 0;
                status.setText(recupLogado
                    ? "⚠️ A Microsoft recusou esse código" + (codigoEmailHora.isEmpty() ? "" : " do e-mail das " + codigoEmailHora) + ". O robô espera um e-mail da Microsoft mais novo e pega o código novo sozinho, sem reusar o recusado."
                    : "⚠️ A Microsoft recusou esse código. Entre no e-mail de recuperação para o robô pegar o novo sozinho, ou digite o código novo no campo aqui em cima.");
                if (mudou) toast("Código recusado. Digite o código novo.");
                break;
            case "codigo":
                etapa = 7; status.setText("🤖 Robô preencheu o código nas 6 caixinhas e clicou sozinho..."); break;
            case "manter-conectado":
                status.setText("🤖 Robô clicou em Sim para manter conectado..."); break;
            case "avancar":
                status.setText("🤖 Robô clicou em Avançar/Continuar sozinho..."); break;
            case "conta-criada":
                etapa = 6;
                carregandoPosCaptchaDesde = 0;
                tentativasCarregandoPosCaptcha = 0;
                String ondeCriada = salvarContaCriadaPreliminar();
                status.setText("✅ Conta criada detectada na página da Microsoft: " + email()
                    + " — dados salvos no arquivo contas-salvas.txt (" + ondeCriada
                    + "). Abrindo o Outlook para conferir recuperação/caixa de entrada, sem perder o cadastro...");
                abrirRotaPosCaptcha(URL_OUTLOOK);
                break;
            case "carregando-pos-captcha":
                etapa = Math.max(etapa, 5);
                if (carregandoPosCaptchaDesde == 0) {
                    carregandoPosCaptchaDesde = System.currentTimeMillis();
                }
                vigiarCarregandoPosCaptcha();
                break;
            case "carregando-pagina":
                status.setText("🤖 Robô esperando a página da Microsoft carregar para avançar sozinho...");
                break;
            case "pronto":
                etapa = 8; pararRobo();
                captchaVisto = false; carregandoPosCaptchaDesde = 0;
                tentativasCarregandoPosCaptcha = 0;
                codigoPedidoEm = 0; codigoEvitar = "";
                buscaCodigoVisivel = false; recupAguardandoLogin = false;
                String ondeSalvou = salvarContaPronta("pronta");
                senha.setText(""); codigo.setText(""); senhaContaMemoria = "";
                status.setText("✅ Conta pronta: " + email() + " — dados salvos no arquivo contas-salvas.txt (" + ondeSalvou + "). Senha guardada cifrada no aplicativo, fora do arquivo; código apagado da memória.");
                toast("Conta pronta e salva no arquivo: " + email());
                break;
            case "erro-js":
                if (captchaVisto) {
                    if (carregandoPosCaptchaDesde == 0) {
                        carregandoPosCaptchaDesde = System.currentTimeMillis();
                    }
                    vigiarCarregandoPosCaptcha();
                } else if (mudou) {
                    status.setText("⚠️ A página mudou e o robô não reconheceu a etapa. Ele continua tentando sozinho; se travar aqui, toque em Tentar de novo.");
                }
                break;
            default:
                if (captchaVisto && ("aguardando-pagina".equals(estado)
                        || estado.startsWith("aguardando"))) {
                    if (carregandoPosCaptchaDesde == 0) {
                        carregandoPosCaptchaDesde = System.currentTimeMillis();
                    }
                    vigiarCarregandoPosCaptcha();
                } else if (mudou) {
                    status.setText("🤖 Robô esperando a página carregar para avançar sozinho...");
                }
                break;
        }
        if (!"captcha-manual".equals(estado)
                && !"aguardando-pagina".equals(estado)
                && !"carregando-pagina".equals(estado)) {
            }
        if (estadoUtilPosCaptcha(estado)) {
            carregandoPosCaptchaDesde = 0;
            tentativasCarregandoPosCaptcha = 0;
        }
        if (mudou) { salvar(); atualizar(); }
    }

    private boolean estadoUtilPosCaptcha(String estado) {
        return estado.startsWith("recuperacao") || estado.startsWith("codigo")
            || "aguardando-codigo".equals(estado)
            || "aguardando-recuperacao".equals(estado)
            || "conta-criada".equals(estado) || "pronto".equals(estado)
            || "manter-conectado".equals(estado)
            || "senha-conta-criada".equals(estado);
    }

    private String notaContaCriadaSalva() {
        if (contaCriadaSalvaPreliminar) return "";
        String onde = salvarContaCriadaPreliminar();
        return " Conta criada já salva no arquivo contas-salvas.txt (" + onde + ").";
    }

    private String salvarContaCriadaPreliminar() {
        String onde = salvarContaPronta("criada - recuperação pendente");
        contaCriadaSalvaPreliminar = true;
        return onde;
    }

    private void abrirRotaPosCaptcha(String url) {
        try {
            motorRodando = false;
            carregandoPosCaptchaDesde = System.currentTimeMillis();
            alternarTela(false);
            web.stopLoading();
            web.loadUrl(url);
            handler.removeCallbacks(ciclo);
            handler.postDelayed(ciclo, 2000);
        } catch (Throwable t) {
            status.setText("⚠️ Não consegui abrir a conferência da conta agora, mas os dados do cadastro estão guardados. Toque em Tentar de novo.");
        }
    }

    // v2.4: vigia do "Carregando..." infinito depois do captcha (print
    // 20:52, dois celulares, internet trocada). Conta os segundos na barra
    // azul e, no limite curto, tenta rotas limitadas sem perder cadastro:
    // recarregar a tela -> conta Microsoft -> Outlook -> seguranca da conta.
    private void vigiarCarregandoPosCaptcha() {
        if (!captchaVisto || !robotAtivo || pausado || !webAberta
                || buscaCodigoVisivel || telaAtual == 2) return;
        if (estadoUtilPosCaptcha(ultimoEstado)) {
            carregandoPosCaptchaDesde = 0;
            tentativasCarregandoPosCaptcha = 0;
            return;
        }
        if (carregandoPosCaptchaDesde == 0) return;
        long decorrido = System.currentTimeMillis() - carregandoPosCaptchaDesde;
        if (decorrido < LIMITE_CARREGANDO_POS_CAPTCHA_MS) {
            long seg = Math.max(0, decorrido / 1000);
            long faltam = Math.max(1,
                (LIMITE_CARREGANDO_POS_CAPTCHA_MS - decorrido + 999) / 1000);
            status.setText("⏳ Microsoft carregando há " + seg
                + "s depois da verificação humana. Se não sair em " + faltam
                + "s, o robô recarrega/confere a conta sozinho (tentativa "
                + (tentativasCarregandoPosCaptcha + 1) + " de "
                + MAX_RECUPERACOES_CARREGANDO + "), sem perder o cadastro...");
            return;
        }
        recuperarCarregandoPosCaptcha(false);
    }

    private void recuperarCarregandoPosCaptcha(boolean manual) {
        if (!captchaVisto || !webAberta) return;
        if (tentativasCarregandoPosCaptcha >= MAX_RECUPERACOES_CARREGANDO) {
            carregandoPosCaptchaDesde = 0;
            status.setText("⚠️ A Microsoft continuou carregando depois de "
                + MAX_RECUPERACOES_CARREGANDO
                + " tentativas do robô. Os dados do cadastro estão guardados"
                + (contaCriadaSalvaPreliminar
                    ? " e a conta criada já está salva no arquivo contas-salvas.txt"
                    : "")
                + ". Toque em Tentar de novo para o robô conferir conta/Outlook outra vez; se continuar, me mande um print desta tela com a barra azul.");
            if (!manual) toast("Microsoft carregando demais. Toque em Tentar de novo.");
            return;
        }
        tentativasCarregandoPosCaptcha++;
        carregandoPosCaptchaDesde = System.currentTimeMillis();
        motorRodando = false;
        ultimoEstado = "carregando-pos-captcha";
        String urlAtual = null;
        try { urlAtual = web.getUrl(); } catch (Throwable ignored) {}
        String rota;
        String nomeRota;
        switch (tentativasCarregandoPosCaptcha) {
            case 1:
                rota = (urlAtual != null && (urlAtual.startsWith("https://signup.live.com")
                        || urlAtual.startsWith("https://login.live.com")
                        || urlAtual.startsWith("https://account.live.com")
                        || urlAtual.startsWith("https://outlook.live.com")))
                    ? urlAtual : URL_OFICIAL;
                nomeRota = "recarregando esta tela da Microsoft";
                break;
            case 2:
                rota = URL_CONTA_MICROSOFT;
                nomeRota = "conferindo sua conta em account.live.com";
                break;
            case 3:
                rota = URL_OUTLOOK;
                nomeRota = "abrindo o Outlook para ver recuperação/caixa de entrada";
                break;
            default:
                rota = URL_SEGURANCA_CONTA;
                nomeRota = "abrindo a segurança da conta para a recuperação";
                break;
        }
        status.setText("🤖 Carregamento passou do limite: tentativa "
            + tentativasCarregandoPosCaptcha + " de " + MAX_RECUPERACOES_CARREGANDO
            + " — " + nomeRota + ", sem perder o cadastro...");
        try {
            alternarTela(false);
            web.stopLoading();
            web.loadUrl(rota);
        } catch (Throwable t) {
            status.setText("⚠️ Não consegui recarregar a página da Microsoft agora, mas o cadastro está guardado. Toque em Tentar de novo.");
        }
    }

    private String horaPedido() {
        java.util.Calendar c = java.util.Calendar.getInstance();
        if (codigoPedidoEm > 0) c.setTimeInMillis(codigoPedidoEm);
        return String.format(java.util.Locale.US, "%02d:%02d",
            c.get(java.util.Calendar.HOUR_OF_DAY), c.get(java.util.Calendar.MINUTE));
    }

    // ===== v1.5/v1.6: e-mail de recuperação logado; robô pega o código
    // sozinho SÓ do último e-mail oficial da Microsoft depois do pedido =====
    private WebView criarWebViewRecup() {
        WebView w = new WebView(this);
        WebSettings s = w.getSettings();
        s.setJavaScriptEnabled(true); s.setDomStorageEnabled(true);
        s.setLoadWithOverviewMode(true); s.setUseWideViewPort(true);
        CookieManager.getInstance().setAcceptCookie(true);
        try { CookieManager.getInstance().setAcceptThirdPartyCookies(w, true); } catch (Throwable ignored) {}
        w.setWebChromeClient(new WebChromeClient());
        w.setWebViewClient(new WebViewClient() {
            @Override public void onPageStarted(WebView view, String url, Bitmap favicon) {
                recupCarregando = true;
                if (buscaCodigoVisivel && "aguardando-codigo".equals(ultimoEstado)
                        && !recupAguardandoLogin) {
                    status.setText("📧 Abrindo o e-mail de recuperação e esperando a caixa carregar...");
                }
            }
            @Override public void onPageFinished(WebView view, String url) {
                recupCarregando = false;
                try { CookieManager.getInstance().flush(); } catch (Throwable ignored) {}
                if (buscaCodigoVisivel && "aguardando-codigo".equals(ultimoEstado)) {
                    recupUltimaBusca = System.currentTimeMillis();
                    sondarRecuperacao(false);
                } else {
                    sondarRecuperacao(false);
                }
            }
            @Override public void onReceivedError(WebView view, WebResourceRequest req, WebResourceError err) {
                if (req != null && req.isForMainFrame()) {
                    recupCarregando = false;
                    status.setText("⚠️ A página do e-mail de recuperação não carregou. Confira a internet e toque em Tentar de novo: o robô abre a recuperação de novo sem perder o cadastro.");
                }
            }
            @Override public boolean onRenderProcessGone(WebView view, RenderProcessGoneDetail detail) {
                try {
                    int idx = raiz.indexOfChild(view);
                    raiz.removeView(view);
                    try { view.destroy(); } catch (Throwable ignored) {}
                    webRecup = criarWebViewRecup();
                    webRecup.setVisibility(telaAtual == 2 ? View.VISIBLE : View.GONE);
                    raiz.addView(webRecup, idx < 0 ? raiz.getChildCount() : idx, new LinearLayout.LayoutParams(-1, 0, 1));
                    status.setText("⚠️ A página do e-mail de recuperação quebrou e foi trocada sem fechar o aplicativo.");
                } catch (Throwable t) {
                    status.setText("⚠️ A página do e-mail de recuperação quebrou. Toque em Entrar no e-mail de recuperação.");
                }
                return true;
            }
        });
        w.setVisibility(View.GONE);
        return w;
    }

    private String urlCaixaRecuperacao() {
        String r = recuperacao.getText().toString().trim().toLowerCase();
        if (r.endsWith("@gmail.com") || r.endsWith("@googlemail.com")) return "https://mail.google.com/mail/u/0/";
        if (r.endsWith("@yahoo.com") || r.endsWith("@yahoo.com.br")) return "https://mail.yahoo.com/";
        return "https://outlook.live.com/mail/0/"; // outlook/hotmail/live/msn e padrao
    }

    private void abrirRecuperacao() {
        try {
            salvar();
            String r = recuperacao.getText().toString().trim();
            if (!r.contains("@")) {
                status.setText("📧 Primeiro preencha o e-mail de recuperação no Formulário. Depois toque em Entrar no e-mail de recuperação e faça login uma vez na página oficial.");
                alternarTela(true);
                recuperacao.requestFocus();
                return;
            }
            if ("aguardando-codigo".equals(ultimoEstado)
                    && codigo.getText().toString().trim().length() < 6) {
                buscaCodigoVisivel = false;
                iniciarBuscaCodigoVisivel();
                return;
            }
            mostrarRecuperacao();
            status.setText("📧 Faça login uma vez na página oficial do seu e-mail de recuperação (" + r + "). O aplicativo não pede nem guarda sua senha: a sessão fica guardada pelo Android. Quando a caixa de entrada abrir, toque em Já entrei.");
            String url = urlCaixaRecuperacao();
            String atual = webRecup.getUrl();
            if (atual == null || atual.equals("about:blank")) {
                recupCarregando = true;
                webRecup.loadUrl(url);
            } else sondarRecuperacao(false);
        } catch (Throwable t) {
            status.setText("⚠️ Não consegui abrir o e-mail de recuperação agora, mas o aplicativo continua aberto. Toque em Entrar no e-mail de recuperação de novo.");
        }
    }

    private void mostrarRecuperacao() {
        telaAtual = 2;
        mostrandoForm = false;
        scrollForm.setVisibility(View.GONE);
        web.setVisibility(View.GONE);
        webRecup.setVisibility(View.VISIBLE);
        voltarRoboBtn.setVisibility(View.VISIBLE);
        alternarBtn.setText("📝 Formulário");
    }

    // v1.7: entrada VISIVEL na caixa de recuperacao na etapa do codigo.
    private void iniciarBuscaCodigoVisivel() {
        try {
            if (buscaCodigoVisivel) return;
            String r = recuperacao.getText().toString().trim();
            if (!r.contains("@")) {
                status.setText("📧 Falta o e-mail de recuperação: toque em Formulário, preencha o e-mail de recuperação e volte. O cadastro fica guardado nesta etapa do código.");
                return;
            }
            buscaCodigoVisivel = true;
            recupAguardandoLogin = false;
            recupRecarregamentos = 0;
            mostrarRecuperacao();
            status.setText("📧 Etapa do código: abrindo o e-mail de recuperação (" + r + ") para pegar o código do último e-mail da Microsoft depois das " + horaPedido() + "...");
            String atual = webRecup.getUrl();
            boolean emLogin = atual != null && (atual.contains("accounts.google.com")
                    || atual.contains("login.live.com")
                    || atual.contains("login.microsoftonline.com"));
            if (emLogin && !recupLogado) {
                // Ja esta na tela de login: nao recarrega por cima dele.
                recupAguardandoLogin = true;
                status.setText("📧 Entre no e-mail de recuperação nesta página oficial e faça login até abrir a caixa de entrada. Depois toque em \u201cJá entrei: voltar para o robô\u201d: ele procura o código e volta sozinho para o cadastro, sem perder a etapa.");
                return;
            }
            // Entra na caixa de verdade (sessao guardada pelo Android). Se a
            // sessao nao existir, o provedor cai na tela de login e a barra
            // diz exatamente o que fazer.
            recupCarregando = true;
            recupUltimaBusca = System.currentTimeMillis();
            webRecup.loadUrl(urlCaixaRecuperacao());
        } catch (Throwable t) {
            buscaCodigoVisivel = false;
            status.setText("⚠️ Não consegui abrir o e-mail de recuperação agora, mas o cadastro continua guardado. Toque em Tentar de novo ou em Entrar no e-mail de recuperação.");
        }
    }

    private void atualizarStatusRecup() {
        if (statusRecup == null) return;
        statusRecup.setText(recupLogado
            ? "✅ E-mail de recuperação conectado: o robô pega o código sozinho."
            : "📧 E-mail de recuperação ainda não conectado neste aplicativo.");
        if (entrarRecupBtn != null) entrarRecupBtn.setText(recupLogado
            ? "📧 Ver e-mail de recuperação conectado" : "📧 Entrar no e-mail de recuperação");
    }

    private String lerRecupJs() {
        try {
            BufferedReader br = new BufferedReader(new InputStreamReader(getAssets().open("recup.js"), "UTF-8"));
            StringBuilder sb = new StringBuilder(); String linha;
            while ((linha = br.readLine()) != null) sb.append(linha).append('\n');
            br.close();
            return sb.toString();
        } catch (Exception e) { return ""; }
    }

    // Sonda a caixa de recuperacao: sessao viva? codigo chegou?
    // O codigo volta so para a memoria e entra no campo mascarado.
    private void sondarRecuperacao(final boolean aoVoltar) {
        if (webRecup == null || recupBuscando) return;
        String js = lerRecupJs();
        if (js.isEmpty()) return;
        recupBuscando = true;
        // v1.6: so busca codigo depois que o robo pediu e esta esperando
        // ele. Sondar a caixa antes (login) nao pega codigo nenhum.
        boolean buscarCodigo = codigoPedidoEm > 0
            && "aguardando-codigo".equals(ultimoEstado)
            && codigo.getText().toString().trim().length() < 6;
        js = js.replace("__EVITAR__", JSONObject.quote(codigoEvitar))
               .replace("__PEDIDO_EM__", Long.toString(codigoPedidoEm))
               .replace("__BUSCAR__", buscarCodigo ? "true" : "false");
        try {
            webRecup.evaluateJavascript(js, valor -> {
                recupBuscando = false;
                try { tratarRecuperacao(valor, aoVoltar); } catch (Throwable ignored) {}
            });
        } catch (Throwable t) { recupBuscando = false; }
    }

    private void buscarCodigoRecup() {
        long agora = System.currentTimeMillis();
        if (agora - recupUltimaBusca < 4000) return;
        recupUltimaBusca = agora;
        if (recupAguardandoLogin) return; // ele esta fazendo login na tela visivel
        if (telaAtual != 2) mostrarRecuperacao(); // nunca sondar escondido
        if (recupCarregando) {
            status.setText("📧 Esperando a caixa de recuperação carregar para procurar o último e-mail da Microsoft depois das " + horaPedido() + "...");
            return;
        }
        String atual = webRecup.getUrl();
        if (atual == null || atual.equals("about:blank")) {
            status.setText("📧 Abrindo o e-mail de recuperação...");
            recupCarregando = true;
            webRecup.loadUrl(urlCaixaRecuperacao());
            return;
        }
        sondarRecuperacao(false);
    }

    private void tratarRecuperacao(String valor, boolean aoVoltar) {
        if (valor == null) return;
        String estado = valor.replace("\"", "").trim();
        if (estado.startsWith("codigo:")) {
            String resto = estado.substring(7);
            String digitos = resto.replaceAll("\\D", "");
            // formato codigo:NNNNNN|HH:MM (hora do e-mail, sem mostrar codigo)
            if (digitos.length() > 6) digitos = digitos.substring(0, 6);
            int barra = resto.indexOf('|');
            String horaEmail = barra >= 0 ? resto.substring(barra + 1).trim() : "";
            if (digitos.length() == 6) {
                codigo.setText(digitos); // campo mascarado, nunca mostrado/logado
                codigoEmailHora = horaEmail;
                recupLogado = true;
                prefs.edit().putBoolean("recup_logado", true).apply();
                atualizarStatusRecup();
                buscaCodigoVisivel = false;
                recupAguardandoLogin = false;
                if (webAberta) alternarTela(false); // volta VISIVEL para o cadastro
                status.setText("📧 Pegou o código do último e-mail da Equipe de contas da Microsoft"
                    + (horaEmail.isEmpty() ? "" : " das " + horaEmail)
                    + " e está voltando para o cadastro, preenchendo as 6 caixinhas...");
                if (webAberta && !pausado) handler.postDelayed(() -> { try { rodarMotor(); } catch (Throwable ignored) {} }, 400);
            }
            return;
        }
        if (estado.startsWith("recup-abrindo-email")) {
            recupLogado = true;
            prefs.edit().putBoolean("recup_logado", true).apply();
            atualizarStatusRecup();
            String horaAbrindo = estado.contains(":")
                ? estado.substring(estado.indexOf(':') + 1).trim() : "";
            if ("aguardando-codigo".equals(ultimoEstado)) {
                status.setText("📧 Achou o último e-mail da Equipe de contas da Microsoft"
                    + (horaAbrindo.isEmpty() ? "" : " das " + horaAbrindo)
                    + " em Atualizações e está clicando na linha inteira dele para entrar e pegar o código sozinho...");
            }
            return;
        }
        if (estado.startsWith("recup-rolando-email")) {
            recupLogado = true;
            prefs.edit().putBoolean("recup_logado", true).apply();
            atualizarStatusRecup();
            String horaRolando = estado.contains(":")
                ? estado.substring(estado.indexOf(':') + 1).trim() : "";
            if ("aguardando-codigo".equals(ultimoEstado)) {
                status.setText("📧 Entrou no e-mail da Equipe de contas da Microsoft"
                    + (horaRolando.isEmpty() ? "" : " das " + horaRolando)
                    + " e está rolando até a linha Código de segurança para pegar o código sozinho...");
            }
            return;
        }
        if (estado.startsWith("recup-esperando-novo")) {
            recupLogado = true;
            prefs.edit().putBoolean("recup_logado", true).apply();
            atualizarStatusRecup();
            String horaVelho = estado.contains(":")
                ? estado.substring(estado.indexOf(':') + 1).trim() : "";
            if ("aguardando-codigo".equals(ultimoEstado)) {
                status.setText("📧 Esperando um e-mail da Microsoft mais novo"
                    + (horaVelho.isEmpty() ? "" : " que o das " + horaVelho)
                    + ": o robô não reusa código antigo nem recusado.");
            }
            return;
        }
        switch (estado) {
            case "recup-menu":
                recupLogado = true; recupAguardandoLogin = false;
                prefs.edit().putBoolean("recup_logado", true).apply();
                atualizarStatusRecup();
                if (buscaCodigoVisivel) status.setText("📧 Está na caixa Principal: abrindo o menu dos 3 tracinhos do e-mail de recuperação para depois clicar em Atualizações...");
                break;
            case "recup-menu-aberto":
                recupLogado = true; recupAguardandoLogin = false;
                prefs.edit().putBoolean("recup_logado", true).apply();
                atualizarStatusRecup();
                if (buscaCodigoVisivel) status.setText("📧 Menu de categorias já aberto: procurando a linha Atualizações visível para clicar nela...");
                break;
            case "recup-menu-nao-achou":
                recupLogado = true; recupAguardandoLogin = false;
                prefs.edit().putBoolean("recup_logado", true).apply();
                atualizarStatusRecup();
                if (buscaCodigoVisivel) status.setText("⚠️ Não achei o menu dos 3 tracinhos nem Atualizações no e-mail de recuperação. Toque em Tentar de novo; se continuar, me mande um print desta tela com a barra azul.");
                break;
            case "recup-atualizacoes":
                recupLogado = true; recupAguardandoLogin = false;
                prefs.edit().putBoolean("recup_logado", true).apply();
                atualizarStatusRecup();
                if (buscaCodigoVisivel) status.setText("📧 Clicando em Atualizações no menu do e-mail de recuperação para procurar o último e-mail da Equipe de contas da Microsoft depois das " + horaPedido() + "...");
                break;
            case "recup-carregando":
                if (buscaCodigoVisivel) status.setText("📧 Esperando a caixa de recuperação carregar para procurar o último e-mail da Microsoft depois das " + horaPedido() + "...");
                break;
            case "recup-atualizando":
                recupLogado = true; recupAguardandoLogin = false;
                prefs.edit().putBoolean("recup_logado", true).apply();
                atualizarStatusRecup();
                if (buscaCodigoVisivel) status.setText("📧 Atualizando a caixa de recuperação e procurando o último e-mail da Microsoft depois das " + horaPedido() + "...");
                break;
            case "recup-sem-email-novo":
                recupLogado = true; recupAguardandoLogin = false;
                prefs.edit().putBoolean("recup_logado", true).apply();
                atualizarStatusRecup();
                if (buscaCodigoVisivel) status.setText("⚠️ Atualizei Atualizações algumas vezes e ainda não achei e-mail novo da Equipe de contas da Microsoft depois das " + horaPedido() + ". Confira se o e-mail de recuperação é este mesmo e toque em Tentar de novo; se continuar, me mande um print desta tela com a barra azul.");
                break;
            case "recup-procurando":
                recupLogado = true; recupAguardandoLogin = false;
                prefs.edit().putBoolean("recup_logado", true).apply();
                atualizarStatusRecup();
                if (buscaCodigoVisivel && "aguardando-codigo".equals(ultimoEstado)) {
                    status.setText("📧 Em Atualizações: procurando o último e-mail da Equipe de contas da Microsoft depois das " + horaPedido() + " e atualizando a caixa...");
                } else if (telaAtual == 2) {
                    status.setText("✅ E-mail de recuperação conectado. Toque em Já entrei para voltar: quando o código chegar, o robô pega sozinho.");
                }
                break;
            case "recup-bloqueado-google":
                recupLogado = false;
                prefs.edit().putBoolean("recup_logado", false).apply();
                atualizarStatusRecup();
                status.setText("⚠️ O Google barrou o login do Gmail dentro do aplicativo (ele chama de navegador não seguro). Sem fingimento: use um e-mail de recuperação Outlook/Hotmail para o robô pegar o código sozinho, ou digite o código no campo aqui em cima.");
                if (telaAtual == 2) toast("Google barrou o login do Gmail dentro do aplicativo.");
                break;
            case "recup-login":
            default:
                recupLogado = false;
                prefs.edit().putBoolean("recup_logado", false).apply();
                atualizarStatusRecup();
                if (buscaCodigoVisivel && "aguardando-codigo".equals(ultimoEstado)) {
                    recupAguardandoLogin = true;
                    mostrarRecuperacao();
                    status.setText("📧 Entre no e-mail de recuperação nesta página oficial e faça login até abrir a caixa de entrada. Depois toque em \u201cJá entrei: voltar para o robô\u201d: ele procura o código do último e-mail da Microsoft e volta sozinho para o cadastro, sem perder a etapa.");
                } else if (aoVoltar && telaAtual != 2) {
                    status.setText("📧 Ainda não vi a caixa de entrada conectada. Toque em Entrar no e-mail de recuperação, faça login até abrir a caixa de entrada e depois em Já entrei.");
                } else if (telaAtual == 2) {
                    status.setText("📧 Faça login no e-mail de recuperação nesta página oficial até abrir a caixa de entrada. Depois toque em Já entrei.");
                }
                break;
        }
    }

    private void desconectarRecuperacao() {
        new AlertDialog.Builder(this)
            .setTitle("Desconectar recuperação?")
            .setMessage("Apaga a sessão do e-mail de recuperação guardada neste aplicativo. Faça isso antes de começar ou depois de terminar a conta, para não derrubar a página da Microsoft no meio.")
            .setNegativeButton("Cancelar", null)
            .setPositiveButton("Desconectar", (d, w) -> {
                try {
                    CookieManager cm = CookieManager.getInstance();
                    String[] urls = {
                        "https://mail.google.com/", "https://accounts.google.com/",
                        "https://outlook.live.com/", "https://login.live.com/",
                        "https://login.microsoftonline.com/", "https://mail.yahoo.com/"
                    };
                    for (String u : urls) {
                        String cookies = cm.getCookie(u);
                        if (cookies == null) continue;
                        String host = u.replace("https://", "").replace("/", "");
                        for (String par : cookies.split(";")) {
                            String nomeCookie = par.split("=")[0].trim();
                            if (!nomeCookie.isEmpty()) {
                                cm.setCookie(u, nomeCookie + "=; Expires=Thu, 01 Jan 1970 00:00:00 GMT; Path=/");
                                cm.setCookie(u, nomeCookie + "=; Expires=Thu, 01 Jan 1970 00:00:00 GMT; Path=/; Domain=" + host);
                            }
                        }
                    }
                    cm.flush();
                    webRecup.stopLoading();
                    webRecup.clearHistory();
                    webRecup.clearCache(true);
                    webRecup.loadUrl("about:blank");
                } catch (Throwable ignored) {}
                recupLogado = false;
                codigoEvitar = ""; codigoPedidoEm = 0; codigoEmailHora = "";
                buscaCodigoVisivel = false; recupAguardandoLogin = false;
                prefs.edit().putBoolean("recup_logado", false).apply();
                atualizarStatusRecup();
                status.setText("🔌 E-mail de recuperação desconectado neste aplicativo. Para o robô pegar o código sozinho, entre de novo pelo botão Entrar no e-mail de recuperação.");
                if (telaAtual == 2) alternarTela(!webAberta);
            }).show();
    }


    // ===== v2.3/v2.4: salvar dados da conta criada em arquivo =====
    // Arquivo contas-salvas.txt na pasta Downloads com e-mail, nome, pais,
    // nascimento, recuperacao, data/hora e status. A senha NUNCA vai para
    // o arquivo: fica cifrada (AES-GCM, chave no Android Keystore) nas
    // preferencias privadas do aplicativo, associada ao e-mail da conta.
    private JSONArray contasSalvas() {
        try { return new JSONArray(prefs.getString("contas_salvas", "[]")); }
        catch (Throwable t) { return new JSONArray(); }
    }
    private void gravarContasSalvas(JSONArray arr) {
        prefs.edit().putString("contas_salvas", arr.toString()).apply();
    }
    private String textoArquivoContas(JSONArray arr) {
        StringBuilder sb = new StringBuilder();
        sb.append("Robô Hotmail Superior — contas criadas e salvas\n");
        sb.append("Arquivo: contas-salvas.txt (pasta Downloads)\n");
        sb.append("A senha de cada conta NÃO fica neste arquivo: fica cifrada no armazenamento protegido do Android, só dentro do aplicativo. Para ver a senha guardada, abra o aplicativo e toque em Ver contas salvas.\n");
        for (int i = 0; i < arr.length(); i++) {
            JSONObject c = arr.optJSONObject(i);
            if (c == null) continue;
            sb.append("\n----------------------------------------\n");
            sb.append("E-mail criado: ").append(c.optString("email")).append("\n");
            sb.append("Nome: ").append(c.optString("nome")).append("\n");
            sb.append("País: ").append(c.optString("pais", "Brasil")).append("\n");
            sb.append("Data de nascimento usada: ").append(c.optString("nascimento")).append("\n");
            sb.append("E-mail de recuperação: ").append(c.optString("recuperacao")).append("\n");
            sb.append("Data/hora da criação: ").append(c.optString("criada_em")).append("\n");
            sb.append("Status: ").append(c.optString("status", "pronta")).append("\n");
            sb.append("Senha: •••••••• (guardada cifrada no aplicativo, fora deste arquivo)\n");
        }
        if (arr.length() == 0) sb.append("\nNenhuma conta salva ainda.\n");
        return sb.toString();
    }
    private String salvarContaPronta(String statusConta) {
        try {
            String em = email();
            String chave = em.toLowerCase(Locale.US);
            String chaveStatus = chave + "|" + statusConta;
            if (chaveStatus.equals(contaSalvaChave)) return "Downloads";
            JSONArray arr = contasSalvas();
            JSONObject existente = null;
            JSONArray novo = new JSONArray();
            for (int i = 0; i < arr.length(); i++) {
                JSONObject c = arr.optJSONObject(i);
                if (c == null) continue;
                if (chave.equals(c.optString("email").toLowerCase(Locale.US))) existente = c;
                else novo.put(c);
            }
            // Conta ja pronta nao volta para "recuperacao pendente".
            if (existente != null && "pronta".equals(existente.optString("status"))
                    && !"pronta".equals(statusConta)) {
                contaSalvaChave = chave + "|pronta";
                return "Downloads";
            }
            String agora = existente != null && !existente.optString("criada_em").isEmpty()
                ? existente.optString("criada_em")
                : new SimpleDateFormat("dd/MM/yyyy HH:mm", Locale.US).format(new Date());
            JSONObject reg = new JSONObject();
            reg.put("email", em);
            reg.put("nome", nome.getText().toString().trim());
            reg.put("pais", "Brasil");
            reg.put("nascimento", nascimento.getText().toString().trim());
            reg.put("recuperacao", recuperacao.getText().toString().trim());
            reg.put("criada_em", agora);
            reg.put("status", statusConta);
            novo.put(reg);
            gravarContasSalvas(novo);
            if (senhaContaMemoria.length() >= 8) guardarSenhaProtegida(chave, senhaContaMemoria);
            contaSalvaChave = chaveStatus;
            return escreverArquivoContas(textoArquivoContas(novo));
        } catch (Throwable t) {
            return "não consegui escrever o arquivo agora; toque em Baixar/compartilhar arquivo para tentar de novo";
        }
    }
    private String escreverArquivoContas(String texto) {
        // Android 10+: pasta Downloads publica via MediaStore, sem permissao.
        if (Build.VERSION.SDK_INT >= 29) {
            try {
                ContentResolver cr = getContentResolver();
                Uri colecao = MediaStore.Downloads.EXTERNAL_CONTENT_URI;
                Uri existente = null;
                Cursor cur = cr.query(colecao,
                    new String[]{MediaStore.Downloads._ID},
                    MediaStore.Downloads.DISPLAY_NAME + "=?",
                    new String[]{"contas-salvas.txt"}, null);
                if (cur != null) {
                    if (cur.moveToFirst()) existente = Uri.withAppendedPath(colecao, String.valueOf(cur.getLong(0)));
                    cur.close();
                }
                Uri destino = existente;
                if (destino == null) {
                    ContentValues cv = new ContentValues();
                    cv.put(MediaStore.Downloads.DISPLAY_NAME, "contas-salvas.txt");
                    cv.put(MediaStore.Downloads.MIME_TYPE, "text/plain");
                    cv.put(MediaStore.Downloads.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS);
                    destino = cr.insert(colecao, cv);
                }
                if (destino != null) {
                    OutputStream os = cr.openOutputStream(destino, "wt");
                    if (os != null) {
                        os.write(texto.getBytes(StandardCharsets.UTF_8));
                        os.close();
                        prefs.edit().putString("arquivo_contas_uri", destino.toString()).apply();
                        return "pasta Downloads";
                    }
                }
            } catch (Throwable ignored) {}
        }
        // Android antigo ou falha do MediaStore: pasta do aplicativo.
        try {
            File dir = getExternalFilesDir(Environment.DIRECTORY_DOWNLOADS);
            if (dir == null) dir = getFilesDir();
            File f = new File(dir, "contas-salvas.txt");
            FileOutputStream fos = new FileOutputStream(f, false);
            fos.write(texto.getBytes(StandardCharsets.UTF_8));
            fos.close();
            prefs.edit().putString("arquivo_contas_uri", Uri.fromFile(f).toString()).apply();
            return "pasta Downloads do aplicativo";
        } catch (Throwable t) {
            return "não consegui escrever o arquivo agora";
        }
    }
    private SecretKey chaveProtegida() throws Exception {
        KeyStore ks = KeyStore.getInstance("AndroidKeyStore");
        ks.load(null);
        if (ks.containsAlias("robo_hotmail_senhas")) {
            return ((KeyStore.SecretKeyEntry) ks.getEntry("robo_hotmail_senhas", null)).getSecretKey();
        }
        KeyGenerator kg = KeyGenerator.getInstance(KeyProperties.KEY_ALGORITHM_AES, "AndroidKeyStore");
        kg.init(new KeyGenParameterSpec.Builder("robo_hotmail_senhas",
                KeyProperties.PURPOSE_ENCRYPT | KeyProperties.PURPOSE_DECRYPT)
            .setBlockModes(KeyProperties.BLOCK_MODE_GCM)
            .setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE)
            .setKeySize(256)
            .build());
        return kg.generateKey();
    }
    private void guardarSenhaProtegida(String emailChave, String senhaPura) {
        try {
            Cipher cifra = Cipher.getInstance("AES/GCM/NoPadding");
            cifra.init(Cipher.ENCRYPT_MODE, chaveProtegida());
            byte[] iv = cifra.getIV();
            byte[] cifrado = cifra.doFinal(senhaPura.getBytes(StandardCharsets.UTF_8));
            String guardado = Base64.encodeToString(iv, Base64.NO_WRAP) + ":"
                + Base64.encodeToString(cifrado, Base64.NO_WRAP);
            prefs.edit().putString("senha_protegida_" + emailChave, guardado).apply();
        } catch (Throwable ignored) {}
    }
    private String lerSenhaProtegida(String emailChave) {
        try {
            String guardado = prefs.getString("senha_protegida_" + emailChave, "");
            if (guardado.isEmpty() || !guardado.contains(":")) return "";
            String[] partes = guardado.split(":", 2);
            Cipher cifra = Cipher.getInstance("AES/GCM/NoPadding");
            cifra.init(Cipher.DECRYPT_MODE, chaveProtegida(),
                new GCMParameterSpec(128, Base64.decode(partes[0], Base64.NO_WRAP)));
            return new String(cifra.doFinal(Base64.decode(partes[1], Base64.NO_WRAP)), StandardCharsets.UTF_8);
        } catch (Throwable t) { return ""; }
    }
    private void verContasSalvas() {
        JSONArray arr = contasSalvas();
        if (arr.length() == 0) {
            new AlertDialog.Builder(this).setTitle("📂 Contas salvas")
                .setMessage("Nenhuma conta salva ainda. Quando uma conta ficar pronta, o robô salva os dados dela no arquivo contas-salvas.txt na pasta Downloads.")
                .setPositiveButton("Fechar", null).show();
            return;
        }
        String[] rotulos = new String[arr.length()];
        for (int i = 0; i < arr.length(); i++) {
            JSONObject c = arr.optJSONObject(i);
            rotulos[i] = c.optString("email") + "\n" + c.optString("criada_em") + " • " + c.optString("status", "pronta");
        }
        new AlertDialog.Builder(this).setTitle("📂 Contas salvas (toque para ver os dados)")
            .setItems(rotulos, (d, qual) -> mostrarContaSalva(arr.optJSONObject(qual)))
            .setNegativeButton("Fechar", null).show();
    }
    private void mostrarContaSalva(JSONObject c) {
        if (c == null) return;
        String em = c.optString("email");
        String msg = "E-mail criado: " + em
            + "\nNome: " + c.optString("nome")
            + "\nPaís: " + c.optString("pais", "Brasil")
            + "\nData de nascimento usada: " + c.optString("nascimento")
            + "\nE-mail de recuperação: " + c.optString("recuperacao")
            + "\nData/hora da criação: " + c.optString("criada_em")
            + "\nStatus: " + c.optString("status", "pronta")
            + "\nSenha: •••••••• (cifrada no aplicativo, fora do arquivo)";
        new AlertDialog.Builder(this).setTitle("✅ Conta salva")
            .setMessage(msg)
            .setPositiveButton("Copiar e-mail", (d, w) -> copiar(em))
            .setNeutralButton("Ver senha guardada", (d, w) -> {
                String s = lerSenhaProtegida(em.toLowerCase(Locale.US));
                new AlertDialog.Builder(this).setTitle("🔐 Senha guardada")
                    .setMessage(s.isEmpty()
                        ? "Não há senha guardada para esta conta neste aplicativo."
                        : "Senha de " + em + ":\n\n" + s + "\n\nEla fica cifrada no aplicativo e não está no arquivo contas-salvas.txt.")
                    .setPositiveButton("Fechar", null).show();
            })
            .setNegativeButton("Fechar", null).show();
    }
    private void compartilharArquivoContas() {
        try {
            JSONArray arr = contasSalvas();
            String texto = textoArquivoContas(arr);
            escreverArquivoContas(texto);
            String uriTxt = prefs.getString("arquivo_contas_uri", "");
            Intent enviar = new Intent(Intent.ACTION_SEND);
            enviar.setType("text/plain");
            enviar.putExtra(Intent.EXTRA_SUBJECT, "contas-salvas.txt");
            if (!uriTxt.isEmpty() && uriTxt.startsWith("content://")) {
                enviar.putExtra(Intent.EXTRA_STREAM, Uri.parse(uriTxt));
                enviar.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
            } else {
                enviar.putExtra(Intent.EXTRA_TEXT, texto);
            }
            startActivity(Intent.createChooser(enviar, "Baixar/compartilhar contas-salvas.txt"));
            status.setText("⬇ Arquivo contas-salvas.txt atualizado na pasta Downloads. Escolha onde baixar/compartilhar.");
        } catch (Throwable t) {
            status.setText("⚠️ Não consegui abrir o compartilhamento agora. O arquivo contas-salvas.txt continua na pasta Downloads.");
        }
    }
    private void apagarRegistroConta() {
        JSONArray arr = contasSalvas();
        if (arr.length() == 0) { toast("Nenhuma conta salva para apagar"); return; }
        String[] rotulos = new String[arr.length()];
        for (int i = 0; i < arr.length(); i++) rotulos[i] = arr.optJSONObject(i).optString("email");
        new AlertDialog.Builder(this).setTitle("🗑 Apagar registro de qual conta?")
            .setItems(rotulos, (d, qual) -> {
                JSONObject alvo = arr.optJSONObject(qual);
                String em = alvo == null ? "" : alvo.optString("email");
                new AlertDialog.Builder(this).setTitle("Apagar registro?")
                    .setMessage("Apagar o registro de " + em + " do arquivo contas-salvas.txt e a senha guardada dele neste aplicativo? A conta em si não é apagada.")
                    .setNegativeButton("Cancelar", null)
                    .setPositiveButton("Apagar registro", (d2, w) -> {
                        JSONArray novo = new JSONArray();
                        for (int i = 0; i < arr.length(); i++)
                            if (i != qual) novo.put(arr.optJSONObject(i));
                        gravarContasSalvas(novo);
                        prefs.edit().remove("senha_protegida_" + em.toLowerCase(Locale.US)).apply();
                        escreverArquivoContas(textoArquivoContas(novo));
                        status.setText("🗑 Registro de " + em + " apagado do arquivo contas-salvas.txt e senha guardada removida deste aplicativo.");
                        toast("Registro apagado: " + em);
                    }).show();
            })
            .setNegativeButton("Cancelar", null).show();
    }

    private void gerarUsuario() {
        int n = 10000 + new Random().nextInt(90000);
        String u = "crystian.teste" + n;
        prefs.edit().putString("usuario", u).apply();
        if (usuario != null) usuario.setText(u);
    }
    private void carregarCampos() {
        usuario.setText(prefs.getString("usuario", ""));
        nome.setText(prefs.getString("nome", "Crystian Teste"));
        nascimento.setText(prefs.getString("nascimento", "15/01/1985"));
        recuperacao.setText(prefs.getString("recuperacao", ""));
    }
    private void salvar() {
        // Senha e código NUNCA entram aqui: só memória temporária.
        prefs.edit().putInt("etapa", etapa).putBoolean("hotmail", hotmail)
            .putString("usuario", usuario.getText().toString().trim())
            .putString("nome", nome.getText().toString().trim())
            .putString("nascimento", nascimento.getText().toString().trim())
            .putString("recuperacao", recuperacao.getText().toString().trim()).apply();
    }
    private String email() {
        String u = usuario.getText().toString().trim();
        if (u.isEmpty()) u = prefs.getString("usuario", "crystian.teste");
        if (u.contains("@")) return u;
        return u + (hotmail ? "@hotmail.com" : "@outlook.com");
    }
    private void atualizar() {
        dominioBtn.setText("Domínio: " + (hotmail ? "@hotmail.com" : "@outlook.com") + "  (toque para trocar)");
        emailGerado.setText("E-mail: " + email());
        StringBuilder sb = new StringBuilder();
        for (int i = 0; i < etapas.length; i++)
            sb.append(i == etapa ? "▶ " : (i < etapa ? "✅ " : "⬜ ")).append(etapas[i]).append("\n");
        lista.setText(sb.toString());
    }
    private void copiar(String s) {
        ClipboardManager cm = (ClipboardManager) getSystemService(Context.CLIPBOARD_SERVICE);
        cm.setPrimaryClip(ClipData.newPlainText("email", s)); toast("Copiado: " + s);
    }
    private void toast(String s) { Toast.makeText(this, s, Toast.LENGTH_LONG).show(); }
    @Override public void onBackPressed() {
        if (buscaCodigoVisivel && telaAtual == 2
                && "aguardando-codigo".equals(ultimoEstado)) {
            status.setText("📧 O robô está na caixa de recuperação pegando o código. Ele volta sozinho para o cadastro.");
            return;
        }
        if (!mostrandoForm) alternarTela(true);
        else super.onBackPressed();
    }
    @Override protected void onPause() { super.onPause(); if (usuario != null) salvar(); }
    @Override protected void onDestroy() {
        pararRobo();
        try { if (web != null) { web.stopLoading(); web.destroy(); } } catch (Throwable ignored) {}
        try { if (webRecup != null) { webRecup.stopLoading(); webRecup.destroy(); } } catch (Throwable ignored) {}
        super.onDestroy();
    }
}
