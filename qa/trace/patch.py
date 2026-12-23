"""Merge aligned subvolumes into an earlier, complete two-pass light bake.
Use only for local geometry changes. Margin around the changes must cover
the local AO radius, and any walls whose openings were changed.
"""
from pathlib import Path
import argparse
import gzip
import hashlib
import json
import base64
import shutil
from types import SimpleNamespace
from bake import np, pack

def single(path, kind):
    name=path/(kind+'_single')
    meta=json.loads(name.with_suffix('.json').read_text())
    sha=hashlib.sha256((path/'mesh.f32').read_bytes()).hexdigest()[:16]
    if sha!=meta['mesh']:
        raise ValueError('Bake input changed after render')
    w,h,d=meta['size']
    c=meta['channels']
    if meta['first'] or meta['last']!=w*h*d:
        raise ValueError('Need a single full volume')
    raw=np.fromfile(name.with_suffix('.bin'),dtype='uint8').reshape(d,h,w,c)
    return meta,raw

def main():
    ap=argparse.ArgumentParser()
    ap.add_argument('base',type=Path)
    ap.add_argument('patch',type=Path,nargs='+')
    ap.add_argument('--out',type=Path,required=True)
    a=ap.parse_args()
    if a.out.resolve() in [x.resolve() for x in [a.base,*a.patch]]:
        raise ValueError('Output folder must differ from input')
    a.out.mkdir(parents=True,exist_ok=True)
    for suffix in ('.f32','.json'):
        shutil.copyfile(a.patch[-1]/('mesh'+suffix),a.out/('mesh'+suffix))
    for kind in ['ao','light']:
        info,raw=single(a.base,kind)
        for volume in a.patch:
            part,new=single(volume,kind)
            if any(part[k]!=info[k] for k in ['cell','channels','n','version']):
                raise ValueError('Mismatched bake settings')
            v=(np.array(part['lower'])-info['lower'])/info['cell']
            start=np.rint(v).astype('i')
            if np.max(np.abs(v-start))>.0001 or np.min(start)<0:
                raise ValueError('Volumes must share the lattice')
            finish=start+np.array(part['size'])
            if np.any(finish>info['size']):raise ValueError('Subvolume out of bounds')
            x,y,z=start
            X,Y,Z=finish
            old=raw[z:Z,y:Y,x:X]
            delta=np.abs(new.astype('i2')-old)
            print(volume.name,kind,'offset',start,'size',part['size'],'rays per cell',part['n'],
                  'changed cells',int((delta.max(axis=3)>0).sum()),'max difference',delta.max())
            old[:]=new
            info['mesh']=part['mesh']
        raw.tofile(a.out/(kind+'_single.bin'))
        (a.out/(kind+'_single.json')).write_text(json.dumps(info))
    pack(SimpleNamespace(directory=a.out,output=a.out/'complete.json'),info['mesh'])
    data=json.loads((a.out/'complete.json').read_text())
    for kind,meta in data.items():
        src=gzip.decompress(base64.b64decode(meta['source']))
        assert len(src)==meta['raw']==np.prod(meta['size'])*meta['channels']
        print('Verified',kind,meta['size'],len(src),'bytes')

if __name__=='__main__':
    main()
