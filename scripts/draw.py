# Not part of the app. Run by hand, with Pillow and fontTools, when the logo changes: python3 scripts/draw.py
# Draws the icons and the share picture from the same shapes as public/icon.svg.
from PIL import Image, ImageDraw, ImageFont
import io, os
from fontTools.ttLib import TTFont
ROOT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','')
G=(11,95,73);P=(251,247,239);Y=(224,160,33);R=(168,58,38);INK=(33,26,20)
def mark(size, pad=0, bg=G, round_=True):
    S=size*4; im=Image.new('RGBA',(S,S),(0,0,0,0)); d=ImageDraw.Draw(im); k=S/32
    d.rounded_rectangle([0,0,S-1,S-1], radius=8.5*k if round_ else 0, fill=bg)
    f=(1-pad); c=16
    def pt(x,y): return ((c+(x-c)*f)*k,(c+(y-c)*f)*k)
    # diamond with soft corners: a polygon drawn with a thick outline
    r=1.6
    body=[(16,6.9),(24.6,15.5),(16,24.1),(7.4,15.5)]
    d.polygon([pt(*p) for p in body], fill=P)
    d.line([pt(*p) for p in body+[body[0],body[1]]], fill=P, width=int(2*r*k*f*0.95), joint='curve')
    tail=[(8.6,18.6),(7.6,26.3),(14.6,23.2)]
    d.polygon([pt(*p) for p in tail], fill=P)
    d.polygon([pt(*p) for p in [(16,10.9),(20.6,15.5),(16,20.1),(11.4,15.5)]], fill=Y)
    d.polygon([pt(*p) for p in [(16,13.6),(17.9,15.5),(16,17.4),(14.1,15.5)]], fill=bg)
    return im.resize((size,size),Image.LANCZOS)
def weave(d,x0,y0,w,h,c1,c2,c3,lw):
    x=x0
    while x<x0+w:
        m=y0+h/2; u=h/2
        d.line([(x,m-u),(x+u,m),(x,m+u)],fill=c1,width=lw); d.line([(x+4*u,m-u),(x+3*u,m),(x+4*u,m+u)],fill=c1,width=lw)
        d.line([(x+2*u,m-u),(x+3*u,m),(x+2*u,m+u),(x+u,m),(x+2*u,m-u)],fill=c2,width=lw)
        d.polygon([(x+2*u,m-u*.5),(x+2.5*u,m),(x+2*u,m+u*.5),(x+1.5*u,m)],fill=c3)
        x+=4*u
def font(size,w=800):
    f=TTFont(ROOT+'public/fonts/figtree-latin-wght-normal.woff2'); f.flavor=None; b=io.BytesIO(); f.save(b); b.seek(0); t=ImageFont.truetype(b,size); t.set_variation_by_axes([w]); return t
out=ROOT+'public/'
mark(192).save(out+'icon-192.png',optimize=True); mark(512).save(out+'icon-512.png',optimize=True)
mark(512,pad=.22,round_=False).convert('RGB').save(out+'icon-mask-512.png',optimize=True)
W,H=1200,630; im=Image.new('RGB',(W,H),(247,244,238)); d=ImageDraw.Draw(im)
weave(d,0,H-54,W+200,54,G,Y,R,5)
im.paste(mark(112),(80,72),mark(112))
d.text((80,232),'Your shop answers,',font=font(84),fill=INK); d.text((80,326),'even while you sleep.',font=font(84),fill=G)
d.text((82,446),'A chat that answers customers from your own facts,',font=font(34,500),fill=(92,80,68)); d.text((82,490),'and asks you when it does not know.',font=font(34,500),fill=(92,80,68))
im.save(out+'share.png',optimize=True)
