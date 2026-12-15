#!/usr/bin/env python3
"""Gera assets/print.png e assets/demo.gif (820x460) com PIL.

Cena: a parede de produção — cortiça, cartões de cena da demo
"A Última Balsa" presos com pregadores e ligados por barbante vermelho.
No GIF, um ponto de luz percorre o barbante na ordem narrativa.
"""
import math
import os
import random

from PIL import Image, ImageDraw, ImageFont

RAIZ = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
W, H = 820, 460
SERIF = "/usr/share/fonts/truetype/dejavu/DejaVuSerif-Bold.ttf"
SERIF_I = "/usr/share/fonts/truetype/dejavu/DejaVuSerif-Italic.ttf"
MONO = "/usr/share/fonts/truetype/dejavu/DejaVuSansMono.ttf"
MONO_B = "/usr/share/fonts/truetype/dejavu/DejaVuSansMono-Bold.ttf"

# (id, enquadramento, movimento, locação, duração) — dados reais da demo
CARTOES = [
    ("1A", "GPG", "grua", "Cais do rio", "6,5s"),
    ("1B", "PM", "travelling", "Cais do rio", "8,7s"),
    ("2A", "PP", "estatica", "Cabine da balsa", "6,4s"),
    ("2B", "PA", "panoramica", "Cabine da balsa", "4,3s"),
    ("3A", "PG", "dolly-in", "Convés", "9,8s"),
    ("3B", "DETALHE", "estatica", "Convés", "5,3s"),
    ("4A", "PM", "mao", "Cais do rio", "8,6s"),
    ("4B", "PPP", "zoom", "Convés", "7,4s"),
]
POS = [(36, 96), (238, 118), (440, 92), (632, 116),
       (52, 282), (254, 300), (452, 278), (640, 298)]
CW, CH = 158, 132


def fonte(caminho, tam):
    return ImageFont.truetype(caminho, tam)


def cortica():
    img = Image.new("RGB", (W, H), (110, 82, 51))
    d = ImageDraw.Draw(img)
    rnd = random.Random(821)
    for _ in range(2600):
        x, y = rnd.randrange(W), rnd.randrange(H)
        tom = rnd.choice([(185, 141, 87), (173, 129, 78), (196, 152, 96), (160, 118, 70)])
        d.ellipse([x, y, x + rnd.randrange(2, 7), y + rnd.randrange(2, 5)], fill=tom)
    d.rectangle([0, 0, W - 1, H - 1], outline=(74, 52, 29), width=16)
    return img


def silhueta(d, cx, base, altura, tom=(43, 33, 24)):
    r = altura * 0.11
    d.ellipse([cx - r, base - altura, cx + r, base - altura + 2 * r], fill=tom)
    larg = altura * 0.30
    d.polygon([(cx - larg / 2, base), (cx - larg / 2, base - altura + r * 2.4),
               (cx + larg / 2, base - altura + r * 2.4), (cx + larg / 2, base)], fill=tom)


