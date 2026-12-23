"""Bake reversible lenticular typography from the project's actual bundled faces.
Offline design tool: no font parser, morph solver or timers are shipped to visitors.
Run from repository root with fonttools, numpy and scipy installed.
"""
from fontTools.ttLib import TTFont
from fontTools.pens.basePen import BasePen
import numpy as np
from scipy.optimize import linear_sum_assignment
from pathlib import Path
from scipy.spatial.distance import cdist
import math,json,sys
ru = "--ru" in sys.argv

class Trace(BasePen):
 def __init__(self,g): super().__init__(g);self.cs=[]
 def _moveTo(self,p):self.cs.append([np.array(p,dtype=float)])
 def _lineTo(self,p):self.cs[-1].append(np.array(p))
 def _qCurveToOne(self,c,p):
  a=self.cs[-1][-1];c=np.array(c);p=np.array(p)
  self.cs[-1].extend((1-t)**2*a+2*(1-t)*t*c+t*t*p for t in np.linspace(0,1,10)[1:])
 def _curveToOne(self,c,d,p):
  a=self.cs[-1][-1];c=np.array(c);d=np.array(d);p=np.array(p)
  self.cs[-1].extend((1-t)**3*a+3*t*(1-t)**2*c+3*t*t*(1-t)*d+t**3*p for t in np.linspace(0,1,12)[1:])
 def _closePath(self):pass

s='Не гаси свет.' if ru else 'Leave a light on for me.'
def measure(path,size,ls):
 f=TTFont(path);gs=f.getGlyphSet();cm=f.getBestCmap();upm=f['head'].unitsPerEm;x=0;glyphs=[]
 for c in s:
  name=cm[ord(c)];pen=Trace(gs);gs[name].draw(pen)
  glyphs.append([np.array(t)*[size/upm,-size/upm]+[x,0] for t in pen.cs]);x+=(f['hmtx'][name][0]/upm+ls)*size
 return [[t+[500-x/2,0] for t in g] for g in glyphs]
if ru:
 a=measure('public/fonts/ru/afterlight-editorial-ru-regular.woff2',160,.005)
 b=measure('public/riven-orbit/RivenDisplayCyrillic-Regular.ttf',101.594,.026)
else:
 a=measure('node_modules/@fontsource/instrument-serif/files/instrument-serif-latin-400-normal.woff',124,.005)
 b=measure('public/riven-orbit/RivenDisplay-Regular.ttf',74.2,.026)
def ar(t):
 x,y=t.T;return .5*np.sum(x*np.roll(y,-1)-y*np.roll(x,-1))
def norm(c):
 return (c-c.min(0))/np.maximum(c.max(0)-c.min(0),.001)
def reg(t,n):
 t=np.vstack((t,t[0]));z=np.append(0,np.cumsum(np.linalg.norm(np.diff(t,axis=0),axis=1)))
 return np.stack([np.interp(np.arange(n)*z[-1]/n,z,t[:,j]) for j in [0,1]],axis=-1)
