# GIF v2.6: selos 1 e 2 centrados, usando a imagem de referencia do Crystian.
import os
from PIL import Image, ImageDraw, ImageFont

W, H = 540, 960
F = '/usr/share/fonts/truetype/dejavu/'
def fonte(nome, tam): return ImageFont.truetype(F + nome, tam)
fb = lambda t: fonte('DejaVuSans-Bold.ttf', t)
fr = lambda t: fonte('DejaVuSans.ttf', t)
AZUL, AZUL_ESC, VERM, AMARELO = (11,99,206), (8,62,140), (217,48,37), (255,224,130)

ref = Image.open(os.path.expanduser(
    '~/workspace/user/files/850553_8_471p.jpg')).convert('RGB')
# Recorte da referencia: titulo do captcha ate abaixo dos botoes.
recorte = ref.crop((0, 820, 945, 1900)).resize((540, 617))
# Centros medidos na referencia 945x2048 e convertidos ao recorte 540x617:
# bonequinho (188,1716), botao oval (530,1716), recorte comeca em y=820.
CENTRO1 = (188 * 540 / 945, (1716 - 820) * 617 / 1080)
CENTRO2 = (530 * 540 / 945, (1716 - 820) * 617 / 1080)

def selo(d, centro, numero, raio=21):
    x, y = centro
    d.ellipse([x-raio, y-raio, x+raio, y+raio], fill=VERM,
              outline=(255,223,93), width=4)
    txt = str(numero)
    larg = d.textlength(txt, font=fb(28))
    d.text((x-larg/2, y-17), txt, font=fb(28), fill='white')

def quadro(status, rodape, modo):
    img = Image.new('RGB', (W, H), (32,33,36))
    d = ImageDraw.Draw(img)
    d.rectangle([0,0,W,112], fill=AZUL)
    d.text((22,14), 'Robô Hotmail Superior v2.6', font=fb(27), fill='white')
    d.text((22,54), 'Selos 1 e 2 centrados • SIMULADO', font=fr(19), fill=(210,228,255))
    d.rectangle([0,112,W,205], fill=AZUL_ESC)
    # quebra simples em duas linhas
    palavras, linhas, atual = status.split(), [], ''
    for p in palavras:
        if d.textlength(atual+' '+p, font=fb(20)) > W-44:
            linhas.append(atual); atual = p
        else:
            atual = (atual+' '+p).strip()
    if atual: linhas.append(atual)
    for i, linha in enumerate(linhas[:3]):
        d.text((22,124+i*27), linha, font=fb(20), fill='white')
    img.paste(recorte, (0,205))
    d = ImageDraw.Draw(img)
    c1 = (CENTRO1[0], CENTRO1[1]+205)
    c2 = (CENTRO2[0], CENTRO2[1]+205)
    if modo == 'antes':
        # Posicao antiga v2.5: canto superior esquerdo deslocado.
        selo(d, (c1[0]-34, c1[1]-34), 1)
        selo(d, (c2[0]-150, c2[1]-34), 2)
    else:
        selo(d, c1, 1)
        selo(d, c2, 2)
    if modo in ('um','dois'):
        c = c1 if modo == 'um' else c2
        d.ellipse([c[0]-43,c[1]-43,c[0]+43,c[1]+43], outline=AMARELO, width=6)
    d.rectangle([0,H-58,W,H], fill=(18,18,20))
    d.text((22,H-42), rodape, font=fb(20), fill=(160,200,255))
    return img

quadros = [
    quadro('Antes: 1 e 2 ficavam fora, no canto deslocado.', '1/5  Problema da v2.5', 'antes'),
    quadro('Corrigido: 1 sobre o bonequinho e 2 sobre o botão oval.', '2/5  Centros exatos', 'certo'),
    quadro('Você fala “um” e confirma: clique no centro do bonequinho.', '3/5  Comando número 1', 'um'),
    quadro('Você fala “dois” e confirma: segura o centro do botão.', '4/5  Comando número 2', 'dois'),
    quadro('Rolou ou redimensionou: selos acompanham os elementos.', '5/5  Só o celular prova o real', 'certo'),
]
saida = os.path.expanduser(
    '~/workspace/your_files/previas-robo-hotmail/previa-robo-hotmail-v26.gif')
os.makedirs(os.path.dirname(saida), exist_ok=True)
quadros[0].save(saida, save_all=True, append_images=quadros[1:],
                duration=[2200,2600,2200,2200,2400], loop=0)
for i, q in enumerate(quadros):
    q.save(os.path.expanduser(
        '~/workspace/robo-hotmail-superior/ambiente-teste/quadro-v26-%d.png' % (i+1)))
print('GIF:', saida, os.path.getsize(saida), 'bytes')
print('centro1 recorte:', CENTRO1, 'centro2 recorte:', CENTRO2)
