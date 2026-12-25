"""Bake a visibility field and first diffuse bounce for the studio.

Usage: node qa/trace/export.mjs bake
       python qa/trace/bake.py bake --cell .20 --rays 196 --bounce 336
Only the packed fields are needed by the game. Distances use metres.
"""
import os
import sys
import time
import json
import base64
import gzip
import argparse
from pathlib import Path
import hashlib
os.environ["OPENBLAS_NUM_THREADS"]="1"
os.environ["OMP_NUM_THREADS"]="1"
os.environ["MKL_NUM_THREADS"]="1"
if os.name=="nt":
    import ctypes
    k=ctypes.windll.kernel32
    k.SetPriorityClass(k.GetCurrentProcess(),0x4000)
else:
    os.nice(10)
import numpy as np
from embreex.rtcore_scene import EmbreeScene
from embreex.mesh_construction import TriangleMesh

def options():
    a=argparse.ArgumentParser()
    a.add_argument('directory',type=Path)
    a.add_argument('--cell',type=float,default=.22)
    a.add_argument('--rays',type=int,default=196)
    a.add_argument('--bounce',type=int,default=324)
    a.add_argument('--bounds',nargs=6,type=float,default=[-46.4,-.8,-36,44.8,14.4,56])
    a.add_argument('--output',type=Path)
    a.add_argument('--only',choices=['ao','light','all','pack'],default='all')
    a.add_argument('--start',type=float,default=0)
    a.add_argument('--end',type=float,default=1)
    a.add_argument('--job',type=str,default='single')
    a.add_argument('--chunk',type=int,default=145000)
    a.add_argument('--fresh',action='store_true')
    return a.parse_args()

def hemi_directions(n):
    # Equal areas on the sphere, using the same layout at neighbouring points.
    y=(np.arange(n,dtype='f')+.5)*(2/n)-1
    angle=(np.arange(n)*2.39996323).astype('f')
    r=np.sqrt(np.maximum(0,1-y*y))
    return np.stack([np.sin(angle)*r,y,np.cos(angle)*r],axis=1)

