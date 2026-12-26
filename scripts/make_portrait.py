"""Prepares assets/portrait.jpeg for the site: a full-colour cutout, a small depth map, and the 3D pieces.
Run again after changing the photo (plain white background): python scripts/make_portrait.py
"""
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageOps

ROOT = Path(__file__).resolve().parent.parent
COUNT = 128 * 128
HEIGHT = 3.0  # world units, also in components/world/photo-material.ts
DEPTH_LOW, DEPTH_SPAN = -0.2, 0.8  # same

photo = Image.open(ROOT / "assets/portrait.jpeg").convert("RGB")
photo = photo.crop((4, 6, photo.width - 4, photo.height - 4))
w, h = photo.size
rgb = np.asarray(photo).astype(float)

# The white shirt is enclosed by the suit, so filling from the outer edges removes only the backdrop.
marked = photo.copy()
for seed in [(0, 0), (w // 2, 0), (w - 1, 0), (0, h // 3), (w - 1, h // 3), (0, h // 2), (w - 1, h // 2)]:
    ImageDraw.floodfill(marked, seed, (255, 0, 255), thresh=46)
m = np.asarray(marked).astype(int)
inside = Image.fromarray((~((m[..., 0] == 255) & (m[..., 1] == 0) & (m[..., 2] == 255)) * 255).astype("uint8"))
alpha = np.asarray(inside.filter(ImageFilter.MinFilter(5)).filter(ImageFilter.GaussianBlur(1.2))).astype(float) / 255

# Hair and suit are dark against white, so near the outline their darkness says how solid they are.
# This keeps fine curls and removes the pale halo that a hard cutout leaves.
gray = ImageOps.grayscale(photo)
near_edge = np.asarray(inside.filter(ImageFilter.MinFilter(25))) < 128
near_dark = np.asarray(gray.filter(ImageFilter.MinFilter(17))) < 70
solid = np.clip((238 - rgb.min(axis=2)) / 150, 0, 1)
row = np.arange(h)[:, None] / h
soft_edge = near_edge & near_dark & ((row < 0.38) | (row > 0.66))  # hair and suit, not ears or neck
alpha = np.where(soft_edge, np.minimum(solid, np.asarray(inside.filter(ImageFilter.GaussianBlur(1))) / 255), alpha)
# Leftover specks of backdrop caught between curls.
near_hair = np.asarray(gray.filter(ImageFilter.MinFilter(41))) < 70
skin = (rgb[..., 0] - rgb[..., 2]) > 28
alpha = np.where(near_edge & near_hair & ~skin & (row < 0.42) & (rgb.min(axis=2) > 120), 0, alpha)
clean = np.where(soft_edge[..., None], (rgb - 255 * (1 - alpha[..., None])) / np.maximum(alpha[..., None], 0.12), rgb)
cutout = Image.fromarray(np.dstack([np.clip(clean, 0, 255), alpha * 255]).astype("uint8"), "RGBA")
cutout.save(ROOT / "public/portrait.webp", quality=88)

# Gentle depth: a rounded head in front of a flatter chest, blurred so the face never stretches.
gx, gy = np.meshgrid((np.arange(w) / w - 0.5) * HEIGHT * w / h, (0.5 - np.arange(h) / h) * HEIGHT)
head = 1 - ((gx - 0.08) / 0.68) ** 2 - ((gy - 0.45) / 1.12) ** 2
chest = 1 - (gx / 1.9) ** 2
depth = np.maximum(0.42 * np.sqrt(np.clip(head, 0, 1)), 0.2 * np.sqrt(np.clip(chest, 0, 1)) - 0.1)
depth_image = Image.fromarray(((depth - DEPTH_LOW) / DEPTH_SPAN * 255).astype("uint8")).filter(ImageFilter.GaussianBlur(w / 28))
depth_image.resize((128, round(128 * h / w)), Image.Resampling.LANCZOS).save(ROOT / "public/portrait-depth.png", optimize=True)
depth = np.asarray(depth_image).astype(float) / 255 * DEPTH_SPAN + DEPTH_LOW

# Largest grid of pieces that still fits the budget.
mask = Image.fromarray((alpha * 255).astype("uint8"))
for rows in range(230, 60, -1):
    cols = round(rows * w / h)
    small = np.asarray(mask.resize((cols, rows), Image.Resampling.BOX)) > 140
    if small.sum() <= COUNT:
        break
step = HEIGHT / rows
tone = np.asarray(ImageOps.autocontrast(gray, cutoff=1).resize((cols, rows), Image.Resampling.LANCZOS)).astype(float) / 255
z = np.asarray(Image.fromarray(depth.astype("float32")).resize((cols, rows), Image.Resampling.BOX))
yy, xx = np.nonzero(small)
pieces = np.stack([(xx - cols / 2 + 0.5) * step, (rows / 2 - yy - 0.5) * step, z[yy, xx], 0.1 + 0.9 * tone[yy, xx] ** 0.85], axis=1)
rng = np.random.default_rng(7)
spare = pieces[rng.integers(0, len(pieces), COUNT - len(pieces))].copy()
spare[:, 2] -= 0.1
pieces = np.concatenate([pieces, spare])
(np.clip(pieces * 8192, -32768, 32767).astype("<i2")).tofile(ROOT / "public/portrait.bin")
print(f"photo {w}x{h}, {len(xx)} pieces from a {cols}x{rows} grid, step {step:.5f}")
