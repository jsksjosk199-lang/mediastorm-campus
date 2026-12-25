"""Build the campus diffuse probe field offline. See README.md for the SDK step.

The DLL never ships in the game. Input is the mesh exported by export.mjs.
A run is restartable at a completed tile. The mesh, kernel and sampling
parameters must match exactly before an existing tile can be reused.
"""
import argparse
import base64
import ctypes as C
import gzip
import hashlib
import json
import os
import time
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import numpy as np

P = C.c_void_p
I = C.c_int32


class Grid(C.Structure):
    _fields_ = [('base', C.c_float*3), ('step', C.c_float), ('size', I*3)]


def directions(n):
    # Equal solid-angle samples at the primary hit. For each subsequent
    # diffuse bounce, independently permute and rotate the stratification.
    rng = np.random.default_rng(84162)
    i = np.arange(n)
    y = (i+.5) * 2 / n - 1
    radius = np.sqrt(1-y*y)
    result = np.empty((n, 4, 3), 'f')
    for j in range(4):
        a = i*2.399963229728653+j*1.317
        offset = np.stack([np.sin(a)*radius, y, np.cos(a)*radius], axis=1)
        if j:
            rng.shuffle(offset)
        result[:,j,:] = offset
    return result


class Engine:
    def __init__(self, filename, triangles):
        fn = Path(filename).resolve()
        self.directory = os.add_dll_directory(str(fn.parent)) if os.name == 'nt' else None
        lib = C.CDLL(str(fn))
        lib.make_stage.argtypes = [P, I]
        lib.make_stage.restype = P
        lib.release_stage.argtypes = [P]
        lib.release_stage.restype = None
        lib.visibility.argtypes = [P,P,P,I,I,I,P]
        lib.visibility.restype = I
        lib.transport.argtypes = [*lib.visibility.argtypes, I]
        lib.transport.restype = I
        self.lib = lib
        self.data = np.ascontiguousarray(triangles, dtype='f').reshape(-1,13)
        if not self.data.size or not np.isfinite(self.data).all():
            raise ValueError('Bad triangle/colour data')
        self.ptr = self.lib.make_stage(self.data.ctypes.data,len(self.data))
        if not self.ptr:
            raise RuntimeError('Embree stage failed to initialise')

    def tile(self, kind, grid, rays, first, last, depth):
        ao = kind=='ao'
        result = np.empty((last-first, 1 if ao else 7), dtype='u1' if ao else 'f')
        args = (self.ptr, C.byref(grid), rays.ctypes.data, len(rays), first, last, result.ctypes.data)
        status = self.lib.visibility(*args) if ao else self.lib.transport(*args, depth)
        if status or not np.isfinite(result).all():
            raise RuntimeError(f'Bad probe range {first}:{last}, status {status}')
        return result.tobytes()

    def __enter__(self):
        return self

    def __exit__(self,*_):
        self.lib.release_stage(self.ptr)
        if self.directory:
            self.directory.close()


def test(filename):
    # A diffuse white plane below a lit emitter. At the lower probe the
    # incoming light must point up. Behind the emitter it must point down.
    mesh = []
    for h,emission in [(0,0), (2,2)]:
        for corners in [(-190,-190,190,-190,190,190), (-190,-190,-190,190,190,190)]:
            a,b,c,d,e,f = corners
            mesh.append([a,h,b,c,h,d,e,h,f,1.,1.,1.,emission])
    grid = Grid((-.5,0,-.5),1,(1,3,1))
    rays = directions(2048)
    with Engine(filename,mesh) as engine:
        t = engine.tile('light',grid,rays,0,3,0)
        energy = np.frombuffer(t,'f').reshape(3,-1)
        assert t == engine.tile('light',grid,rays,0,1,0)+engine.tile('light',grid,rays,1,3,0)
        assert np.max(abs(energy[:,2]-1)) < .015, energy
        # An upper hemisphere of unit integrated lamp energy has a first
        # y moment of .5, weighted by .57 in the combined lobe.
        assert np.all(abs(energy[:2,5]-.285)<.002) and -.07<energy[2,5]<-.03,energy
        bounce = np.frombuffer(engine.tile('light',grid,rays,0,3,2),'f').reshape(3,-1)
        assert (bounce[:2,2] > 1.75).all() and bounce[2,0]>.3,bounce
        ao = np.frombuffer(engine.tile('ao',grid,rays,0,3,2),'u1')
        assert ao[0]==ao[1] and ao[2]>ao[1]
        print('slab test',ao.tolist(), np.round(bounce[:,2],4).tolist(), 'tile boundary OK')


def make_grid(bounds,cell):
    size = np.ceil((np.array(bounds[3:])-bounds[:3])/cell-1.e-6).astype(int)
    if min(size)<1 or int(np.prod(size))>100_000_000:
        raise ValueError('Invalid probe bounds')
    return Grid(tuple(bounds[:3]),cell,tuple(map(int,size)))


