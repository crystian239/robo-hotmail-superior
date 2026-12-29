# GIF v2.8: sem voz/lista/selos/painel; captcha manual como v2.4.
# Ambiente de teste no PC, motor real; telas simuladas e rotuladas.
import os
from PIL import Image, ImageDraw, ImageFont

W, H = 540, 960
F = '/usr/share/fonts/truetype/dejavu/'
def fonte(nome, tam): return ImageFont.truetype(F + nome, tam)
fb = lambda t: fonte('DejaVuSans-Bold.ttf', t)
fr = lambda t: fonte('DejaVuSans.ttf', t)
AZUL, AZUL_ESC, FUNDO, CINZA, VERM, VERDE = (
    (11, 99, 206), (8, 62, 140), (245, 247, 250),
    (95, 99, 104), (217, 48, 37), (24, 128, 56))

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
    d.text((22, 14), 'Robô Hotmail Superior v2.8', font=fb(27), fill='white')
    d.text((22, 54), 'Ambiente de teste • motor real do app', font=fr(19), fill=(210, 228, 255))
    d.text((22, 84), 'SIMULADO — sem voz, sem lista, sem selos', font=fb(17), fill=(255, 224, 130))
    d.rectangle([0, 118, W, 238], fill=AZUL_ESC)
    for i, linha in enumerate(quebrar(d, status, fb(20), W - 44)[:4]):
        d.text((22, 130 + i * 27), linha, font=fb(20), fill='white')
    return img, d

