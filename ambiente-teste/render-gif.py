# GIF do mapa de cliques (ambiente de teste no PC, motor real do app).
# Telas desenhadas fiéis ao print dele; código sempre mascarado.
import json, os
from PIL import Image, ImageDraw, ImageFont

AQUI = os.path.dirname(os.path.abspath(__file__))
mapa = json.load(open(os.path.join(AQUI, 'mapa-cliques.json')))
HORA = mapa['horaEmail']
W, H = 540, 960
F = '/usr/share/fonts/truetype/dejavu/'
def fonte(nome, tam): return ImageFont.truetype(F + nome, tam)
fb = lambda t: fonte('DejaVuSans-Bold.ttf', t)
fr = lambda t: fonte('DejaVuSans.ttf', t)

AZUL, AZUL_ESC, FUNDO, CINZA, VERM = (11, 99, 206), (8, 62, 140), (245, 247, 250), (95, 99, 104), (217, 48, 37)

def base(status):
    img = Image.new('RGB', (W, H), FUNDO)
    d = ImageDraw.Draw(img)
    d.rectangle([0, 0, W, 118], fill=AZUL)
    d.text((22, 16), 'Robô Hotmail Superior v2.2', font=fb(27), fill='white')
    d.text((22, 56), 'Ambiente de teste no PC • motor real do app', font=fr(19), fill=(210, 228, 255))
    d.text((22, 84), 'SIMULADO — telas fiéis ao seu print', font=fb(17), fill=(255, 224, 130))
    d.rectangle([0, 118, W, 196], fill=AZUL_ESC)
    linhas, atual = [], ''
    for p in status.split():
        if d.textlength(atual + ' ' + p, font=fb(20)) > W - 44:
            linhas.append(atual); atual = p
        else:
            atual = (atual + ' ' + p).strip()
    linhas.append(atual)
    for i, l in enumerate(linhas[:3]):
        d.text((22, 128 + i * 25), l, font=fb(20), fill='white')
    return img, d

def anel(d, caixa):
    d.rounded_rectangle(caixa, radius=16, outline=VERM, width=6)

def gmail_cabecalho(d, titulo, anel_menu=False):
    y = 250
    d.rectangle([0, y, W, y + 74], fill='white')
    d.line([0, y + 74, W, y + 74], fill=(220, 222, 225), width=2)
    for i in range(3):
        d.line([26, y + 26 + i * 11, 54, y + 26 + i * 11], fill=(60, 64, 67), width=5)
    d.arc([86, y + 18, 122, y + 54], 40, 330, fill=(60, 64, 67), width=5)
    d.polygon([(122, y + 14), (134, y + 26), (116, y + 30)], fill=(60, 64, 67))
    tw = d.textlength(titulo, font=fr(30))
    d.text(((W - tw) / 2, y + 18), titulo, font=fr(30), fill=(32, 33, 36))
    d.rounded_rectangle([W - 72, y + 10, W - 16, y + 64], radius=8, fill=(217, 48, 37))
    d.line([W - 58, y + 50, W - 32, y + 24], fill='white', width=6)
    if anel_menu:
        anel(d, [12, y + 8, 68, y + 66])
    d.text((26, y + 92), '⌕  Pesquisar', font=fr(24), fill=CINZA)
    d.line([0, y + 138, W, y + 138], fill=(220, 222, 225), width=2)
    return y + 138

def linha(d, y, remetente, assunto, previa, hora, forte=True, anel_linha=False):
    d.rectangle([0, y, W, y + 118], fill='white')
    d.rectangle([18, y + 52, 40, y + 74], outline=(160, 165, 170), width=3)
    d.text((56, y + 14), remetente, font=fb(25) if forte else fr(25), fill=(32, 33, 36))
    hw = d.textlength(hora, font=fb(21))
    d.text((W - 24 - hw, y + 16), hora, font=fb(21), fill=AZUL)
    d.text((56, y + 50), assunto[:44], font=fr(21), fill=(32, 33, 36))
    d.text((56, y + 82), previa[:46], font=fr(20), fill=CINZA)
    d.text((W - 52, y + 72), '☆', font=fr(30), fill=(160, 165, 170))
    d.line([0, y + 118, W, y + 118], fill=(228, 230, 233), width=2)
    if anel_linha:
        anel(d, [8, y + 6, W - 8, y + 112])
    return y + 118

quadros = []

# 1 Menu de categorias JA aberto (print real 20:19), anel na linha
# Atualizações 1 novas; sem 3 tracinhos nesta tela.
img, d = base('Menu já aberto: clicando na linha Atualizações 1 novas visível...')
d.rectangle([0, 250, W, H], fill='white')
d.text((28, 272), 'recuperacao@exemplo.com', font=fr(20), fill=CINZA)
d.rectangle([0, 318, W, 362], fill=(241, 243, 244))
d.text((28, 328), 'Entrada', font=fb(20), fill=CINZA)
categorias = [('Principal', '99+', (95, 99, 104)), ('Social', '5 novas', (26, 115, 232)),
              ('Promoções', '99+ novas', (24, 128, 56)),
              ('Atualizações', '1 novas', (249, 171, 0))]
yy = 362
for nome, selo, cor_selo in categorias:
    if nome == 'Atualizações':
        anel(d, [8, yy + 4, W - 8, yy + 76])
        d.ellipse([28, yy + 18, 72, yy + 62], fill=(154, 160, 166))
        d.text((45, yy + 24), 'i', font=fb(28), fill='white')
    else:
        d.ellipse([28, yy + 18, 72, yy + 62], outline=(154, 160, 166), width=4)
    d.text((92, yy + 20), nome, font=fb(27), fill=(32, 33, 36))
    sw = d.textlength(selo, font=fb(20)) + 28
    d.rounded_rectangle([W - 28 - sw, yy + 18, W - 28, yy + 62], radius=8, fill=cor_selo)
    d.text((W - 14 - sw, yy + 27), selo, font=fb(20), fill='white')
    d.line([0, yy + 80, W, yy + 80], fill=(228, 230, 233), width=2)
    yy += 80