def align(u,v):
 # Shape correspondence, not raw perimeter. Map narrow serifs onto the same
 # stems and terminals of the angular destination; otherwise intermediate
 # paths can self-intersect into bright wedges, especially on f, h and e.
 n=len(u); U,V=norm(u),norm(v)
 def tang(a):
  t=np.roll(a,-1,axis=0)-np.roll(a,1,axis=0);return t/np.maximum(np.linalg.norm(t,axis=1)[:,None],.001)
 TU,TV=tang(U),tang(V); dist=cdist(U,V,'sqeuclidean')+.17*cdist(TU,TV,'sqeuclidean')
 diag=np.arange(n)
 shift=min(range(n),key=lambda k:dist[diag,(diag-k)%n].mean())
 def solve(shift):
  d=np.roll(dist,shift,axis=1);D=np.full((n+1,n+1),np.inf);D[0,0]=0; choices=np.zeros((n,n),dtype=np.int8)
  for i in range(n):
   for j in range(max(0,i-n//3),min(n,i+n//3+1)):
    candidates=(D[i,j],D[i,j+1]+.055,D[i+1,j]+.055)
    best=min(range(3),key=candidates.__getitem__);D[i+1,j+1]=candidates[best]+d[i,j];choices[i,j]=best
  i=j=n-1;out=[]
  while i>=0 and j>=0:
   out.append((i,(j-shift)%n));r=choices[i,j];i-=int(r!=2);j-=int(r!=1)
  out.reverse();return D[n,n],out
 _,map_=min((solve(shift+d) for d in [-3,0,3]),key=lambda a:a[0]);ix,iy=np.asarray(map_).T
 return u[ix],v[iy]
pairs=[]
for k,(aa,bb) in enumerate(zip(a,b)):
 if not aa:continue
 # Main body first, match cut-outs by centre and size, collapse orphan contours into their actual local face.
 aa=sorted(aa,key=lambda t:-abs(ar(t)));bb=sorted(bb,key=lambda t:-abs(ar(t)))
 am, bm = aa[0],bb[0]
 def center(t):return (t.max(0)+t.min(0))/2
 def to(c,src,dst):return dst.min(0)+(c-src.min(0))/np.maximum(np.ptp(src,axis=0),.001)*np.ptp(dst,axis=0)
 def loc(t,base):return (center(t)-base.min(0))/np.maximum(np.ptp(base,axis=0),.01)
 pair=[(am,bm)];nr,nc=len(aa)-1,len(bb)-1; takenA,takenB=set(),set()
 if nr and nc:
  rr,cc=linear_sum_assignment([[np.linalg.norm(loc(x,am)-loc(y,bm)) for y in bb[1:]] for x in aa[1:]])
  for i,j in zip(rr,cc):pair.append((aa[i+1],bb[j+1]));takenA.add(i);takenB.add(j)
 for i,t in enumerate(aa[1:]):
  if i not in takenA:pair.append((t,np.array([to(center(t),am,bm)])))
 for j,t in enumerate(bb[1:]):
  if j not in takenB:pair.append((np.array([to(center(t),bm,am)]),t))
 for src,dst in pair:
  n=72 if max(abs(ar(src)),abs(ar(dst)))>170 else 32
  u=reg(src,n) if len(src)>1 else np.repeat(src,n,0);v=reg(dst,n) if len(dst)>1 else np.repeat(dst,n,0)
  if ar(u)*ar(v)<0:v=v[::-1]
  if np.ptp(u,axis=0).max() and np.ptp(v,axis=0).max():
   u,v=align(u,v)
  pairs.append((u,v,k))
origin=center(a[-1][0]) if ru else center(min(a[s.index('i')],key=lambda t:abs(ar(t))))
ease=lambda x:(np.clip(x,0,1)**2*(3-2*np.clip(x,0,1)))

# Store only the two registered contour bases, once, delta-packed to a tenth
# of the 1000-unit viewBox. Bending and local exposure are analytic at runtime.
import base64
wire=bytearray()
def var(n):
 while n>=128:wire.append((n&127)|128);n>>=7
 wire.append(n)
def signed(n):var(2*n if n>=0 else -2*n-1)
var(len(pairs))
for u,v,k in pairs:
 var(k);var(len(u));last=[0]*4
 for coord in np.round(np.column_stack((u,v))*10).astype(int):
  for j,n in enumerate(coord):
   signed(int(n)-last[j]);last[j]=int(n)
out=Path('src/components/passageLensRu.generated.ts' if ru else 'src/components/passageLens.generated.ts')
ru_meta = ''
if ru:
 extents=[p for u,v,_ in pairs for edge in [u,v] for p in edge[:,0]]
 span=math.ceil(max(abs(x-origin[0]) for x in extents))
 ru_meta='export const waveReach = '+str(span)+';\n'
out.write_text('// Generated by scripts/generate-passage-lens.py. Two registered contours only.\nexport const lensOrigin = '+json.dumps([round(d,3) for d in origin])+' as const;\n'+ru_meta+'export const lensBasis = "'+base64.b64encode(wire).decode()+'";\n')
print('origin',origin,'bytes',out.stat().st_size)
