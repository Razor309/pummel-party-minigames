"""Bogen aus der Serie: python tools/serie.py <ordner> <ziel.png> [Spalten]. Schneidet das Spielbild aus dem Editorfenster."""
import sys, glob, os
from PIL import Image, ImageDraw
F = sorted(glob.glob(os.path.join(sys.argv[1], '*.png'))); C = int(sys.argv[3]) if len(sys.argv) > 3 else 5; W, H = 380, 213
out = Image.new('RGB', (C*W, (len(F)+C-1)//C*H)); d = ImageDraw.Draw(out)
for i, f in enumerate(F):
    im = Image.open(f).convert('RGB').crop((475, 102, 1488, 671)).resize((W-2, H-2), Image.LANCZOS); out.paste(im, (i%C*W, i//C*H)); d.text((i%C*W+4, i//C*H+4), str(i), fill='white')
out.save(sys.argv[2])
