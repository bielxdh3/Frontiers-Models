"""Turns the raw public maps in .cache/raw into the textures shipped in public/tex.

All maps come out equirectangular with longitude 0 in the centre, east to the right, north up.
Places no spacecraft has photographed in light (most of Pluto's and Charon's south, Triton's north, small polar
gaps on Europa, Ganymede and Callisto) are filled: their broad tone is extrapolated from the neighbourhood and their
fine texture is borrowed from another part of the same body, rotated rigidly so that nothing is stretched.
Run: sh tools/fetch-maps.sh, then python tools/build-assets.py [name ...]
Needs numpy, scipy, Pillow and OpenEXR, on the normal path or in .cache/py (pip install --target .cache/py ...).
"""
import sys, os, json, gzip, io, math
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
RAW = os.path.join(ROOT, '.cache', 'raw'); OUT = os.path.join(ROOT, 'public', 'tex')
sys.path.insert(0, os.path.join(ROOT, '.cache', 'py'))
import numpy as np
from PIL import Image, ImageFile
from scipy import ndimage as ndi
Image.MAX_IMAGE_PIXELS = None; ImageFile.LOAD_TRUNCATED_IMAGES = True
os.makedirs(OUT, exist_ok=True)
MAN = os.path.join(OUT, 'manifest.json'); manifest = json.load(open(MAN)) if os.path.exists(MAN) else {}

def raw(p): return os.path.join(RAW, p)
def rgb(p, size=None):
    im = Image.open(raw(p)).convert('RGB')
    if size and im.size != size: im = im.resize(size, Image.LANCZOS if im.size[0] < 12000 else Image.BOX)
    return np.asarray(im, np.float32) / 255
def gray(p, size=None):
    im = Image.open(raw(p)).convert('L')
    if size and im.size != size: im = im.resize(size, Image.BOX)
    return np.asarray(im, np.float32) / 255
