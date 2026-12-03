# Option B: procedural pixel packs on a shared 40x64 template, per-kind ramp + hand-pixel emblem
from PIL import Image, ImageDraw
W,H=40,64
OUT='art/proposed-packs/'
OL=(38,26,40,255)
ramps={ # dark, mid, light, hi
 'fortune':[(20,92,70),(36,150,108),(88,206,150),(170,240,200)],
 'tile':[(150,70,16),(222,128,40),(250,184,80),(255,228,150)],
 'star':[(74,34,120),(130,70,190),(176,118,236),(226,190,255)],
 'spirit':[(22,70,112),(40,128,176),(96,190,222),(190,236,250)],
}
GOLD=[(120,80,20),(214,160,60),(246,206,110),(255,240,180)]
CREAM=(250,242,222,255)
def emblem(k,d,cx,cy):
    P=lambda x,y,c: d.point((cx+x,cy+y),fill=c)
    if k=='fortune': # coin with square hole
        for y in range(-9,10):
            for x in range(-9,10):
                r=x*x+y*y
                if r<=81: P(x,y,GOLD[1] if r>50 else GOLD[2])
                if 58<r<=81: P(x,y,GOLD[0] if (x+y)>3 else GOLD[1])
        for y in range(-3,4):
            for x in range(-3,4): P(x,y,ramps[k][0]+(255,))
    if k=='tile': # ivory tile with pip
        d.rectangle((cx-8,cy-11,cx+8,cy+11),fill=(150,120,70,255)); d.rectangle((cx-8,cy-12,cx+7,cy+10),fill=CREAM)
        d.rectangle((cx-4,cy-8,cx+3,cy-2),fill=(180,50,34,255)); d.rectangle((cx-4,cy+1,cx+3,cy+7),fill=(45,76,156,255))
    if k=='star': # 4-point star
        for i in range(-12,13):
            w=max(0,(12-abs(i))//3)
            for j in range(-w,w+1): P(j,i,CREAM); P(i,j,CREAM)
        for j in range(-1,2):
            for i in range(-1,2): P(i,j,(255,255,255,255))
    if k=='spirit': # sunburst
        import math
        for a in range(16):
            t=a*math.pi/8; L=12 if a%2==0 else 8
            for r in range(3,L+1): P(round(math.cos(t)*r),round(math.sin(t)*r),CREAM)
        for y in range(-4,5):
            for x in range(-4,5):
                if x*x+y*y<=16: P(x,y,(255,255,255,255))
def pack(k):
    dk,md,lt,hi=[c+(255,) for c in ramps[k]]
    im=Image.new('RGBA',(W,H),(0,0,0,0)); d=ImageDraw.Draw(im)
    # body
    d.rectangle((3,6,W-4,H-7),fill=md)
    d.rectangle((3,6,6,H-7),fill=lt)           # left light band
    d.rectangle((W-7,6,W-4,H-7),fill=dk)       # right shade band
    d.rectangle((3,6,W-4,7),fill=hi)           # top highlight
    # crimps top & bottom (same on every pack)
    for y0,y1 in ((1,6),(H-6,H-1)):
        d.rectangle((2,y0,W-3,y1),fill=dk)
        for x in range(3,W-3,2): d.line((x,y0+1,x,y1-1),fill=md)
        d.line((2,y0 if y0==1 else y1,W-3,y0 if y0==1 else y1),fill=lt)
    # gold frame
    d.rectangle((7,12,W-8,H-13),outline=GOLD[1]+(255,)); d.rectangle((8,13,W-9,H-14),outline=GOLD[0]+(255,))
    d.rectangle((7,12,W-8,12),fill=GOLD[2]+(255,))
    d.rectangle((9,14,W-10,H-15),fill=dk if False else md)
    emblem(k,d,W//2,H//2)
    # outline
    a=im.getchannel('A'); px=im.load(); ap=a.load()
    out=Image.new('RGBA',(W+2,H+2),(0,0,0,0)); out.paste(im,(1,1))
    o=out.load(); ao=out.getchannel('A').load()
    for y in range(H+2):
        for x in range(W+2):
            if not ao[x,y] and any(0<=x+dx<W+2 and 0<=y+dy<H+2 and ao[x+dx,y+dy] for dx,dy in((1,0),(-1,0),(0,1),(0,-1))): o[x,y]=OL
    return out.resize(((W+2)*5,(H+2)*5),Image.NEAREST)
for k in ramps: pack(k).save(OUT+f'B_{k}.png')
print('ok')