def points(a,b,size,cell,origin):
    k=np.arange(a,b,dtype='int32')
    x=k%size[0]
    y=(k//size[0])%size[1]
    z=k//(size[0]*size[1])
    return origin+(np.stack([x,y,z],axis=1).astype('f')+.5)*cell

def normalize(v):
    return v/np.maximum(np.sqrt((v*v).sum(axis=1,keepdims=True)),1.e-12)

def ambient(scene,orig,dirs,n,cell):
    d=scene.run(orig,dirs,query='DISTANCE')
    # Blend local contacts with room-scale sky occlusion, preserving smooth gradients.
    d=np.maximum(d,0)
    t=np.minimum(d,44)
    ao=(.79*(1-np.exp(-t*1.36))+.21*np.sqrt(t/(t+4.6)))
    data=ao.reshape(-1,n).mean(axis=1)
    return np.clip(data*255+.5,0,255).astype('uint8')[:,None]

def indirect(scene,orig,dirs,n,mat,sun):
    hit=scene.run(orig,dirs,output=1)
    ids=hit['primID']
    free=ids<0
    hitd=hit['tfar']
    # Upper hemisphere rays without a hit sample the sky.
    sky=free.astype('f')*np.clip((dirs[:,1]+.15)*1.35,0,1)
    rgb=sky[:,None]*np.array([.76,.88,1.02],dtype='f')
    lamp=np.zeros(len(ids),dtype='f')
    mask=np.nonzero((~free)&(hitd>.0008))[0]
    if mask.size:
        nr=normalize(hit['Ng'][mask])
        dr=dirs[mask]
        nr*=np.where((nr*dr).sum(axis=1,keepdims=True)<0,1.,-1.).astype('f')
        q=orig[mask]+dr*hitd[mask,None]+nr*.013
        info=mat[ids[mask]]
        emission=info[:,3]
        # Diffuse contribution of the sun and one Monte Carlo sky bounce.
        ndotl=(nr*sun).sum(axis=1)
        lit=np.nonzero(ndotl>0)[0]
        direct=np.zeros(len(q),dtype='f')
        if lit.size:
            sd=np.tile(sun,(len(lit),1))
            sun_open=scene.run(q[lit],sd,query='OCCLUDED')<0
            direct[lit]=sun_open*ndotl[lit]
        rand=np.roll(dr,max(1,n//3),axis=0)
        rand[:,1]*=-1
        rand[:,2]*=-1
        bounce=normalize(nr+rand)
        vis=scene.run(q,bounce,query='OCCLUDED')<0
        sky2=vis*np.clip(bounce[:,1]*1.4+.15,0,1)
        rgb[mask]=info[:,:3]*(.061+sky2[:,None]*np.array([.52,.66,.74],dtype='f')+direct[:,None]*np.array([.92,.797,.63],dtype='f')+emission[:,None]*.47)
        lamp[mask]=emission
    # Integration over the sphere followed by perceptual encoding.
    integrated=rgb.reshape(-1,n,3).mean(axis=1)
    lights=lamp.reshape(-1,n).mean(axis=1)
    out=np.concatenate([integrated,lights[:,None]],axis=1)
    return np.clip(np.sqrt(out)*213+.5,0,255).astype('uint8')

def run(args,kind,scene,mat,sha,sun):
    cell=args.cell*(1 if kind=='ao' else 2)
    origin=np.array(args.bounds[:3],dtype='f')
    size=np.ceil((np.array(args.bounds[3:])-origin)/cell-1.e-5).astype('int32')
    n=args.rays if kind=='ao' else args.bounce
    channels=1 if kind=='ao' else 4
    total=int(size.prod())
    first=int(total*args.start)
    last=int(total*args.end)
    job=args.job
    name=args.directory/(kind+'_'+job)
    cfg=dict(version=2,mesh=sha,lower=origin.tolist(),cell=cell,size=size.tolist(),channels=channels,n=n,first=first,last=last)
    meta=name.with_suffix('.json')
    dst=name.with_suffix('.bin')
    saved=0
    if not args.fresh and meta.exists() and dst.exists():
        prev=json.loads(meta.read_text())
        if prev==cfg:saved=dst.stat().st_size//channels
    print(kind,job,'size',size,'range',first,last,'samples',n,'resuming',saved,flush=True)
    meta.write_text(json.dumps(cfg))
    start=time.perf_counter()
    step=max(1,args.chunk//n)
    report=start+14
    pattern=hemi_directions(n)
    with dst.open('ab' if saved else 'wb') as f:
        for i in range(first+saved,last,step):
            j=min(i+step,last)
            p=points(i,j,size,cell,origin)
            origins=np.repeat(p,n,axis=0)
            directions=np.tile(pattern,(len(p),1))
            if kind=='ao':
                result=ambient(scene,origins,directions,n,cell)
            else:
                result=indirect(scene,origins,directions,n,mat,sun)
            if result.shape!=(j-i,channels):raise ValueError(result.shape)
            f.write(result.tobytes())
            now=time.perf_counter()
            if now>report or j==last or i==first+saved:
                f.flush()
                secs=now-start
                count=j-first-saved
                print('%s %s %5.1f%%   %.2f M probes/samples per second   elapsed %ds   eta %ds'%
                    (kind,job,100*(j-first)/max(1,last-first),count*n/(secs*1e6),secs,(last-j)*secs/max(1,count)),flush=True)
                report=now+45
    if dst.stat().st_size!=(last-first)*channels:raise ValueError('incomplete field')

def blur(src,passes):
    a=src.astype('f')/255
    for i in range(passes):
        for axis in (0,1,2):
            sl=[slice(None)]*4
            part=a.swapaxes(0,axis)
            tmp=part[0].copy()
            for k in range(1,len(part)-1):
                val=part[k].copy()
                part[k]=part[k-1]*0+tmp*.25+part[k]*.5+part[k+1]*.25
                tmp=val
    return np.clip(a*255+.5,0,255).astype('uint8')

def pack(args,sha):
    results={}
    for kind in ('ao','light'):
        rows=[]
        for meta in sorted(args.directory.glob(kind+'_*.json')):
            cfg=json.loads(meta.read_text())
            if cfg['mesh']!=sha:continue
            rows.append((cfg['first'],cfg['last'],meta.with_suffix('.bin'),cfg))
        rows.sort()
        if not rows:raise RuntimeError('Missing '+kind)
        opts=rows[0][-1]
        w,h,d=opts['size']
        c=opts['channels']
        raw=np.empty((w*h*d,c),dtype='uint8')
        offset=0
        for x,y,file,cfg in rows:
            if x!=offset or cfg['size']!=opts['size'] or cfg['lower']!=opts['lower'] or cfg['cell']!=opts['cell']:raise RuntimeError('Volume ranges do not match '+str(file))
            raw[x:y]=np.fromfile(file,dtype='uint8').reshape(y-x,c)
            offset=y
        if offset!=len(raw):raise RuntimeError('Incomplete volume')
        raw=raw.reshape(d,h,w,c)
        if kind=='light':
            raw=blur(raw,2)
            # Avoid storing nearly identical RGB planes. Preserve the warm-cool difference.
            lum=raw[:,:,:,1].astype('i2')
            hue=raw[:,:,:,0].astype('i2')-raw[:,:,:,2].astype('i2')
            lamp=raw[:,:,:,3].astype('i2')
            raw=np.stack([np.minimum((lum+2)//4,63)*4,np.clip((hue+131)//8,0,31)*8,np.minimum((lamp+3)//8,31)*8],axis=3).astype('uint8')
        else:
            raw=(raw.astype('uint16')+1)//3*3
            raw=np.clip(raw,0,255).astype('uint8')
        encoded=gzip.compress(raw.tobytes(),compresslevel=6,mtime=0)
        results[kind]=dict(size=opts['size'],cell=opts['cell'],origin=opts['lower'],channels=raw.shape[-1],raw=int(raw.size),source=base64.b64encode(encoded).decode('ascii'))
        print(kind,'packed',len(encoded),'bytes',flush=True)
    out=args.output or args.directory/'light.json'
    out.parent.mkdir(parents=True,exist_ok=True)
    out.write_text(json.dumps(results,separators=(',',':')),encoding='utf-8')

def main():
    args=options()
    mesh=args.directory/'mesh.f32'
    sha=hashlib.sha256(mesh.read_bytes()).hexdigest()[:16]
    if args.only!='pack':
        tri=np.fromfile(mesh,dtype='<f4').reshape(-1,13)
        positions=tri[:,:9].copy().reshape(-1,3,3)
        mat=tri[:,9:].copy()
        scene=EmbreeScene()
        geo=TriangleMesh(scene,positions)
        sun=normalize(np.array([[-31.,73.,36.]],dtype='f'))[0]
        for kind in ('ao','light'):
            if args.only in (kind,'all'):run(args,kind,scene,mat,sha,sun)
    if args.only=='pack' or (args.only=='all' and args.start==0 and args.end==1):
        pack(args,sha)
if __name__=='__main__':main()
