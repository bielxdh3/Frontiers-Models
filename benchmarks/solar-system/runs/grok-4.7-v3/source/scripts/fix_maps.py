from pathlib import Path
import numpy as np
from PIL import Image, ImageFilter

OUT = Path(__file__).resolve().parents[1] / "public" / "textures"
Image.MAX_IMAGE_PIXELS = None


def save(im, name):
    im.convert("RGB").save(OUT / name, quality=90, optimize=True)
    print("wrote", name, im.size)


def remove_grid(im: Image.Image) -> Image.Image:
    arr = np.asarray(im.convert("RGB"), dtype=np.float32)
    h, w, _ = arr.shape
    gray = arr.mean(axis=2)
    # Thin bright grid lines: high local contrast along rows/cols.
    row = gray.mean(axis=1)
    col = gray.mean(axis=0)
    row_hit = np.abs(row - np.median(row)) > 8
    col_hit = np.abs(col - np.median(col)) > 8
    # Also catch pale grid pixels.
    pale = (arr[:, :, 0] > 200) & (arr[:, :, 1] > 200) & (arr[:, :, 2] > 190)
    mask = pale.copy()
    mask[row_hit, :] = True
    mask[:, col_hit] = True
    # Dilate slightly
    m = mask.copy()
    m[1:] |= mask[:-1]
    m[:-1] |= mask[1:]
    m[:, 1:] |= mask[:, :-1]
    m[:, :-1] |= mask[:, 1:]
    out = arr.copy()
    ys, xs = np.where(m)
    for y, x in zip(ys, xs):
        y0, y1 = max(0, y - 3), min(h, y + 4)
        x0, x1 = max(0, x - 3), min(w, x + 4)
        patch = arr[y0:y1, x0:x1]
        pmask = ~m[y0:y1, x0:x1]
        if pmask.any():
            out[y, x] = patch[pmask].mean(axis=0)
    return Image.fromarray(np.clip(out, 0, 255).astype(np.uint8), "RGB")


def fbm(h, w, seed, octaves=6):
    rng = np.random.default_rng(seed)
    acc = np.zeros((h, w), np.float32)
    amp, tot, scale = 1.0, 0.0, 64.0
    for i in range(octaves):
        gh, gw = max(2, int(h / scale)), max(2, int(w / scale))
        grid = rng.random((gh + 1, gw + 1)).astype(np.float32)
        ys = np.linspace(0, gh, h, endpoint=False)
        xs = np.linspace(0, gw, w, endpoint=False)
        y0 = np.floor(ys).astype(int)
        x0 = np.floor(xs).astype(int)
        fy = (ys - y0)[:, None]
        fx = (xs - x0)[None, :]
        n00 = grid[y0][:, x0]
        n10 = grid[y0][:, np.minimum(x0 + 1, gw)]
        n01 = grid[np.minimum(y0 + 1, gh)][:, x0]
        n11 = grid[np.minimum(y0 + 1, gh)][:, np.minimum(x0 + 1, gw)]
        n = (n00 * (1 - fx) + n10 * fx) * (1 - fy) + (n01 * (1 - fx) + n11 * fx) * fy
        acc += amp * n
        tot += amp
        amp *= 0.5
        scale *= 0.5
    return acc / tot


def europa(w=2048):
    h = w // 2
    base = fbm(h, w, 11)
    n1 = fbm(h, w, 21, 5)
    n2 = fbm(h, w, 37, 5)
    cracks = np.minimum(np.abs(n1 - 0.5), np.abs(n2 - 0.48))
    ridge = np.clip(1.0 - cracks * 18.0, 0, 1) ** 1.4
    ice = 0.82 + 0.12 * base
    r = ice * 0.90 + ridge * 0.22
    g = ice * 0.90 + ridge * 0.06
    b = ice * 0.88 - ridge * 0.02
    rgb = np.clip(np.stack([r, g, b], -1), 0, 1)
    return Image.fromarray((rgb * 255).astype(np.uint8), "RGB")


def triton(w=2048):
    h = w // 2
    n = fbm(h, w, 55)
    wr = fbm(h, w, 61, 4)
    yy = np.linspace(1, 0, h)[:, None]
    south = np.clip((-yy + 0.15) / 0.7, 0, 1)  # wait lat: y=0 north
    lat = np.linspace(1, -1, h)[:, None]
    cap = np.clip((-lat - 0.15) / 0.7, 0, 1)
    r = 0.55 + 0.25 * n + 0.18 * cap
    g = 0.52 + 0.22 * n + 0.10 * cap
    b = 0.48 + 0.20 * n + 0.04 * cap
    r += 0.06 * wr
    rgb = np.clip(np.stack([r, g, b], -1), 0, 1)
    return Image.fromarray((rgb * 255).astype(np.uint8), "RGB")


def ganymede(w=2048):
    h = w // 2
    n = fbm(h, w, 41)
    gro = 0.5 + 0.5 * np.sin(fbm(h, w, 7) * 36.0 + fbm(h, w, 9) * 8.0)
    dark = n < 0.47
    r = np.where(dark, 0.30 + 0.16 * n, 0.58 + 0.22 * gro)
    g = np.where(dark, 0.26 + 0.14 * n, 0.52 + 0.20 * gro)
    b = np.where(dark, 0.22 + 0.10 * n, 0.44 + 0.16 * gro)
    rgb = np.clip(np.stack([r, g, b], -1), 0, 1)
    return Image.fromarray((rgb * 255).astype(np.uint8), "RGB")


def callisto(w=2048):
    h = w // 2
    n = fbm(h, w, 73)
    rng = np.random.default_rng(5)
    img = 0.16 + 0.14 * n
    yy, xx = np.mgrid[0:h, 0:w]
    for _ in range(1400):
        cx, cy = int(rng.integers(0, w)), int(rng.integers(0, h))
        rad = float(rng.uniform(2.0, 16.0))
        y0, y1 = max(0, int(cy - rad * 2)), min(h, int(cy + rad * 2) + 1)
        x0, x1 = max(0, int(cx - rad * 2)), min(w, int(cx + rad * 2) + 1)
        patch_y = yy[y0:y1, x0:x1]
        patch_x = xx[y0:y1, x0:x1]
        d = np.sqrt((patch_x - cx) ** 2 + (patch_y - cy) ** 2)
        ring = np.exp(-((d - rad) ** 2) / (rad * 0.5 + 0.4))
        bowl = np.clip(1.0 - d / rad, 0, 1)
        img[y0:y1, x0:x1] += 0.28 * ring - 0.07 * bowl
    img = np.clip(img, 0, 1)
    rgb = np.stack([img * 0.92, img * 0.84, img * 0.74], -1)
    return Image.fromarray((np.clip(rgb, 0, 1) * 255).astype(np.uint8), "RGB")


io = Image.open(OUT / "io.jpg")
save(remove_grid(io).filter(ImageFilter.MedianFilter(size=3)), "io.jpg")
save(europa(), "europa.jpg")
save(triton(), "triton.jpg")
save(ganymede(), "ganymede.jpg")
save(callisto(), "callisto.jpg")
print("fixed")
