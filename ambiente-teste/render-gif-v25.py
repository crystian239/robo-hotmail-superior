# GIF v2.5: assistente de acessibilidade no captcha.
# Ambiente de teste no PC, acessibilidade.js real; telas simuladas e rotuladas.
import os
from PIL import Image, ImageDraw, ImageFont

W, H = 540, 960
F = '/usr/share/fonts/truetype/dejavu/'
def fonte(nome, tam): return ImageFont.truetype(F + nome, tam)
fb = lambda t: fonte('DejaVuSans-Bold.ttf', t)
fr = lambda t: fonte('DejaVuSans.ttf', t)
AZUL, AZUL_ESC, FUNDO, CINZA, VERM, VERDE, AMARELO = (
    (11, 99, 206), (8, 62, 140), (245, 247, 250),
    (95, 99, 104), (217, 48, 37), (24, 128, 56), (255, 224, 130))

def quebrar(d, texto, fonte_obj, largura):
    linhas, atual = [], ''
    for p in texto.split():
        if d.textlength(atual + ' ' + p, font=fonte_obj) > largura:
            linhas.append(atual); atual = p
        else:
            atual = (atual + ' ' + p).strip()
    if atual: linhas.append(atual)
    return linhas

def base(status):
    img = Image.new('RGB', (W, H), FUNDO)
    d = ImageDraw.Draw(img)
    d.rectangle([0, 0, W, 118], fill=AZUL)
    d.text((22, 14), 'Robô Hotmail Superior v2.5', font=fb(27), fill='white')
    d.text((22, 54), 'Assistente de acessibilidade • captcha', font=fr(19), fill=(210, 228, 255))
    d.text((22, 84), 'SIMULADO — comando de voz dele', font=fb(17), fill=AMARELO)
    d.rectangle([0, 118, W, 238], fill=AZUL_ESC)
    for i, linha in enumerate(quebrar(d, status, fb(20), W - 44)[:4]):
        d.text((22, 130 + i * 27), linha, font=fb(20), fill='white')
    return img, d

def selo(d, x, y, numero):
    d.ellipse([x, y, x + 48, y + 48], fill=VERM, outline=(255, 223, 93), width=4)
    txt = str(numero)
    largura = d.textlength(txt, font=fb(25))
    d.text((x + 24 - largura / 2, y + 8), txt, font=fb(25), fill='white')

def captcha(d, destaque=None):
    d.rectangle([0, 470, W, H], fill=(32, 33, 36))
    d.text((54, 500), 'Vamos provar que você', font=fb(32), fill='white')
    d.text((92, 544), 'é um ser humano', font=fb(32), fill='white')
    d.ellipse([54, 690, 132, 768], fill=CINZA)
    # bonequinho simples de bracos abertos
    d.ellipse([84, 702, 102, 720], fill='white')
    d.line([93, 720, 93, 746], fill='white', width=6)
    d.line([70, 728, 116, 728], fill='white', width=6)
    d.line([93, 746, 78, 762], fill='white', width=6)
    d.line([93, 746, 108, 762], fill='white', width=6)
    d.rounded_rectangle([150, 690, 492, 768], radius=38, fill='white')
    d.text((184, 714), 'Pressione e segure', font=fb(25), fill=AZUL)
    if destaque == 1:
        d.ellipse([44, 680, 142, 778], outline=VERM, width=7)
    if destaque == 2:
        d.rounded_rectangle([142, 682, 500, 776], radius=42, outline=VERM, width=7)
    selo(d, 34, 668, 1)
    selo(d, 132, 668, 2)

def painel(d, linhas, botao='Falar número', cor_botao=VERDE):
    d.rectangle([0, 238, W, 470], fill=(255, 248, 220))
    d.text((28, 252), '♿ Elementos numerados', font=fb(25), fill=(90, 45, 0))
    y = 292
    for linha in linhas:
        d.text((32, y), linha, font=fb(20), fill=(35, 35, 35))
        y += 30
    d.rounded_rectangle([32, 404, W - 32, 458], radius=14, fill=cor_botao)
    largura = d.textlength(botao, font=fb(24))
    d.text(((W - largura) / 2, 416), botao, font=fb(24), fill='white')

