# Hose/Stutzen: Bund bis zur Naht und Stutzenumschlag entlang der Falte nachschneiden (Wunsch Pascal 15.12.2026).
# Aufruf: python3 -I scripts/kits-bottoms-bands.py images/kits images/kits
import sys
from PIL import Image
import numpy as np

def uniform_filter1d(a,k,axis=0,mode=None):
    a=np.asarray(a,float); p=k//2
    if a.ndim==1:
        ap=np.pad(a,p,mode='edge'); c=np.cumsum(np.insert(ap,0,0)); return (c[k:]-c[:-k])/k
    ap=np.pad(a,((0,0),(p,p)),mode='edge'); c=np.cumsum(np.insert(ap,0,0,axis=1),axis=1); return (c[:,k:]-c[:,:-k])/k
def median_filter(a,size,mode=None):
    p=size//2; ap=np.pad(a,p,mode='edge'); return np.array([np.median(ap[i:i+size]) for i in range(len(a))])

src, out = sys.argv[1], sys.argv[2]
def fix(n):
    sh=np.asarray(Image.open(f'{src}/{n}_shade.webp').convert('L')).astype(float)
    M=np.asarray(Image.open(f'{src}/{n}_mask.webp').convert('RGBA')).copy()
    alpha=M[...,3]>128; red=(M[...,0]>128)&alpha
    H,W=red.shape
    lum=uniform_filter1d(sh,3,axis=1)
    cols=[x for x in range(W) if red[:,x].any()]
    newb={}
    for x in cols:
        ys=np.where(red[:,x])[0]
        # oberes Rotsegment (Bund/Umschlag) – unteres Ende
        top=ys.min(); b=top
        while b+1<H and red[b+1,x]: b+=1
        if n.startswith('shorts'):
            lo,hi=b+2,min(H-4,b+45)
            g=lum[lo+3:hi+3,x]-lum[lo:hi,x]
            if len(g)==0: continue
            newb[x]=lo+int(np.argmax(g))+2
        else:
            lo,hi=b-25,min(H-1,b+20)
            newb[x]=lo+int(np.argmin(lum[lo:hi,x]))+1
    xs=np.array(sorted(newb)); bs=np.array([newb[x] for x in xs],float)
    # glätten je zusammenhängendem Stück
    seg=np.split(np.arange(len(xs)),np.where(np.diff(xs)>1)[0]+1)
    for s in seg:
        if len(s)<8: continue
        if True:
            xx=xs[s].astype(float); yy=bs[s].copy(); keep=np.ones(len(s),bool)
            for _ in range(5):
                c=np.polyfit(xx[keep],yy[keep],2); res=yy-np.polyval(c,xx)
                sd=np.std(res[keep])+1e-6; keep=np.abs(res)<1.5*sd
            bs[s]=np.polyval(c,xx)
        else:
            bs[s]=uniform_filter1d(median_filter(bs[s],size=31,mode='nearest'),9,mode='nearest')
    for x,nb in zip(xs,bs):
        nb=int(round(nb))
        ys=np.where(red[:,x])[0]; top=ys.min(); b=top
        while b+1<H and red[b+1,x]: b+=1
        R=M[:,x].copy()
        if nb>b:
            for y in range(b+1,nb+1):
                if alpha[y,x]: R[y,0]=255; R[y,1]=0; R[y,2]=0
        for y in range(nb+1,H): R[y,0]=0
        M[:,x]=R
    Image.fromarray(M,'RGBA').save(f'{out}/{n}_mask.webp',lossless=True)
for n in ['shorts1975','shorts1980','shorts1990','shorts2000','shorts2010','socksclassic','socksmodern']: fix(n)
