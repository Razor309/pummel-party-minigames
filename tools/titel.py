"""Vorschaubild: titel.py quelle.jpg ziel.png "Titel" "Untertitel" [farbe]"""
import sys; from PIL import Image, ImageDraw, ImageFont, ImageFilter
q,z,t,u=sys.argv[1:5]; col=sys.argv[5] if len(sys.argv)>5 else '#ffcf33'
im=Image.open(q).convert('RGB'); w,h=im.size; r=16/9
if w/h>r: n=int(h*r); im=im.crop(((w-n)//2,0,(w+n)//2,h))
else: n=int(w/r); im=im.crop((0,(h-n)//2,w,(h+n)//2))
im=im.resize((1280,720),Image.LANCZOS); f=lambda s:ImageFont.truetype('C:/Windows/Fonts/impact.ttf',s)
s=150; d=ImageDraw.Draw(im)
while d.textlength(t,font=f(s))>1160: s-=4
lay=Image.new('RGBA',im.size,(0,0,0,0)); e=ImageDraw.Draw(lay); y=30
e.text((640,y+8),t,font=f(s),anchor='ma',fill=(0,0,0,170),stroke_width=14,stroke_fill=(0,0,0,170)); lay=lay.filter(ImageFilter.GaussianBlur(5)); e=ImageDraw.Draw(lay)
e.text((640,y),t,font=f(s),anchor='ma',fill=col,stroke_width=8,stroke_fill='#2b1a10')
if u: e.text((640,690),u,font=f(46),anchor='md',fill='white',stroke_width=5,stroke_fill='#2b1a10')
im=Image.alpha_composite(im.convert('RGBA'),lay).convert('RGB'); im.save(z)
