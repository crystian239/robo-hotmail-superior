# GIF v2.7 simulado: painel compacto sobreposto nao desloca selos 1/2.
import os
from PIL import Image, ImageDraw, ImageFont
W,H=540,960
F='/usr/share/fonts/truetype/dejavu/'
fb=lambda t: ImageFont.truetype(F+'DejaVuSans-Bold.ttf',t)
fr=lambda t: ImageFont.truetype(F+'DejaVuSans.ttf',t)
AZUL=(11,99,206); ESC=(8,62,140); VERM=(217,48,37); AMA=(255,223,93)
CREME=(255,248,220); MARROM=(90,45,0); CINZA=(70,70,70)

def selo(d,c,n,r=21):
    x,y=c; d.ellipse([x-r,y-r,x+r,y+r],fill=VERM,outline=AMA,width=4)
    t=str(n); d.text((x-d.textlength(t,font=fb(28))/2,y-17),t,font=fb(28),fill='white')

def captcha(d,dy=0,deslocado=False):
    # area captcha (nao muda de lugar na v2.7)
    d.rectangle([0,300+dy,W,902],fill=(32,33,36))
    d.text((70,350+dy),'Vamos provar que você é',font=fb(30),fill='white')
    d.text((150,392+dy),'um ser humano',font=fb(30),fill='white')
    # bonequinho + oval
    c1=(105,760+dy); c2=(335,760+dy)
    d.ellipse([c1[0]-38,c1[1]-38,c1[0]+38,c1[1]+38],fill=(105,105,105))
    d.text((c1[0]-11,c1[1]-20),'♿',font=fb(34),fill='white')
    d.rounded_rectangle([160,722+dy,505,798+dy],radius=38,fill='white')
    d.text((205,742+dy),'Pressione e segure',font=fb(24),fill=AZUL)
    if deslocado:
        selo(d,(c1[0]-55,c1[1]-95),1); selo(d,(c2[0]-120,c2[1]-95),2)
    else:
        selo(d,c1,1); selo(d,c2,2)
    return c1,c2

def base(titulo):
    img=Image.new('RGB',(W,H),(235,244,255)); d=ImageDraw.Draw(img)
    d.rectangle([0,0,W,112],fill=AZUL)
    d.text((22,14),'Robô Hotmail Superior v2.7',font=fb(27),fill='white')
    d.text((22,56),titulo,font=fr(19),fill=(210,228,255))
    d.rectangle([0,112,W,205],fill=ESC)
    d.text((22,128),'Assistente numerou a tela.',font=fb(20),fill='white')
    d.text((22,158),'Fale o número; confirmo antes.',font=fb(20),fill='white')
    return img,d

def painel(d,recolhido=False):
    # sobreposto no topo, compacto, sem empurrar a pagina
    alt=92 if recolhido else 205
    d.rounded_rectangle([10,10,W-10,10+alt],radius=14,fill=CREME,outline=(200,160,60),width=3)
    d.text((26,24),'♿ Acessibilidade do captcha',font=fb(21),fill=MARROM)
    d.rounded_rectangle([372,20,516,58],radius=8,fill=(120,85,0))
    d.text((386,29),'▲ Mostrar' if recolhido else '▼ Recolher',font=fb(17),fill='white')
    if recolhido:
        d.text((26,66),'Lista recolhida. Números no lugar certo.',font=fr(17),fill=MARROM)
    else:
        linhas=['1 — Bonequinho de acessibilidade','2 — Pressione e segure',
                '3 — Pausar robô   4 — Formulário','5 — Tentar de novo']
        for i,l in enumerate(linhas):
            d.text((26,62+i*27),l,font=fb(18),fill=(35,35,35))
        d.rounded_rectangle([26,172,262,206],radius=8,fill=(0,130,70))
        d.text((52,179),'🎙 Falar número',font=fb(18),fill='white')
        d.rounded_rectangle([278,172,514,206],radius=8,fill=AZUL)
        d.text((318,179),'🔊 Repetir lista',font=fb(18),fill='white')

def rodape(d,txt):
    d.rectangle([0,H-58,W,H],fill=(18,18,20))
    d.text((22,H-42),txt,font=fb(19),fill=(160,200,255))

quadros=[]
# 1 antes
img,d=base('Antes: lista grande empurrava a página • SIMULADO')
d.rectangle([10,112,W-10,470],fill=CREME,outline=(200,160,60),width=3)
d.text((26,128),'♿ Lista grande tampando...',font=fb(22),fill=MARROM)
for i in range(7):
    d.text((26,168+i*36),f'{i+1} — elemento da lista',font=fb(20),fill=(35,35,35))
captcha(d,dy=170,deslocado=True); rodape(d,'1/5  Antes: números saíam do lugar'); quadros.append(img)
# 2 painel compacto
img,d=base('Painel compacto sobreposto • SIMULADO'); captcha(d); painel(d)
rodape(d,'2/5  Lista aberta: 1 e 2 no lugar certo'); quadros.append(img)
# 3 recolhido
img,d=base('Lista recolhida • SIMULADO'); captcha(d); painel(d,True)
rodape(d,'3/5  Recolheu: selos não se mexem'); quadros.append(img)
# 4 voz um
img,d=base('Você fala “um” e confirma • SIMULADO'); c1,c2=captcha(d); painel(d)
d.ellipse([c1[0]-46,c1[1]-46,c1[0]+46,c1[1]+46],outline=AMA,width=6)
rodape(d,'4/5  Clique no centro do bonequinho'); quadros.append(img)
# 5 voz dois
img,d=base('Você fala “dois” e confirma • SIMULADO'); c1,c2=captcha(d); painel(d,True)
d.ellipse([c2[0]-46,c2[1]-46,c2[0]+46,c2[1]+46],outline=AMA,width=6)
rodape(d,'5/5  Segura o centro do botão oval'); quadros.append(img)

saida=os.path.expanduser('~/workspace/your_files/previas-robo-hotmail/previa-robo-hotmail-v27.gif')
os.makedirs(os.path.dirname(saida),exist_ok=True)
quadros[0].save(saida,save_all=True,append_images=quadros[1:],
    duration=[2400,2800,2400,2400,2600],loop=0)
for i,q in enumerate(quadros):
    q.save(os.path.expanduser(f'~/workspace/robo-hotmail-superior/ambiente-teste/quadro-v27-{i+1}.png'))
print('GIF:',saida,os.path.getsize(saida),'bytes')