def plain_tiff(p, dtype):
    """Uncompressed single-band TIFF as a memory map."""
    im = Image.open(raw(p)); w, h = im.size; off = im.tag_v2[273]; off = off[0] if isinstance(off, tuple) else off
    size = os.path.getsize(raw(p)); rows = min(h, (size - off) // (w * np.dtype(dtype).itemsize))
    a = np.memmap(raw(p), dtype=dtype, mode='r', offset=off, shape=(rows, w)); return a, w, h
def boxdown(a, w, h):
    """Area average to w x h for exact or near-exact ratios."""
    H, W = a.shape; ys = (np.arange(h + 1) * H / h).astype(int); xs = (np.arange(w + 1) * W / w).astype(int); out = np.empty((h, w), np.float32)
    for j in range(h):
        s = np.asarray(a[ys[j]:max(ys[j] + 1, ys[j + 1])], np.float64); s[~np.isfinite(s)] = 0
        c = np.concatenate([[0], np.cumsum(s.mean(0))]); out[j] = (c[xs[1:]] - c[xs[:-1]]) / np.maximum(1, xs[1:] - xs[:-1])
    return out
def save(name, a, q=86):
    a = np.clip(a, 0, 1); a = a + (np.random.default_rng(1).random(a.shape[:2] + ((1,) if a.ndim == 3 else ())) - 0.5) / 255
    im = Image.fromarray(np.uint8(np.clip(a, 0, 1) * 255 + 0.5)); f = os.path.join(OUT, name + '.webp'); im.save(f, quality=q, method=5)
    manifest[name] = {'file': name + '.webp', 'w': im.size[0], 'h': im.size[1]}; print(name, im.size, round(os.path.getsize(f) / 1e6, 2), 'MB', flush=True)
def save_height(name, metres, step):
    lo = float(np.floor(metres.min())); v = np.uint16(np.clip(np.round((metres - lo) / step), 0, 65535)); f = os.path.join(OUT, name + '.png')
    Image.fromarray(v).save(f, optimize=True); manifest[name] = {'file': name + '.png', 'w': v.shape[1], 'h': v.shape[0], 'lo': lo, 'step': step}
    print(name, v.shape, 'range', lo, float(metres.max()), round(os.path.getsize(f) / 1e6, 2), 'MB', flush=True)

def dirs(h, w):
    lat = (0.5 - (np.arange(h, dtype=np.float32) + 0.5) / h) * np.pi; lon = ((np.arange(w, dtype=np.float32) + 0.5) / w - 0.5) * 2 * np.pi
    c = np.cos(lat)[:, None]; return np.stack([c * np.cos(lon)[None], c * np.sin(lon)[None], np.repeat(np.sin(lat)[:, None], w, 1)], -1)
def sample(img, d):
    h, w = img.shape[:2]; lon = np.arctan2(d[..., 1], d[..., 0]); lat = np.arcsin(np.clip(d[..., 2], -1, 1))
    x = (lon / (2 * np.pi) + 0.5) * w - 0.5; y = (0.5 - lat / np.pi) * h - 0.5; c = np.stack([y, x])
    if img.ndim == 2: return ndi.map_coordinates(img, c, order=1, mode='grid-wrap')
    return np.stack([ndi.map_coordinates(img[..., k], c, order=1, mode='grid-wrap') for k in range(img.shape[2])], -1)
def rot(ax, deg):
    a = math.radians(deg); c, s = math.cos(a), math.sin(a)
    return np.array({'x': [[1, 0, 0], [0, c, -s], [0, s, c]], 'y': [[c, 0, s], [0, 1, 0], [-s, 0, c]], 'z': [[c, -s, 0], [s, c, 0], [0, 0, 1]]}[ax], np.float32)
def blur(a, s): # wraps in longitude; widens towards the poles by shrinking the row first is overkill for broad tones
    return ndi.gaussian_filter(a, (s, s) + (0,) * (a.ndim - 2), mode=('nearest', 'wrap') + (('nearest',) if a.ndim == 3 else ()))
def small(a, f): return a[: a.shape[0] // f * f, : a.shape[1] // f * f].reshape(a.shape[0] // f, f, a.shape[1] // f, f, *a.shape[2:]).mean((1, 3))
def big(a, shape): return ndi.zoom(a, (shape[0] / a.shape[0], shape[1] / a.shape[1]) + (1,) * (a.ndim - 2), order=1, mode='grid-wrap', grid_mode=True)
def fill(img, valid, R, feather=60, sigma=26, detail=1.0):
    """See the module docstring. `valid` is a boolean mask, R takes a missing direction to one with real data."""
    h, w = img.shape[:2]; v = valid.astype(np.float32); f = 8; vs = small(v, f); ims = small(img * (v[..., None] if img.ndim == 3 else v), f)
    acc = None; wt = None
    for s, g in ((sigma, 1.0), (sigma * 4, 1e-3), (sigma * 14, 1e-6)):
        a = blur(ims, s) * g; b = blur(vs, s) * g; acc = a if acc is None else acc + a; wt = b if wt is None else wt + b
    low = acc / np.maximum(wt[..., None] if img.ndim == 3 else wt, 1e-12); low = big(low, (h, w))
    hi = np.where(v[..., None] > 0.5 if img.ndim == 3 else v > 0.5, img, low) - low
    # several rotations, each used where the previous ones found no real data, with soft joins
    soft = np.clip(ndi.distance_transform_edt(valid) / (feather * 1.5), 0, 1).astype(np.float32); soft = soft * soft * (3 - 2 * soft); D = dirs(h, w)
    hr = np.zeros_like(img); got = np.zeros((h, w), np.float32)
    for r in (R if isinstance(R, (list, tuple)) else [R]):
        d = D @ r.T; q = sample(soft, d) * (1 - got); hr += sample(hi, d) * (q[..., None] if img.ndim == 3 else q); got += q
    synth = low + hr * detail
    edge = np.clip(ndi.distance_transform_edt(valid) / feather, 0, 1); edge = edge * edge * (3 - 2 * edge)
    e = edge[..., None] if img.ndim == 3 else edge
    return synth * (1 - e) + img * e
def ramp(t, stops):
    xs = [s[0] for s in stops]; return np.stack([np.interp(t, xs, [s[1][k] for s in stops]).astype(np.float32) for k in range(3)], -1)
def lum(a): return a @ np.array([0.2126, 0.7152, 0.0722], np.float32)
def sstep(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
S8 = (8192, 4096); S4 = (4096, 2048)

def earth():
    d = rgb('8k_earth_daymap.jpg'); sea = gray('8k_earth_specular_map.tif')
    l = lum(d)[..., None]; land = l + (d - l) * 0.80; save('earth_day', land, 88); save('earth_sea', sea, 84); save('earth_clouds', gray('8k_earth_clouds.jpg'), 88)
    n = Image.open(raw('blackmarble_gray.jpg')).convert('L').resize((12288, 6144), Image.LANCZOS); a = np.asarray(n, np.float32) / 255
    save('earth_night', np.clip((a - 0.035) / 0.965, 0, 1), 90)
    e = np.asarray(Image.open(raw('etopo60.tif')), np.float32); e = boxdown(np.maximum(e, 0), *S4); save_height('earth_h', e, 6.0)
def moon():
    save('moon', rgb('lroc_color_poles_8k.tif'), 88)
    a = np.asarray(Image.open(raw('ldem_16_uint.tif')), np.float32); a = (a - 20000) * 0.5; save_height('moon_h', np.asarray(Image.fromarray(a).resize(S4, Image.LANCZOS)), 2.5)
def martian(m):
    """The Viking mosaic renders dark basalt blue. Natural colour: brightness from red and green, hue from a dust-to-basalt ramp, caps white."""
    t = 0.62 * m[..., 0] + 0.38 * m[..., 1]; cap = sstep(0.46, 0.74, m[..., 2]) * sstep(0.45, 0.7, m[..., 1]); cap = cap[..., None]
    c = ramp(t, [(0, (0.09, 0.06, 0.05)), (0.18, (0.205, 0.14, 0.112)), (0.36, (0.43, 0.262, 0.178)), (0.55, (0.70, 0.435, 0.272)), (0.75, (0.88, 0.625, 0.43)), (1, (0.98, 0.86, 0.74))])
    return c * (1 - cap) + np.array([0.97, 0.94, 0.90], np.float32) * cap * np.clip(t[..., None] * 1.15, 0, 1) + c * 0.0
def mars():
    a = np.fromfile(raw('mola16.img'), dtype='>i2').reshape(2880, 5760).astype(np.float32); a = np.roll(a, 2880, 1)
    save_height('mars_h', np.asarray(Image.fromarray(a).resize(S4, Image.LANCZOS)), 3.0)
    im = Image.open(raw('mars_viking.tif')); print('viking', im.size, im.mode, flush=True)
    full = im.convert('RGB'); m = np.asarray(full.resize(S8, Image.BOX), np.float32) / 255; save('mars', martian(m), 90)
    # Valles Marineris inset: lon 270..322 E, lat 0..-18
    W = full.size[0]; pd = W / 360; box = (int((270 - 180) * pd), int(90 * pd), int((322 - 180) * pd), int(108 * pd)) if True else None
    lon0 = -90.0 + 180; box = (int(lon0 * pd), int(90 * pd), int((lon0 + 52) * pd), int(108 * pd)); save('valles', martian(np.asarray(full.crop(box).resize((3328, 1152), Image.LANCZOS), np.float32) / 255), 92)
    b = np.fromfile(raw('mola128_valles.img'), dtype='>i2').reshape(-1, 11520).astype(np.float32)[: 18 * 128, : 52 * 128]
    save_height('valles_h', np.asarray(Image.fromarray(b).resize((4096, 1418), Image.LANCZOS)), 3.0)
def mercury():
    m = rgb('8k_mercury.jpg'); l = lum(m); save('mercury', ramp(l, [(0, (0, 0, 0)), (0.5, (0.50, 0.485, 0.465)), (1, (1.0, 0.985, 0.955))]), 88)
    a, w, h = plain_tiff('mercury_dem.tif', '<i2'); save_height('mercury_h', boxdown(a, *S4) * 1.0, 3.0)
def giants():
    save('jupiter', rgb('8k_jupiter.jpg'), 92); save('saturn', rgb('8k_saturn.jpg', S4), 94); save('venus', rgb('4k_venus_atmosphere.jpg'), 92); save('neptune', rgb('2k_neptune.jpg'), 94)
    r = np.asarray(Image.open(raw('8k_saturn_ring_alpha.png')).convert('RGBA'))[250:252]; Image.fromarray(r).save(os.path.join(OUT, 'saturn_ring.png')); manifest['saturn_ring'] = {'file': 'saturn_ring.png', 'w': 8192, 'h': 2}
def io():
    m = rgb('io.tif', S8); l = lum(m)[..., None]; save('io', l + (m - l) * 0.92, 90)
def flatten(g, valid, s=20, keep=0.45):
    """Evens out mosaic gain differences: removes part of the very broad tone."""
    v = valid.astype(np.float32); f = 8; a = blur(small(g * v, f), s) / np.maximum(blur(small(v, f), s), 1e-3); mean = g[valid].mean(); a = big(a, g.shape); return np.where(valid, mean + (g - a) + (a - mean) * keep, g)
def europa():
    g = gray('europa.tif', S8); v = ndi.binary_erosion(g > 0.02, iterations=6); g = flatten(g, v, 26, 0.5); g = fill(g, v, rot('x', 90))
    low = big(blur(small(g, 8), 5), g.shape); mean = low.mean(); gs = ndi.gaussian_filter(g, 1.6, mode=('nearest', 'wrap')); rough = np.sqrt(np.maximum(big(blur(small((g - low) ** 2, 8), 4), g.shape), 0))
    # dark lines count as cracks only where they stand out from the roughness of the neighbourhood (relief seen in low sun is not colour)
    line = sstep(0.55, 1.9, (low - gs) / (rough + 0.017)); mid = big(blur(small(g, 4), 2.2), g.shape); brown = sstep(0.0, 0.16, mean - mid) * 0.8 + 0.2 * sstep(0.0, 0.11, mean - low)
    t = np.clip(0.92 * line + 0.50 * brown, 0, 1)[..., None]; ice = ramp(np.clip(0.5 + (g - low) * 1.4 + (low - mean) * 0.8, 0, 1), [(0, (0.50, 0.46, 0.42)), (0.5, (0.80, 0.775, 0.73)), (1, (0.98, 0.97, 0.95))])
    rust = np.array([0.56, 0.335, 0.215], np.float32) * (0.72 + 0.6 * np.clip(g, 0, 1))[..., None]; save('europa', ice * (1 - t) + rust * t, 90)
def ganymede():
    m = rgb('ganymede.tif', S8); g = lum(m); v = ndi.binary_erosion(g > 0.03, iterations=8); g = flatten(g, v, 26, 0.55); g = fill(g, v, [rot('x', 90), rot('x', 180)])
    save('ganymede', ramp(np.clip((g - 0.08) * 1.12, 0, 1), [(0, (0.12, 0.10, 0.085)), (0.3, (0.36, 0.315, 0.265)), (0.6, (0.66, 0.62, 0.56)), (1, (0.98, 0.96, 0.93))]), 90)
def callisto():
    g = gray('callisto.tif', S8); v = ndi.binary_erosion(g > 0.02, iterations=8); g = flatten(g, v, 40, 0.5); g = fill(g, v, rot('x', 80))
    save('callisto', ramp(np.clip((g - 0.04) * 1.5, 0, 1), [(0, (0.10, 0.085, 0.07)), (0.25, (0.29, 0.25, 0.21)), (0.6, (0.60, 0.555, 0.50)), (1, (0.99, 0.97, 0.94))]), 90)
def enceladus():
    g = gray('enceladus.tif', S8); m = g.mean(); d = dirs(4096, 8192); lat = np.degrees(np.arcsin(d[..., 2]))
    # the four "tiger stripes": parallel fractures 130 km long, 35 km apart, at the south pole, bluish in colour images
    px, py = d[..., 0], d[..., 1]; a = math.radians(38); u = px * math.cos(a) + py * math.sin(a); w = -px * math.sin(a) + py * math.cos(a); wob = 0.012 * np.sin(u * 40) + 0.006 * np.sin(u * 95 + 1)
    s = np.zeros_like(u)
    for k, off in enumerate((-0.21, -0.07, 0.07, 0.21)): s = np.maximum(s, np.exp(-((w + wob - off) / 0.0065) ** 2) * sstep(0.33, 0.22, np.abs(u - 0.03 * (k - 1.5))))
    s *= (lat < -60)
    c = ramp(np.clip(0.76 + (g - m) * 0.62, 0, 1), [(0, (0.42, 0.46, 0.50)), (0.6, (0.80, 0.82, 0.835)), (1, (1.0, 1.0, 1.0))]); s = s[..., None]
    save('enceladus', c * (1 - 0.6 * s) + np.array([0.42, 0.60, 0.70], np.float32) * 0.6 * s, 90)
def triton():
    m = rgb('triton.tif', S8); g = lum(m); v = ndi.binary_erosion(g > 0.03, iterations=10); f = fill(m, v, [rot('y', 62) @ rot('x', 18), rot('x', 180), rot('z', 90) @ rot('x', 150), rot('z', 200) @ rot('x', 130), rot('z', 45) @ rot('y', 100)], 90, 30)
    l = lum(f)[..., None]; warm = big(blur(small(l[..., 0], 8), 30), l.shape[:2])[..., None]; k = sstep(0.42, 0.66, warm)
    c = (l + (f - l) * 0.10) * (np.array([1.02, 0.965, 0.925], np.float32) * (1 - k) + np.array([1.08, 0.975, 0.94], np.float32) * k); save('triton', np.clip(c, 0, 1), 90)
def pluto():
    g = gray('pluto.tif', S8); g = np.roll(g, 4096, 1); v = ndi.binary_erosion(g > 0.012, iterations=10); g = fill(g, v, rot('x', 180), 120, 30)
    save('pluto', ramp(np.clip(g * 1.05, 0, 1), [(0, (0.10, 0.052, 0.032)), (0.14, (0.235, 0.135, 0.085)), (0.42, (0.575, 0.445, 0.335)), (0.68, (0.835, 0.715, 0.585)), (1, (0.985, 0.915, 0.82))]), 90)
def charon():
    g = gray('charon.tif', S4); g = np.roll(g, 2048, 1); v = ndi.binary_erosion(g > 0.02, iterations=6); g = fill(g, v, [rot('x', 100), rot('x', 180), rot('z', 90) @ rot('x', 140), rot('y', 90)], 70, 20); d = dirs(2048, 4096); lat = np.degrees(np.arcsin(d[..., 2]))
    n = blur(np.random.default_rng(4).random((256, 512)).astype(np.float32), 5); n = big((n - n.mean()) / n.std(), g.shape); red = sstep(58, 80, lat + 5 * n)[..., None] * 0.85
    c = ramp(np.clip(0.12 + g * 0.95, 0, 1), [(0, (0.12, 0.115, 0.115)), (0.5, (0.50, 0.485, 0.475)), (1, (0.93, 0.92, 0.91))]); save('charon', c * (1 - red) + c * np.array([1.04, 0.70, 0.56], np.float32) * red, 90)
def small_bodies():
    a, w, h = plain_tiff('vesta_dem.tif', '<f4'); z = boxdown(np.where(np.abs(a) < 1e6, a, 0), 2048, 1024); save_height('vesta_h', z, 4.0)
    if os.path.exists(raw('vesta.tif')):
        g = gray('vesta.tif', S4); v = ndi.binary_erosion(g > 0.02, iterations=6); g = fill(g, v, rot('x', 120), 60, 20); save('vesta', ramp(np.clip(g * 1.1, 0, 1), [(0, (0.08, 0.078, 0.073)), (0.5, (0.52, 0.505, 0.48)), (1, (0.98, 0.965, 0.93))]), 88)
    a, w, h = plain_tiff('ceres_dem.tif', '<i2'); z = boxdown(a, 2048, 1024); z = z - z.mean(); save_height('ceres_h', z, 4.0)
def sky():
    import OpenEXR
    ch = OpenEXR.File(raw('milkyway_2020_4k.exr')).channels(); a = np.asarray(list(ch.values())[0].pixels, np.float32); a = np.nan_to_num(a); a = small(a, 2)
    # equatorial map with RA increasing to the left; stored square-rooted so eight bits are enough for faint tones
    save('milkyway', np.sqrt(np.clip(a / 0.6, 0, 1)), 92)
    out = []
    for r in gzip.open(raw('bsc5.dat.gz'), 'rt', encoding='latin1').read().splitlines():
        r = r.ljust(200)
        try:
            ra = (float(r[75:77]) + float(r[77:79]) / 60 + float(r[79:83]) / 3600) * 15; de = float(r[84:86]) + float(r[86:88]) / 60 + float(r[88:90]) / 3600; de = -de if r[83] == '-' else de; mag = float(r[102:107])
        except ValueError: continue
        bv = float(r[109:114]) if r[109:114].strip() else 0.6; out.append((ra, de, mag, bv))
    s = np.array(out, np.float32); s = s[np.argsort(s[:, 2])]; b = np.empty((len(s), 4), '<i2'); b[:, 0] = np.round((s[:, 0] - 180) / 180 * 32767); b[:, 1] = np.round(s[:, 1] / 90 * 32767); b[:, 2] = np.round(s[:, 2] * 1000); b[:, 3] = np.round(s[:, 3] * 1000)
    b.tofile(os.path.join(ROOT, 'public', 'data', 'stars.bin')); print('stars', len(s))

jobs = dict(earth=earth, moon=moon, mercury=mercury, giants=giants, io=io, europa=europa, ganymede=ganymede, callisto=callisto, enceladus=enceladus, triton=triton, pluto=pluto, charon=charon, small=small_bodies, sky=sky, mars=mars)
for k in (sys.argv[1:] or jobs):
    jobs[k](); json.dump(manifest, open(MAN, 'w'), indent=1)