def trace(args, engine, kind, identity):
    ao = kind=='ao'
    rays = directions(args.rays if ao else args.bounce)
    grid = make_grid(args.bounds,args.cell*(1 if ao else 2))
    points = int(np.prod(tuple(grid.size)))
    stride = 1 if ao else 28
    block = max(48,args.chunk//len(rays))
    folder = args.directory
    stem = folder / ('transfer-'+kind)
    meta = dict(**identity, samples=len(rays), origin=args.bounds[:3], cell=args.cell*(1 if ao else 2),
                size=list(grid.size), depth=0 if ao else args.depth, kind=kind)
    data = stem.with_suffix('.bin')
    info = stem.with_suffix('.json')
    if info.exists() and json.loads(info.read_text())!=meta:
        raise RuntimeError(f'Field configuration changed. Export to a fresh directory: {folder}')
    info.write_text(json.dumps(meta),encoding='utf8')
    start = data.stat().st_size//stride if data.exists() else 0
    if start>points or data.exists() and data.stat().st_size%stride:
        raise RuntimeError('Invalid partial tile')
    print(kind,meta['size'],'samples',len(rays),'workers',args.workers,'resume',start,'of',points,flush=True)
    if start==points:
        return
    begin = time.monotonic()
    update = begin+12
    # Bound the number of live buffers and commit in increasing z/y/x order.
    with ThreadPoolExecutor(max_workers=args.workers) as pool, data.open('ab') as dst:
        width = args.workers*block*3
        for k in range(start,points,width):
            last = min(k+width,points)
            chunks = [pool.submit(engine.tile,kind,grid,rays,i,min(i+block,last),args.depth)
                      for i in range(k,last,block)]
            for job in chunks:
                dst.write(job.result())
            dst.flush()
            now = time.monotonic()
            if now>=update or k==start or last==points:
                dt = max(.0001,now-begin)
                rate = (last-start)/dt
                print(f'{kind} {100*last/points:5.1f}% {rate*len(rays)/1e6:6.2f} M primary/s'
                      f' elapsed {dt:.1f}s eta {(points-last)/rate:.1f}s',flush=True)
                update=now+27


def encode(data,meta):
    raw = np.ascontiguousarray(data,dtype='u1')
    planar = np.ascontiguousarray(raw.transpose(3,1,0,2))
    buf = gzip.compress(planar.tobytes(),compresslevel=6,mtime=0)
    print(meta['kind'],raw.shape,'packed',len(buf),flush=True)
    return dict(cell=meta['cell'],origin=meta['origin'],size=meta['size'],
                layout='cyzx',channels=raw.shape[-1],raw=raw.size,source=base64.b64encode(buf).decode('ascii'))


def grid_data(directory,kind,n,dtype):
    stem = directory / ('transfer-'+kind)
    info = json.loads(stem.with_suffix('.json').read_text())
    w,h,d = info['size']
    data = np.memmap(stem.with_suffix('.bin'),mode='r',dtype=dtype,shape=(d,h,w,n))
    return info,data


def smooth(source):
    # A short separable kernel lowers the variance of small emitter samples.
    # Keep all calculations in linear light, before companding.
    out = np.array(source,dtype='f',copy=True)
    for axis in (0,1,2):
        v = np.swapaxes(out,0,axis)
        tmp = v[0].copy()
        for i in range(len(v)):
            old = v[i].copy()
            v[i] = .19*tmp+.62*old+.19*v[min(i+1,len(v)-1)]
            tmp = old
    return out


def bins(x,step):
    return np.clip(np.rint(x/step),0,255//step).astype('u1')*step


def pack_light(raw):
    v = smooth(raw)
    sky,sun,lamp,tint = [v[...,i] for i in range(4)]
    strength = sky+sun*.94+lamp*.57
    lobe = v[...,4:7]/(.038+strength[...,None])
    # Compand the directional ratio after filtering flux. The runtime
    # shader blends these coefficients back to the open sky at the boundary.
    moment = bins(128+123*np.clip(lobe,-1,1),8)
    base = np.stack([bins(209*np.sqrt(sky),4),
                     bins(128+57*tint/(strength+.072),8),
                     bins(171*np.sqrt(lamp),6),
                     bins(212*np.sqrt(sun),4)],axis=-1)
    return base,moment


def pack(args):
    ao_info,ao = grid_data(args.directory,'ao',1,'u1')
    light_info,raw = grid_data(args.directory,'light',7,'f')
    if any(ao_info[key]!=light_info[key] for key in ['mesh','origin','kernel','version']):
        raise ValueError('Fields are from different runs')
    base,moment = pack_light(raw)
    result = dict(version=3,
                   ao=encode(bins(ao,3),ao_info),
                   light=encode(base,light_info),
                   incoming=encode(moment,light_info))
    dst=args.output or (args.directory/'transfer.json')
    dst.write_text(json.dumps(result,separators=(',',':')),encoding='utf8')
    print('field',dst.name,dst.stat().st_size,hashlib.sha256(dst.read_bytes()).hexdigest(),flush=True)


def main():
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('directory',type=Path)
    p.add_argument('--library',type=Path,required=True)
    p.add_argument('--test',action='store_true')
    p.add_argument('--cell',type=float,default=.18)
    p.add_argument('--rays',type=int,default=216)
    p.add_argument('--bounce',type=int,default=448)
    p.add_argument('--depth',type=int,choices=range(4),default=2)
    p.add_argument('--workers',type=int,default=4)
    p.add_argument('--chunk',type=int,default=106000)
    p.add_argument('--bounds',nargs=6,type=float,default=[-46.4,-.8,-36,44.8,14.4,56])
    p.add_argument('--only',choices=['ao','light','pack','trace','all'],default='all')
    p.add_argument('--output',type=Path)
    args=p.parse_args()
    if args.test:
        test(args.library)
        return
    if min(args.rays,args.bounce,args.cell,args.workers)<1e-4:
        p.error('Provide positive rates and cell size')
    if args.only!='pack':
        data=np.fromfile(args.directory/'mesh.f32',dtype='<f4').reshape(-1,13)
        identity=dict(version=3,mesh=hashlib.sha256(data).hexdigest(),
                      kernel=hashlib.sha256(Path(__file__).with_suffix('.c').read_bytes()).hexdigest())
        with Engine(args.library,data) as engine:
            for kind in ('ao','light'):
                if args.only in ('all','trace',kind):
                    trace(args,engine,kind,identity)
    if args.only in ('all','pack'):
        pack(args)

if __name__=='__main__':
    main()