def rodape(d, texto):
    d.text((22, H - 48), texto, font=fb(21), fill=(160, 200, 255))

quadros = []

# 1 lista numerada + selos
img, d = base('Assistente ligado: elementos numerados. Fale o número; eu confirmo antes de clicar.')
painel(d, ['1 — Bonequinho de acessibilidade', '2 — Pressione e segure',
           '3 — Pausar robô   9 — Campo senha'])
captcha(d)
rodape(d, '1/6  Lista falada em português')
quadros.append(img)

# 2 ouviu numero
img, d = base('Ouvindo: fale só o número do elemento.')
painel(d, ['Você falou: “um”', 'Número 1 — Bonequinho', 'Nenhum clique ainda.'],
       botao='Ouvindo...')
captcha(d, destaque=1)
rodape(d, '2/6  Número dito por ele')
quadros.append(img)

# 3 confirmacao
img, d = base('Você escolheu número 1. Diga confirmar para eu clicar, ou cancelar.')
painel(d, ['Confirmar clique no número 1?', 'Diga: CONFIRMAR ou CANCELAR'],
       botao='Confirmar clique')
captcha(d, destaque=1)
rodape(d, '3/6  Confirmação antes do clique')
quadros.append(img)

# 4 clicou numero 1
img, d = base('Confirmado por você: clique feito no número 1 — Bonequinho de acessibilidade.')
painel(d, ['Clique feito no número 1', 'Aguardando a página responder...'],
       botao='Falar próximo número')
captcha(d, destaque=1)
rodape(d, '4/6  Só depois da confirmação')
quadros.append(img)

# 5 numero 2 segurando
img, d = base('Número 2 confirmado: segurando Pressione e segure e aguardando a página.')
painel(d, ['Você falou: “dois” + “confirmar”', 'Segurando número 2...'],
       botao='Aguardando a página...')
captcha(d, destaque=2)
rodape(d, '5/6  Número 2 segurado por comando')
quadros.append(img)

# 6 continua normal
img, d = base('Captcha passou: robô continua sozinho na recuperação, código e salvar conta.')
d.rectangle([0, 238, W, H], fill=(32, 33, 36))
d.text((44, 320), 'Ajude a proteger', font=fb(36), fill='white')
d.text((44, 368), 'sua conta', font=fb(36), fill='white')
d.rounded_rectangle([44, 470, W - 44, 554], radius=10, outline=AZUL, width=4)
d.text((68, 496), 'recuperacao@exemplo.com', font=fr(24), fill='white')
d.rounded_rectangle([44, 610, W - 44, 690], radius=38, fill=AZUL)
d.text((176, 634), 'Enviar código', font=fb(27), fill='white')
d.rounded_rectangle([38, 740, W - 38, 840], radius=16, fill=(220, 245, 226))
d.text((62, 762), 'Depois: código + contas-salvas.txt', font=fb(23), fill=(20, 90, 45))
rodape(d, '6/6  Só o celular prova voz/toque reais')
quadros.append(img)

saida = os.path.expanduser(
    '~/workspace/your_files/previas-robo-hotmail/previa-robo-hotmail-v25.gif')
os.makedirs(os.path.dirname(saida), exist_ok=True)
quadros[0].save(saida, save_all=True, append_images=quadros[1:],
                duration=[2300, 2000, 2200, 2100, 2200, 2400], loop=0)
for i, q in enumerate(quadros):
    q.save(os.path.expanduser(
        '~/workspace/robo-hotmail-superior/ambiente-teste/quadro-v25-%d.png' % (i + 1)))
print('GIF:', saida, os.path.getsize(saida), 'bytes,', len(quadros), 'quadros')
