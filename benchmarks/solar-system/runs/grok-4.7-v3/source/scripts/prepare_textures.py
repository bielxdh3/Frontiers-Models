"""Crop, colour and derive planet maps used by the app."""
from __future__ import annotations

import math
import os
from pathlib import Path

import numpy as np
from PIL import Image, ImageFilter, ImageEnhance

ROOT = Path(__file__).resolve().parents[1]
SRC = ROOT / "public" / "textures"
OUT = SRC
Image.MAX_IMAGE_PIXELS = None


def save_jpg(im: Image.Image, name: str, quality: int = 90) -> None:
    im.convert("RGB").save(OUT / name, quality=quality, optimize=True)
    print("wrote", name, im.size)


def save_png(im: Image.Image, name: str) -> None:
    im.save(OUT / name, optimize=True)
    print("wrote", name, im.size)


def resize_eq(im: Image.Image, w: int = 2048) -> Image.Image:
    return im.resize((w, w // 2), Image.Resampling.LANCZOS)


def crop_frac(im: Image.Image, l: float, t: float, r: float, b: float) -> Image.Image:
    w, h = im.size
    return im.crop((int(l * w), int(t * h), int(r * w), int(b * h)))


def colorize_pluto(gray: Image.Image) -> Image.Image:
    g = np.asarray(gray.convert("L"), dtype=np.float32) / 255.0
    h, w = g.shape
    yy, xx = np.mgrid[0:h, 0:w]
    lat = 0.5 - yy / max(h - 1, 1)
    lon = xx / max(w - 1, 1)
    # Heart-like bright plain sits near the middle of PIA19858.
    heart = np.exp(-((lon - 0.52) ** 2) / 0.018 - ((lat + 0.02) ** 2) / 0.03)
    equator = np.exp(-(lat ** 2) / 0.035)
    r = 0.42 + 0.50 * g + 0.18 * heart - 0.10 * equator
    gg = 0.28 + 0.42 * g + 0.16 * heart - 0.12 * equator
    b = 0.20 + 0.30 * g + 0.10 * heart - 0.08 * equator
    rgb = np.clip(np.stack([r, gg, b], axis=-1), 0, 1)
    return Image.fromarray((rgb * 255).astype(np.uint8), "RGB")


def colorize_charon(gray: Image.Image) -> Image.Image:
    g = np.asarray(gray.convert("L"), dtype=np.float32) / 255.0
    h, w = g.shape
    yy = np.linspace(1, 0, h)[:, None]
    pole = np.clip((yy - 0.78) / 0.22, 0, 1)
    r = 0.38 + 0.50 * g + 0.22 * pole
    gg = 0.38 + 0.48 * g + 0.04 * pole
    b = 0.40 + 0.46 * g - 0.06 * pole
    rgb = np.clip(np.stack([r, gg, b], axis=-1), 0, 1)
    return Image.fromarray((rgb * 255).astype(np.uint8), "RGB")


def tint_enceladus(im: Image.Image) -> Image.Image:
    g = np.asarray(im.convert("L"), dtype=np.float32) / 255.0
    r = 0.78 + 0.22 * g
    gg = 0.82 + 0.18 * g
    b = 0.86 + 0.14 * g
    rgb = np.clip(np.stack([r, gg, b], axis=-1), 0, 1)
    return Image.fromarray((rgb * 255).astype(np.uint8), "RGB")


def tint_titan(im: Image.Image) -> Image.Image:
    g = np.asarray(im.convert("L"), dtype=np.float32) / 255.0
    # Soft haze: mute contrast, warm orange.
    g = 0.45 + 0.35 * g
    r = 0.72 + 0.22 * g
    gg = 0.48 + 0.22 * g
    b = 0.18 + 0.10 * g
    rgb = np.clip(np.stack([r, gg, b], axis=-1), 0, 1)
    out = Image.fromarray((rgb * 255).astype(np.uint8), "RGB")
    return out.filter(ImageFilter.GaussianBlur(radius=1.2))


def noise(h: int, w: int, scale: float, seed: int) -> np.ndarray:
    rng = np.random.default_rng(seed)
    gh, gw = max(2, int(h / scale)), max(2, int(w / scale))
    grid = rng.random((gh + 1, gw + 1))
    ys = np.linspace(0, gh, h, endpoint=False)
    xs = np.linspace(0, gw, w, endpoint=False)
    y0 = np.floor(ys).astype(int)
    x0 = np.floor(xs).astype(int)
    fy = (ys - y0)[:, None]
    fx = (xs - x0)[None, :]
    n00 = grid[y0][:, x0]
    n10 = grid[y0][:, x0 + 1]
    n01 = grid[y0 + 1][:, x0]
    n11 = grid[y0 + 1][:, x0 + 1]
    return (n00 * (1 - fx) + n10 * fx) * (1 - fy) + (n01 * (1 - fx) + n11 * fx) * fy


def fbm(h: int, w: int, seed: int, octaves: int = 6) -> np.ndarray:
    acc = np.zeros((h, w), dtype=np.float32)
    amp = 1.0
    total = 0.0
    scale = 48.0
    for i in range(octaves):
        acc += amp * noise(h, w, scale, seed + i * 17)
        total += amp
        amp *= 0.5
        scale *= 0.5
    return acc / total


def europa_map(w: int = 2048) -> Image.Image:
    h = w // 2
    base = fbm(h, w, 11)
    cracks = np.abs(fbm(h, w, 29, 5) - 0.5)
    ridge = np.clip(1.0 - cracks * 7.5, 0, 1)
    ice = 0.78 + 0.18 * base
    r = ice * 0.92 + ridge * 0.28
    g = ice * 0.88 + ridge * 0.10
    b = ice * 0.82 - ridge * 0.04
    rgb = np.clip(np.stack([r, g, b], axis=-1), 0, 1)
    return Image.fromarray((rgb * 255).astype(np.uint8), "RGB")


def ganymede_map(w: int = 2048) -> Image.Image:
    h = w // 2
    n = fbm(h, w, 41)
    gro = np.abs(np.sin(fbm(h, w, 7) * 28.0 + fbm(h, w, 9) * 6.0))
    dark = n < 0.48
    r = np.where(dark, 0.28 + 0.18 * n, 0.55 + 0.25 * gro)
    g = np.where(dark, 0.24 + 0.16 * n, 0.50 + 0.22 * gro)
    b = np.where(dark, 0.20 + 0.12 * n, 0.42 + 0.18 * gro)
    rgb = np.clip(np.stack([r, g, b], axis=-1), 0, 1)
    return Image.fromarray((rgb * 255).astype(np.uint8), "RGB")


def callisto_map(w: int = 2048) -> Image.Image:
    h = w // 2
    n = fbm(h, w, 73)
    rng = np.random.default_rng(5)
    img = 0.18 + 0.16 * n
    yy, xx = np.mgrid[0:h, 0:w]
    for _ in range(900):
        cx, cy = rng.integers(0, w), rng.integers(0, h)
        rad = rng.uniform(2.5, 18.0)
        d = np.sqrt((xx - cx) ** 2 + ((yy - cy) * 1.0) ** 2)
        ring = np.exp(-((d - rad) ** 2) / (rad * 0.55))
        bowl = np.clip(1.0 - d / rad, 0, 1)
        img += 0.22 * ring - 0.08 * bowl
    img = np.clip(img, 0, 1)
    r = img * 0.95
    g = img * 0.88
    b = img * 0.78
    rgb = np.clip(np.stack([r, g, b], axis=-1), 0, 1)
    return Image.fromarray((rgb * 255).astype(np.uint8), "RGB")


def earth_maps() -> None:
    day = Image.open(SRC / "8k_earth_daymap.jpg").convert("RGB")
    day = day.resize((4096, 2048), Image.Resampling.LANCZOS)
    save_jpg(day, "earth_day.jpg", 90)
    night = Image.open(SRC / "8k_earth_nightmap.jpg").convert("RGB")
    night = night.resize((4096, 2048), Image.Resampling.LANCZOS)
    save_jpg(night, "earth_night.jpg", 90)
    clouds = Image.open(SRC / "2k_earth_clouds.jpg").convert("L")
    clouds = clouds.resize((2048, 1024), Image.Resampling.LANCZOS)
    save_jpg(Image.merge("RGB", (clouds, clouds, clouds)), "earth_clouds.jpg", 88)

    arr = np.asarray(day, dtype=np.float32) / 255.0
    # Oceans are blue-dominant; land is not.
    ocean = (arr[:, :, 2] > arr[:, :, 0] + 0.04) & (arr[:, :, 2] > arr[:, :, 1] - 0.02)
    spec = np.where(ocean, 0.85, 0.08).astype(np.float32)
    spec_im = Image.fromarray((spec * 255).astype(np.uint8), "L")
    save_jpg(Image.merge("RGB", (spec_im, spec_im, spec_im)), "earth_spec.jpg", 85)

    gray = day.convert("L")
    save_jpg(make_normal(gray, strength=2.4), "earth_normal.jpg", 90)


def make_normal(gray: Image.Image, strength: float = 3.0) -> Image.Image:
    g = np.asarray(gray.convert("L"), dtype=np.float32) / 255.0
    dx = np.zeros_like(g)
    dy = np.zeros_like(g)
    dx[:, 1:-1] = (g[:, 2:] - g[:, :-2]) * 0.5
    dy[1:-1, :] = (g[2:, :] - g[:-2, :]) * 0.5
    dx[:, 0] = g[:, 1] - g[:, -1]
    dx[:, -1] = g[:, 0] - g[:, -2]
    nx = -dx * strength
    ny = -dy * strength
    nz = np.ones_like(g)
    inv = 1.0 / np.sqrt(nx * nx + ny * ny + nz * nz)
    rgb = np.stack([nx * inv, ny * inv, nz * inv], axis=-1)
    rgb = rgb * 0.5 + 0.5
    return Image.fromarray((np.clip(rgb, 0, 1) * 255).astype(np.uint8), "RGB")


def ring_maps() -> None:
    src = Image.open(SRC / "8k_saturn_ring_alpha.png").convert("RGBA")
    arr = np.asarray(src, dtype=np.float32) / 255.0
    # The SSS strip is radial; keep alpha and paint ice colour.
    rgb = arr[:, :, :3]
    alpha = arr[:, :, 3] if arr.shape[2] == 4 else arr[:, :, 0]
    if alpha.max() < 0.05:
        alpha = rgb.mean(axis=2)
    ice = np.stack(
        [
            0.78 + 0.18 * rgb[:, :, 0],
            0.74 + 0.18 * rgb[:, :, 1],
            0.64 + 0.16 * rgb[:, :, 2],
            np.clip(alpha * 1.15, 0, 1),
        ],
        axis=-1,
    )
    save_png(Image.fromarray((np.clip(ice, 0, 1) * 255).astype(np.uint8), "RGBA"), "saturn_ring.png")


def main() -> None:
    earth_maps()
    ring_maps()

    moon = Image.open(SRC / "8k_moon.jpg").convert("RGB").resize((4096, 2048), Image.Resampling.LANCZOS)
    save_jpg(moon, "moon.jpg", 90)
    save_jpg(make_normal(moon.convert("L"), 3.6), "moon_normal.jpg", 90)

    mars = Image.open(SRC / "8k_mars.jpg").convert("RGB").resize((4096, 2048), Image.Resampling.LANCZOS)
    save_jpg(mars, "mars.jpg", 90)
    save_jpg(make_normal(mars.convert("L"), 3.2), "mars_normal.jpg", 90)

    mercury = Image.open(SRC / "8k_mercury.jpg").convert("RGB").resize((4096, 2048), Image.Resampling.LANCZOS)
    save_jpg(mercury, "mercury.jpg", 90)
    save_jpg(make_normal(mercury.convert("L"), 3.4), "mercury_normal.jpg", 90)

    save_jpg(Image.open(SRC / "8k_jupiter.jpg").convert("RGB").resize((4096, 2048), Image.Resampling.LANCZOS), "jupiter.jpg", 90)
    save_jpg(Image.open(SRC / "8k_saturn.jpg").convert("RGB").resize((2048, 1024), Image.Resampling.LANCZOS), "saturn.jpg", 90)
    save_jpg(Image.open(SRC / "2k_uranus.jpg").convert("RGB").resize((2048, 1024), Image.Resampling.LANCZOS), "uranus.jpg", 90)
    save_jpg(Image.open(SRC / "2k_neptune.jpg").convert("RGB").resize((2048, 1024), Image.Resampling.LANCZOS), "neptune.jpg", 90)
    save_jpg(Image.open(SRC / "2k_venus_atmosphere.jpg").convert("RGB").resize((2048, 1024), Image.Resampling.LANCZOS), "venus.jpg", 90)
    save_jpg(Image.open(SRC / "8k_sun.jpg").convert("RGB").resize((4096, 2048), Image.Resampling.LANCZOS), "sun.jpg", 90)
    save_jpg(Image.open(SRC / "8k_stars_milky_way.jpg").convert("RGB").resize((4096, 2048), Image.Resampling.LANCZOS), "milkyway.jpg", 86)
    save_jpg(Image.open(SRC / "2k_stars.jpg").convert("RGB").resize((2048, 1024), Image.Resampling.LANCZOS), "stars.jpg", 86)

    io = crop_frac(Image.open(SRC / "pia_io.jpg").convert("RGB"), 0.0, 0.08, 1.0, 0.92)
    save_jpg(resize_eq(io, 4096), "io.jpg", 90)

    pluto = crop_frac(Image.open(SRC / "pia_pluto.jpg"), 0.0, 0.0, 1.0, 0.62)
    save_jpg(resize_eq(colorize_pluto(pluto), 2048), "pluto.jpg", 90)

    charon = crop_frac(Image.open(SRC / "pia_charon.jpg"), 0.0, 0.0, 1.0, 0.62)
    save_jpg(resize_eq(colorize_charon(charon), 2048), "charon.jpg", 90)

    enc = crop_frac(Image.open(SRC / "pia_enceladus.jpg").convert("RGB"), 0.045, 0.08, 0.955, 0.90)
    save_jpg(resize_eq(tint_enceladus(enc), 2048), "enceladus.jpg", 90)

    titan = crop_frac(Image.open(SRC / "pia_titan_map.jpg").convert("RGB"), 0.07, 0.12, 0.96, 0.86)
    save_jpg(resize_eq(tint_titan(titan), 2048), "titan.jpg", 90)

    triton = crop_frac(Image.open(SRC / "pia_triton_map.jpg").convert("RGB"), 0.0, 0.18, 1.0, 0.92)
    save_jpg(resize_eq(triton, 2048), "triton.jpg", 90)

    vesta = crop_frac(Image.open(SRC / "pia_vesta_map.jpg").convert("RGB"), 0.0, 0.0, 1.0, 0.92)
    save_jpg(resize_eq(vesta, 2048), "vesta.jpg", 90)

    save_jpg(europa_map(2048), "europa.jpg", 90)
    save_jpg(ganymede_map(2048), "ganymede.jpg", 90)
    save_jpg(callisto_map(2048), "callisto.jpg", 90)
    save_jpg(make_normal(Image.open(OUT / "europa.jpg").convert("L"), 2.8), "europa_normal.jpg", 88)
    save_jpg(make_normal(Image.open(OUT / "io.jpg").convert("L"), 2.6), "io_normal.jpg", 88)
    save_jpg(make_normal(Image.open(OUT / "vesta.jpg").convert("L"), 3.0), "vesta_normal.jpg", 88)

    print("done")


if __name__ == "__main__":
    main()