def microsoft(d, y=300):
    cores = [(243, 83, 37), (129, 188, 6), (5, 166, 240), (255, 186, 8)]
    x = 150
    for i, cor in enumerate(cores):
        dx, dy = x + (i % 2) * 34, y + (i // 2) * 34
        d.rectangle([dx, dy, dx + 30, dy + 30], fill=cor)
    d.text((224, y + 8), 'Microsoft', font=fb(34), fill='white')

def spinner(d, cx=270, cy=610):
    d.arc([cx - 42, cy - 42, cx + 42, cy + 42], 30, 320, fill=AZUL, width=9)
    d.text((cx - 78, cy + 68), 'Carregando...', font=fb(27), fill=(210, 214, 220))

def rodape(d, texto, claro=False):
    d.text((22, H - 58), texto, font=fb(22), fill=(160, 200, 255) if claro else AZUL_ESC)

quadros = []

# 1 captcha manual
img, d = base('Verificação humana é sua parte: clique no bonequinho e segure. Depois o robô continua sozinho.')
d.rectangle([0, 238, W, H], fill=(32, 33, 36))
d.text((54, 300), 'Vamos provar que você', font=fb(34), fill='white')
d.text((92, 346), 'é um ser humano', font=fb(34), fill='white')
d.ellipse([54, 620, 132, 698], fill=(95, 99, 104))
d.text((76, 638), '♟', font=fb(42), fill='white')
d.rounded_rectangle([150, 620, 492, 698], radius=38, fill='white')
d.text((184, 644), 'Pressione e segure', font=fb(25), fill=AZUL)
d.rounded_rectangle([44, 610, 502, 708], radius=18, outline=VERM, width=6)
rodape(d, '1/7  Captcha manual, sem painel', claro=True)
quadros.append(img)

# 2 spinner + contagem
img, d = base('Microsoft carregando há 6s depois da verificação humana. Se não sair em 6s, o robô recarrega/confere a conta sozinho.')
d.rectangle([0, 238, W, H], fill=(32, 33, 36))
microsoft(d, 330); spinner(d)
d.rounded_rectangle([38, 760, W - 38, 828], radius=14, fill=(255, 224, 130))
d.text((62, 780), 'Vigia: limite curto de 12s', font=fb(25), fill=(70, 45, 0))
rodape(d, '2/7  Print 20:52 + contagem', claro=True)
quadros.append(img)

# 3 limite e rotas
img, d = base('Carregamento passou do limite: tentativa 1 de 4, recarregando esta tela sem perder o cadastro...')
d.rectangle([0, 238, W, H], fill='white')
rotas = ['1  Recarregar esta tela', '2  account.live.com',
         '3  Outlook: recuperação/caixa', '4  Segurança da conta']
yy = 320
for i, rota in enumerate(rotas):
    cor = AZUL if i == 0 else CINZA
    d.ellipse([42, yy, 92, yy + 50], fill=cor)
    d.text((58, yy + 9), str(i + 1), font=fb(26), fill='white')
    d.text((116, yy + 10), rota[3:], font=fb(25), fill=(32, 33, 36))
    if i == 0:
        d.rounded_rectangle([30, yy - 10, W - 30, yy + 62], radius=16, outline=VERM, width=6)
    yy += 104
d.text((42, yy + 24), 'Tentativas limitadas, sem loop infinito.', font=fr(22), fill=CINZA)
rodape(d, '3/7  Rotas limitadas da vigia')
quadros.append(img)

# 4 conta criada salva preliminar
img, d = base('Conta criada detectada: dados salvos em contas-salvas.txt. Abrindo Outlook para recuperação/caixa...')
d.rectangle([0, 238, W, H], fill='white')
microsoft(d, 300)
# logo texto escuro por cima do fundo branco
d.rectangle([220, 300, 470, 360], fill='white')
d.text((224, 308), 'Microsoft', font=fb(34), fill=(32, 33, 36))
d.ellipse([42, 430, 122, 510], fill=VERDE)
d.text((64, 448), '✓', font=fb(42), fill='white')
d.text((146, 440), 'Sua conta Microsoft', font=fb(28), fill=(32, 33, 36))
d.text((146, 482), 'crystian.teste•••••@hotmail.com', font=fr(21), fill=CINZA)
d.rounded_rectangle([38, 570, W - 38, 690], radius=16, fill=(232, 240, 254))
d.text((62, 592), 'contas-salvas.txt', font=fb(27), fill=AZUL_ESC)
d.text((62, 634), 'Status: criada - recuperação pendente', font=fr(21), fill=(32, 33, 36))
rodape(d, '4/7  Conta salva no arquivo')
quadros.append(img)

# 5 recuperacao
img, d = base('Robô preencheu o e-mail de recuperação e clicou em Enviar código sozinho.')
d.rectangle([0, 238, W, H], fill=(32, 33, 36))
d.text((44, 320), 'Ajude a proteger', font=fb(36), fill='white')
d.text((44, 368), 'sua conta', font=fb(36), fill='white')
d.text((44, 448), 'Adicione um endereço de email', font=fr(23), fill=(210, 214, 220))
d.rounded_rectangle([44, 520, W - 44, 604], radius=10, outline=AZUL, width=4)
d.text((68, 546), 'recuperacao@exemplo.com', font=fr(24), fill='white')
d.rounded_rectangle([44, 650, W - 44, 730], radius=38, fill=AZUL)
d.text((176, 674), 'Enviar código', font=fb(27), fill='white')
d.rounded_rectangle([34, 640, W - 34, 740], radius=18, outline=VERM, width=6)
rodape(d, '5/7  Recuperação automática', claro=True)
quadros.append(img)

# 6 codigo
img, d = base('Código pego na recuperação: preenchendo as 6 caixinhas mascaradas e clicando Verificar...')
d.rectangle([0, 238, W, H], fill=(32, 33, 36))
d.text((44, 330), 'Insira seu código', font=fb(36), fill='white')
d.text((44, 392), 'Código do último e-mail da Microsoft', font=fr(22), fill=(210, 214, 220))
for i in range(6):
    x = 40 + i * 78
    d.rounded_rectangle([x, 500, x + 64, 584], radius=10, outline=AZUL, width=4)
    d.text((x + 22, 524), '•', font=fb(38), fill='white')
d.rounded_rectangle([44, 660, W - 44, 740], radius=38, fill=AZUL)
d.text((204, 684), 'Verificar', font=fb(27), fill='white')
rodape(d, '6/7  Código sem mostrar', claro=True)
quadros.append(img)

# 7 pronta
img, d = base('Conta pronta: caixa de entrada aberta e mesmo registro do arquivo atualizado para pronta, sem duplicar.')
d.rectangle([0, 238, W, H], fill='white')
d.rectangle([0, 238, W, 330], fill=AZUL)
d.text((36, 268), 'Outlook', font=fb(34), fill='white')
d.text((36, 368), 'Caixa de Entrada', font=fb(32), fill=(32, 33, 36))
d.rounded_rectangle([36, 438, 250, 506], radius=12, fill=AZUL)
d.text((64, 458), 'Novo email', font=fb(24), fill='white')
d.rounded_rectangle([38, 570, W - 38, 710], radius=16, fill=(220, 245, 226))
d.text((62, 592), '✅ contas-salvas.txt', font=fb(27), fill=(20, 90, 45))
d.text((62, 638), 'Status: pronta • Downloads', font=fr(23), fill=(32, 33, 36))
rodape(d, '7/7  Só o celular prova a Microsoft real')
quadros.append(img)

saida = os.path.expanduser(
    '~/workspace/your_files/previas-robo-hotmail/previa-robo-hotmail-v28.gif')
os.makedirs(os.path.dirname(saida), exist_ok=True)
quadros[0].save(saida, save_all=True, append_images=quadros[1:],
                duration=[1900, 2200, 2100, 2100, 1900, 1900, 2400], loop=0)
for i, q in enumerate(quadros):
    q.save(os.path.expanduser(
        '~/workspace/robo-hotmail-superior/ambiente-teste/quadro-v28-%d.png' % (i + 1)))
print('GIF:', saida, os.path.getsize(saida), 'bytes,', len(quadros), 'quadros')
