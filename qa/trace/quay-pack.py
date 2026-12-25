"""Encode the static waterfront light and skylight fields into two GPU lookup tables.

The geometry exporter, surface compiler and game use identical chart
coordinates. WebP is only a byte transport for these numerical arrays.
"""
import argparse
import base64
import ctypes as C
import hashlib
import json
import time
from concurrent.futures import ThreadPoolExecutor
from io import BytesIO
from pathlib import Path

import numpy as np
from PIL import Image
from transfer import Engine, P, I


class Table(C.Structure):
    _fields_ = [(k, I) for k in ('width', 'height', 'faces', 'panels', 'lights', 'direct', 'bounce')] + [
        (k, P) for k in ('panel', 'light', 'charts', 'directions', 'offsets')]


def packed(pixels, quality):
    stream = BytesIO()
    Image.fromarray(pixels).save(stream, 'WEBP', quality=quality, method=5)
    raw = stream.getvalue()
    with Image.open(BytesIO(raw)) as image:
        decoded = np.asarray(image.convert('L') if pixels.ndim == 2 else image)
    delta = np.abs(pixels.astype('i2') - decoded)
    print('bytes', len(raw), 'mean code error', round(float(delta.mean()), 4),
          'p99', float(np.quantile(delta, .99)), flush=True)
    return 'data:image/webp;base64,'+base64.b64encode(raw).decode()


def compute(path, opt):
    info = json.loads((path/'info.json').read_text(encoding='utf8'))
    def read(name, count, fields):
        values = np.fromfile(path/(name+'.f32'), dtype='<f4')
        if values.size != count*fields or not np.isfinite(values).all():
            raise ValueError(name)
        return values.reshape(count, fields)
    cells = read('panels', info['panels'], 19)
    faces = read('faces', info['faces'], 13)
    lights = read('lights', info['lights'], 16)
    coords = read('texels', info['faces'], 6)
    w, h = info['width'], info['height']
    t = np.arange(opt.rays) + .5
    r = np.sqrt(t/opt.rays)
    a = t*2.399963229728653
    dirs = np.stack((np.sin(a)*r, np.cos(a)*r, np.sqrt(1-r*r)), axis=1).astype('f')
    i = np.arange(opt.samples) + .5
    offsets = np.stack((i/opt.samples-.5, (i*.61803398875) % 1-.5), axis=1).astype('f')
    if opt.samples == 1:
        offsets[:] = 0
    table = Table(w, h, len(faces), len(cells), len(lights), opt.samples, opt.rays,
                  cells.ctypes.data, lights.ctypes.data, coords.ctypes.data,
                  dirs.ctypes.data, offsets.ctypes.data)
    t0 = time.perf_counter()
    # Large floor panels come first. Submit them separately for balance.
    tasks = []
    head = 0
    acc = 0
    for j, p in enumerate(cells):
        acc += int(p[-1]*p[-2])
        if acc >= 6127:
            tasks.append((head, j+1))
            head = j+1
            acc = 0
    if head < len(cells):
        tasks.append((head, len(cells)))
    print('tag', info['tag'], 'surface samples', info['area'], 'batches', len(tasks), flush=True)
    with Engine(opt.library, faces) as engine, ThreadPoolExecutor(opt.workers) as pool:
        fn = engine.lib.expose_panels
        fn.argtypes = [P, C.POINTER(Table), P, P, P, I, I]
        fn.restype = I
        def layer(direct, prev):
            dst = np.zeros((h, w, 4), 'f')
            def tile(pair):
                k = fn(engine.ptr, C.byref(table),
                       None if direct is None else direct.ctypes.data,
                       None if prev is None else prev.ctypes.data, dst.ctypes.data, *pair)
                if k:
                    raise RuntimeError('Panel lighting returned '+str(k))
            for _ in pool.map(tile, tasks):
                pass
            if not np.isfinite(dst).all() or np.any(dst < 0):
                raise ValueError('Invalid irradiance')
            print('pass', round(time.perf_counter()-t0, 2), 'mean', dst.mean((0,1)), 'max', dst.max((0,1)), flush=True)
            return dst
        direct = prev = layer(None, None)
        for k in range(opt.bounces):
            prev = layer(direct, prev)
    # Filter only inside each chart. Pad using the nearest valid sample.
    dilate = info['pad']
    for c in cells:
        x, y, nx, ny = (int(k) for k in c[-4:])
        q = prev[y:y+ny, x:x+nx]
        if nx > 3 and ny > 3:
            m = q[1:-1, 1:-1]
            m[:] = .636*m+.091*(q[1:-1, :-2]+q[1:-1, 2:]+q[2:, 1:-1]+q[:-2, 1:-1])
        for k in range(1, dilate+1):
            prev[y-k, x:x+nx] = q[0]
            prev[y+ny+k-1, x:x+nx] = q[-1]
        strip = prev[y-dilate:y+ny+dilate]
        strip[:, x-dilate:x] = strip[:, x:x+1]
        strip[:, x+nx:x+nx+dilate] = strip[:, x+nx-1:x+nx]
    col = np.clip(np.log2(1+8*prev[:,:,:3])*(255/5.67243)+.5, 0, 255).astype('u1')
    ambient = np.clip(prev[:,:,3]*255+.5, 0, 255).astype('u1')
    if col.max() < 64 or ambient.max() < 113:
        raise ValueError('Empty lookup')
    answer = dict(tag=info['tag'], width=w, height=h, rays=opt.rays, samples=opt.samples,
                  bounces=opt.bounces, diffuse=packed(col, 94), sky=packed(ambient, 92))
    payload = (json.dumps(answer,separators=(',',':'))+'\n').encode()
    (path/'quaylight.json').write_bytes(payload)
    print('atlas', len(payload), hashlib.sha256(payload).hexdigest(), flush=True)


if __name__ == '__main__':
    ap = argparse.ArgumentParser()
    ap.add_argument('directory', type=Path)
    ap.add_argument('--library', required=True)
    ap.add_argument('--workers', type=int, default=4)
    ap.add_argument('--rays', type=int, default=48)
    ap.add_argument('--samples', type=int, default=12)
    ap.add_argument('--bounces', type=int, default=1)
    arg = ap.parse_args()
    if min(arg.workers, arg.rays, arg.samples, arg.bounces) < 1:
        ap.error('Samples, workers and bounces must be positive')
    compute(arg.directory, arg)