d.rectangle([0, yy, W, yy + 44], fill=(241, 243, 244))
d.text((28, yy + 10), 'Marcadores', font=fb(20), fill=CINZA)
d.text((22, H - 92), '1/5  Clique: linha Atualizações 1 novas', font=fb(23), fill=AZUL_ESC)
quadros.append(img)

# 2 Atualizações, anel na linha Microsoft
img, d = base('Achou o último e-mail da Microsoft das ' + HORA + ': clicando na linha inteira...')
y = gmail_cabecalho(d, 'Atualizações')
y = linha(d, y, 'Equipe de contas da Micr.', 'Código de segurança da conta Microsoft pessoal',
          'Conta Microsoft Código de segurança Use o código …', HORA, anel_linha=True)
y = linha(d, y, 'Google', 'Alerta de segurança', 'Novo login no aparelho', '20:00')
d.text((22, H - 92), '2/5  Clique na linha inteira', font=fb(23), fill=AZUL_ESC)
quadros.append(img)

# 3 E-mail aberto, linha do código mascarada
img, d = base('Rolando até a linha Código de segurança e pegando o código das ' + HORA + '...')
d.rectangle([0, 250, W, H], fill='white')
d.text((26, 276), 'Código de segurança da conta', font=fb(25), fill=(32, 33, 36))
d.text((26, 310), 'Microsoft pessoal', font=fb(25), fill=(32, 33, 36))
d.text((26, 362), 'Equipe de contas da Microsoft', font=fb(22), fill=(32, 33, 36))
d.text((26, 392), 'account-security-noreply@', font=fr(19), fill=CINZA)
d.text((26, 416), 'accountprotection.microsoft.com  •  ' + HORA, font=fr(19), fill=CINZA)
d.line([0, 462, W, 462], fill=(228, 230, 233), width=2)
d.text((26, 492), 'Conta Microsoft', font=fb(24), fill=(32, 33, 36))
d.text((26, 540), 'Código de segurança', font=fb(26), fill=(32, 33, 36))
d.text((26, 592), 'Use o código a seguir para a conta', font=fr(21), fill=(60, 64, 67))
d.text((26, 620), 'Microsoft pessoal.', font=fr(21), fill=(60, 64, 67))
d.rounded_rectangle([18, 668, W - 18, 748], radius=12, fill=(232, 240, 254))
d.text((36, 690), 'Código de segurança: ••••••', font=fb(27), fill=AZUL_ESC)
anel(d, [18, 668, W - 18, 748])
d.text((22, H - 92), '3/5  Pegou o código (mascarado)', font=fb(23), fill=AZUL_ESC)
quadros.append(img)

# 4 Cadastro 6 caixinhas
img, d = base('Voltou ao cadastro: preenchendo as 6 caixinhas e clicando Verificar...')
d.rectangle([0, 250, W, H], fill=(32, 33, 36))
d.text((40, 330), 'Insira seu código', font=fb(34), fill='white')
d.text((40, 384), 'Insira o código que enviamos para o', font=fr(21), fill=(200, 205, 210))
d.text((40, 412), 'e-mail de recuperação.', font=fr(21), fill=(200, 205, 210))
for i in range(6):
    x = 40 + i * 78
    d.rounded_rectangle([x, 480, x + 64, 560], radius=10, outline=AZUL, width=4)
    d.text((x + 22, 502), '•', font=fb(36), fill='white')
d.rounded_rectangle([40, 620, W - 40, 692], radius=36, fill=AZUL)
tw = d.textlength('Verificar', font=fb(26))
d.text(((W - tw) / 2, 640), 'Verificar', font=fb(26), fill='white')
anel(d, [40, 620, W - 40, 692])
d.text((22, H - 92), '4/5  6 caixinhas + clique Verificar', font=fb(23), fill=(160, 200, 255))
quadros.append(img)

# 5 Mapa completo
img, d = base('Mapa completo no ambiente de teste: todos os cliques conferidos.')
passos = ['Menu aberto (print 20:19)', 'Linha Atualizações 1 novas', 'Linha inteira Equipe de contas da Micr.',
          'Linha Código de segurança: ••••••', 'Cadastro: 6 caixinhas + Verificar']
yy = 300
for i, p in enumerate(passos):
    d.ellipse([30, yy, 74, yy + 44], fill=(24, 128, 56))
    d.text((42, yy + 6), '✓', font=fb(26), fill='white')
    d.text((92, yy + 6), p, font=fb(22), fill=(32, 33, 36))
    yy += 84
d.text((22, yy + 10), '5/5  Só o celular prova o Gmail real', font=fb(23), fill=AZUL_ESC)
quadros.append(img)

saida = os.path.expanduser('~/workspace/your_files/previas-robo-hotmail/mapa-cliques-ambiente-teste.gif')
quadros[0].save(saida, save_all=True, append_images=quadros[1:],
                duration=[2000, 1800, 2000, 1800, 2400], loop=0)
for i, q in enumerate(quadros):
    q.save(os.path.join(AQUI, 'quadro-%d.png' % (i + 1)))
print('GIF:', saida, os.path.getsize(saida), 'bytes,', len(quadros), 'quadros')
