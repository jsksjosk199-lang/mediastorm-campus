"""Bake short-range garment, hair and facial occlusion on articulated geometry.
Run from the repository root after node qa/trace/cast.mjs bake/people.
All ray distances are metres. Bit-packed visibility is one nibble per vertex.
"""
import json, sys, os, time, base64, argparse
from pathlib import Path
os.environ["OPENBLAS_NUM_THREADS"] = "1"
os.environ["OMP_NUM_THREADS"] = "1"
import numpy as np
from embreex.rtcore_scene import EmbreeScene
from embreex.mesh_construction import TriangleMesh


def unit(d):
    return d / np.maximum(1.0e-12,np.linalg.norm(d,axis=-1,keepdims=True))


def calc(src, rays):
    with src.open('rb') as data:
        n, count = map(int, np.fromfile(data, '<u4', 2))
        p = np.fromfile(data,'<f4', n*3).reshape(n,3)
        normal = np.fromfile(data,'<f4', n*3).reshape(n,3)
        f = np.fromfile(data,'<u4', count*3).reshape(count,3)
        zone = np.fromfile(data,'u1', n)
    # The face gets a shorter integration radius and a slightly warmer light wrap.
    # Contact from the back of an arm must not travel across the upper torso.
    at_head = p[:,1]>1.465
    skin = (zone==1)|(zone==8)
    iris = zone==3
    cloth = zone==0
    alpha = zone==6
    radius = np.select([iris,alpha,skin&at_head,skin,at_head,cloth],
                       [.017,.026,.045,.024,.052,.084],default=.045).astype('f')
    epsilon = np.select([iris,skin,alpha,at_head],[.00021,.00038,.0004,.00067],.00108).astype('f')
    scene=EmbreeScene()
    occluders=f[~np.all(alpha[f],axis=1)]
    geo=TriangleMesh(scene, np.ascontiguousarray(p[occluders]))
    nrm = unit(normal)
    y=np.array([0.,1.,0.],dtype='f')
    x=np.array([1.,0.,0.],dtype='f')
    tangent = unit(np.cross(nrm, np.where((np.abs(nrm[:,1])>.86)[:,None], x,y)))
    bitangent = np.cross(nrm,tangent)
    origin=np.ascontiguousarray(p+nrm*epsilon[:,None])
    ao = np.zeros(n,dtype='f')
    light=np.zeros_like(ao)
    # Cosine-weighted Fibonacci hemisphere. Use one azimuth across the mesh
    # for smooth contact at low sample counts.
    for j in range(rays):
        r=np.sqrt((j+.5)/rays)
        phi=j*2.399963229728653
        d = nrm*np.float32(np.sqrt(1.-r*r)) + tangent*np.float32(r*np.cos(phi)) + bitangent*np.float32(r*np.sin(phi))
        dist=scene.run(origin,np.ascontiguousarray(d),query='DISTANCE')
        energy = np.maximum(.26,1.+.63*d[:,1]+.22*d[:,2]-.11*d[:,0])
        ao += np.maximum(0.,1.-np.clip(dist,0.,radius)/radius)**1.43 * energy
        light += energy
    ao /= light
    ao[~np.isfinite(ao)]=0.
    # Smooth within each continuous surface, not across stitched seams.
    a,b,c=f.T
    nbr=np.concatenate((a,b,c,b,c,a))
    partner=np.concatenate((b,c,a,a,b,c))
    den=np.maximum(1,np.bincount(nbr,minlength=n))
    for _ in range(2):
        g=np.bincount(nbr,weights=ao[partner],minlength=n)/den
        ao=.70*ao+.30*g
    strength = np.select([iris,skin,alpha,zone==2,zone==4,zone==5],
                         [1.,1.22,.63,.82,.79,.92],default=1.06)
    ao=np.clip(ao*strength,0,.82)
    # Higher precision in the lighter part of the range.
    q=np.rint(np.sqrt(ao/.82)*15.).astype('u1')
    packed=q[::2].copy()
    packed[:len(q)//2] |= q[1::2]<<4
    print(src.stem, n, rays, 'contact 25/50/90%', np.round(np.percentile(ao,[25,50,90]),3),flush=True)
    return [n,base64.b64encode(packed.tobytes()).decode('ascii')]


if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('folder',type=Path)
    parser.add_argument('ids',nargs='*')
    parser.add_argument('--rays',type=int,default=112)
    args=parser.parse_args()
    assert 4<=args.rays<=2048
    path=Path('game/art/contacts.json')
    dest=json.loads(path.read_text()) if path.is_file() and args.ids else {}
    start=time.time()
    for src in sorted(args.folder.glob('*.rig')):
        if not args.ids or src.stem in args.ids:
            dest[src.stem]=calc(src,args.rays)
    assert dest
    path.write_text(json.dumps(dest,separators=(',',':'),sort_keys=True),'utf-8')
    print('seconds',round(time.time()-start,1),'bytes',path.stat().st_size)