def cartao(img, x, y, dados, angulo, destaque=False):
    pid, enq, mov, loc, dur = dados
    c = Image.new("RGBA", (CW + 24, CH + 30), (0, 0, 0, 0))
    d = ImageDraw.Draw(c)
    d.rectangle([14, 16, 14 + CW, 16 + CH], fill=(253, 246, 227),
                outline=(179, 39, 30) if destaque else (120, 95, 60), width=3 if destaque else 1)
    # quadro desenhado
    qx, qy, qw, qh = 22, 24, CW - 16, 74
    d.rectangle([qx, qy, qx + qw, qy + qh], fill=(244, 234, 216), outline=(43, 33, 24), width=2)
    horizonte = qy + qh * 0.58
    d.rectangle([qx, horizonte, qx + qw, qy + qh], fill=(217, 196, 154))
    d.ellipse([qx + qw * 0.68, qy + 8, qx + qw * 0.68 + 16, qy + 24], fill=(224, 164, 88))
    escala = {"GPG": 0.24, "PG": 0.48, "PM": 0.74, "PA": 0.86,
              "PP": 1.2, "PPP": 1.8, "DETALHE": 0.6}[enq]
    silhueta(d, qx + qw / 3, qy + qh - 3, qh * escala)
    if enq in ("PA", "PM"):
        silhueta(d, qx + qw * 2 / 3, qy + qh - 3, qh * escala * 0.92, (84, 64, 42))
    for f in (1 / 3, 2 / 3):  # regra dos terços
        for t in range(0, qh, 7):
            d.line([qx + qw * f, qy + t, qx + qw * f, qy + t + 3], fill=(138, 109, 59))
    if mov != "estatica":  # seta de movimento
        ay = qy + qh - 9
        for t in range(qx + 10, qx + qw - 18, 9):
            d.line([t, ay, t + 5, ay], fill=(179, 39, 30), width=2)
        d.polygon([(qx + qw - 16, ay - 4), (qx + qw - 6, ay), (qx + qw - 16, ay + 4)],
                  fill=(179, 39, 30))
    d.text((qx + 2, qy + 2), f"{pid} {enq}", font=fonte(MONO_B, 11), fill=(43, 33, 24))
    d.text((22, 24 + qh + 5), f"{mov} · {dur}", font=fonte(MONO, 11), fill=(179, 39, 30))
    d.text((22, 24 + qh + 21), loc, font=fonte(MONO, 11), fill=(61, 44, 30))
    # pregador
    px = 14 + CW // 2 - 7
    d.rectangle([px, 0, px + 14, 30], fill=(201, 161, 92), outline=(138, 106, 52))
    d.rectangle([px + 2, 12, px + 12, 16], fill=(122, 122, 122))
    # alfinete vermelho
    d.ellipse([14 + CW - 18, 20, 14 + CW - 6, 32], fill=(179, 39, 30))
    c = c.rotate(angulo, resample=Image.BICUBIC, expand=False)
    img.paste(c, (x - 12, y - 14), c)


def cena(passo=None):
    img = cortica()
    d = ImageDraw.Draw(img)
    d.text((34, 26), "ARA 821 · Storyboards", font=fonte(SERIF, 30), fill=(253, 246, 227))
    d.text((36, 62), "parede de produção — “A Última Balsa” · 8 planos · 57,0s",
           font=fonte(SERIF_I, 16), fill=(240, 220, 178))
    # barbante vermelho na ordem narrativa
    pontos = [(x + CW // 2, y + 4) for x, y in POS]
    d.line(pontos, fill=(179, 39, 30), width=3)
    for i, (x, y) in enumerate(POS):
        cartao(img, x, y, CARTOES[i], ((i * 37) % 7) - 3,
               destaque=(passo is not None and i == passo % len(POS)))
    d = ImageDraw.Draw(img)
    for px, py in pontos:
        d.ellipse([px - 4, py - 4, px + 4, py + 4], fill=(179, 39, 30))
    if passo is not None:  # luz percorrendo o barbante
        total = len(pontos) - 1
        t = (passo % 12) / 11 * total
        i = min(int(t), total - 1)
        f = t - i
        x = pontos[i][0] + (pontos[i + 1][0] - pontos[i][0]) * f
        y = pontos[i][1] + (pontos[i + 1][1] - pontos[i][1]) * f
        for r, cor in [(13, (255, 190, 120)), (8, (255, 220, 160)), (4, (255, 250, 230))]:
            d.ellipse([x - r, y - r, x + r, y + r], fill=cor)
    return img


def main():
    os.makedirs(os.path.join(RAIZ, "assets"), exist_ok=True)
    cena(passo=4).save(os.path.join(RAIZ, "assets", "print.png"))
    quadros = [cena(passo=i).quantize(colors=128) for i in range(12)]
    quadros[0].save(os.path.join(RAIZ, "assets", "demo.gif"), save_all=True,
                    append_images=quadros[1:], duration=220, loop=0)
    print("assets/print.png e assets/demo.gif gerados (820x460, 12 quadros)")


if __name__ == "__main__":
    main()
