import sys
from PIL import Image, ImageDraw
src, out, k = sys.argv[1], sys.argv[2], int(sys.argv[3])
x0,y0,x1,y1 = [int(v) for v in sys.argv[4:8]] if len(sys.argv) > 7 else (0,0,None,None)
im = Image.open(src).convert('RGB')
if x1: im = im.crop((x0,y0,x1,y1))
else: x0=y0=0
im = im.resize((im.width*k, im.height*k), Image.NEAREST)
d = ImageDraw.Draw(im)
step = int(sys.argv[8]) if len(sys.argv) > 8 else 10
for gx in range(0, im.width//k+1, step):
    d.line([(gx*k,0),(gx*k,im.height)], fill=(255,0,255) if (gx+x0)%50==0 else (255,160,255), width=1)
    if (gx+x0)%50==0: d.text((gx*k+2,2), str(gx+x0), fill=(255,0,0))
for gy in range(0, im.height//k+1, step):
    d.line([(0,gy*k),(im.width,gy*k)], fill=(255,0,255) if (gy+y0)%50==0 else (255,160,255), width=1)
    if (gy+y0)%50==0: d.text((2,gy*k+2), str(gy+y0), fill=(255,0,0))
im.save(out)
