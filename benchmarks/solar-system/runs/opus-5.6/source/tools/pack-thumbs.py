# Packs the portraits into one small sheet with transparent backgrounds. Usage: python tools/pack-thumbs.py <folder with thumb-*.png> <out.webp>
import sys, math
from PIL import Image, ImageDraw, ImageFilter, ImageChops
src, out = sys.argv[1], sys.argv[2]; S, C = 112, 6
ids = ['sun','reddwarf','bluestar','whitedwarf','asteroid','mercury','venus','earth','moon','mars','jupiter','io','europa','ganymede','callisto','saturn','enceladus','titan','uranus','neptune','triton','pluto','charon','ceres','vesta','pallas','hygiea','encke','ironball','solar']
sheet = Image.new('RGBA', (S*C, S*math.ceil(len(ids)/C)), (0,0,0,0))
for i, n in enumerate(ids):
    if n == 'solar':
        k = 4; im = Image.new('RGBA', (S*k, S*k), (0,0,0,0)); d = ImageDraw.Draw(im); m = S*k/2
        for r, a in ((21, 0.4), (33, 2.6), (45, 4.4)):
            d.ellipse([m-r*k, m-r*k*0.52, m+r*k, m+r*k*0.52], outline=(243,238,226,120), width=5); x, y = m+r*k*math.cos(a), m+r*k*0.52*math.sin(a); q = 4.6*k; d.ellipse([x-q, y-q, x+q, y+q], fill=(243,238,226,255))
        d.ellipse([m-10*k, m-10*k, m+10*k, m+10*k], fill=(233,191,115,255)); im = im.resize((S,S), Image.LANCZOS)
    else:
        a = Image.open(f'{src}/thumb-{n}.png').convert('RGB'); w, h = a.size; box = 720 if n != 'encke' else 520; a = a.crop(((w-box)//2, (h-box)//2, (w+box)//2, (h+box)//2)).resize((S*2,S*2), Image.LANCZOS)
        l = a.convert('L').filter(ImageFilter.GaussianBlur(1.2)); alpha = l.point(lambda v: max(0, min(255, int((v-5)*9))))
        if n not in ('saturn','encke','asteroid','vesta','pallas','hygiea'): # round bodies keep their night side
            star = n in ('sun','reddwarf','bluestar','whitedwarf'); k = 4.2 if star else 3.75; r = S * math.tan(math.asin(1/k)) / math.tan(math.radians(19)) # the disc as the camera saw it
            disc = Image.new('L', a.size, 0); ImageDraw.Draw(disc).ellipse([S-r, S-r, S+r, S+r], fill=255); disc = disc.filter(ImageFilter.GaussianBlur(0.8)); alpha = disc if star else ImageChops.lighter(alpha, disc)
        a = a.convert('RGBA'); a.putalpha(alpha); im = a.resize((S,S), Image.LANCZOS)
    sheet.paste(im, (i%C*S, i//C*S))
sheet.save(out, quality=86, method=6); print(out, sheet.size)
