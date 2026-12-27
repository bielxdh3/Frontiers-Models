from PIL import Image
import numpy as np

src = Image.open("public/textures/8k_sun.jpg").convert("RGB")
arr = np.asarray(src).astype(np.float32) / 255.0
lum = arr[..., 0] * 0.35 + arr[..., 1] * 0.50 + arr[..., 2] * 0.15
lum = np.clip((lum - 0.18) / 0.72, 0, 1)
out = np.stack([
    np.clip(0.78 + lum * 0.22, 0, 1),
    np.clip(0.70 + lum * 0.26, 0, 1),
    np.clip(0.48 + lum * 0.34, 0, 1),
], axis=-1)
Image.fromarray((out * 255).astype(np.uint8)).save("public/textures/sun_visible.jpg", quality=92)
print("wrote sun_visible.jpg", src.size)
