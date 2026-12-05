"""World-detail metrics (what light_stats does not see): flat CG fills, ink density, painted texture, depth softness, clutter.
Frames are centre-cropped to 9:16, resized to 540x960, caption band (64-78 % height) masked.
usage: python world_stats.py <label> <image-or-video> [<image-or-video> ...]   (videos: one frame every 2 s)
       python world_stats.py --compare ref.json ours.json
Columns
  flat      % of pixels in perfectly flat regions (7x7 luma std < 0.006): big CG fills with no paint or texture
  tex       mid-frequency texture energy (band 1.5-4 px) in non-edge pixels x1000: wood grain, brick lines, brush noise
  ink       % of pixels that are dark ink lines (thin, much darker than a 9 px neighbourhood)
  inkW      % of ink pixels that sit in the outer band (outside the centre 45 % ellipse): ink on the world, not only on the hero
  depth     sharpness of the centre ellipse / sharpness of the outer band (>1 = soft background, subject crisp)
  clutter   distinct shape count per megapixel (segments 40..4000 px after a 6-level posterise): set dressing density
  lvar      large-scale light variation: std of a 60 px blurred luma (light pools vs even fill)
  hue       number of hue families holding >4 % of the saturated pixels
"""
import sys, os, json, glob, subprocess
import numpy as np
from PIL import Image
from scipy import ndimage as nd

W, H = 540, 960
mask = np.ones((H, W), bool); mask[int(H * .64):int(H * .78)] = False
cy, cx = np.mgrid[0:H, 0:W]; rr = np.hypot((cx - W / 2) / (W / 2), (cy - H / 2) / (H / 2))
centre, outer = (rr < 0.45) & mask, (rr > 0.8) & mask
_ff = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', 'tools', 'ffmpeg', 'ffmpeg.exe'))
FF = _ff if os.path.isfile(_ff) else 'ffmpeg'


def load(path):
    if path.lower().endswith(('.mp4', '.mov', '.webm', '.mkv')):
        raw = subprocess.run([FF, '-v', 'error', '-i', path, '-vf', f'fps=1/2,scale={W}:{H}', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], capture_output=True).stdout
        return list(np.frombuffer(raw, np.uint8).reshape(-1, H, W, 3).astype(np.float32) / 255)
    im = Image.open(path).convert('RGB'); w, h = im.size
    if w / h > 9 / 16 + 0.01: cw = int(h * 9 / 16); im = im.crop(((w - cw) // 2, 0, (w + cw) // 2, h))
    return [np.asarray(im.resize((W, H), Image.BICUBIC), np.float32) / 255]


def metrics(im):
    L = 0.2126 * im[..., 0] + 0.7152 * im[..., 1] + 0.0722 * im[..., 2]
    m1 = nd.uniform_filter(L, 7); sd = np.sqrt(np.maximum(nd.uniform_filter(L * L, 7) - m1 * m1, 0))
    flat = ((sd < 0.006) & mask).mean() / mask.mean() * 100
    grad = np.hypot(nd.sobel(L, 0), nd.sobel(L, 1)); edge = grad > 0.35
    band = nd.gaussian_filter(L, 1.5) - nd.gaussian_filter(L, 4)
    tex = np.abs(band)[mask & ~nd.binary_dilation(edge, iterations=2)].mean() * 1000
    nb = nd.uniform_filter(L, 9); ink = (L < 0.22) & (L < nb - 0.12)
    ink = ink & ~nd.binary_opening(ink, iterations=3)   # thin lines only, not dark areas
    inkp = (ink & mask).mean() / mask.mean() * 100
    inkW = (ink & outer).sum() / max((ink & mask).sum(), 1) * 100
    lap = np.abs(nd.laplace(nd.gaussian_filter(L, 0.7)))
    depth = lap[centre].mean() / max(lap[outer].mean(), 1e-6)
    q = np.floor(np.clip(im, 0, 0.999) * 6).astype(np.int32); key = q[..., 0] * 36 + q[..., 1] * 6 + q[..., 2]
    n = 0
    for v in np.unique(key[mask]):
        lab, k = nd.label((key == v) & mask)
        if k:
            s = np.bincount(lab.ravel())[1:]; n += int(((s >= 40) & (s <= 4000)).sum())
    clutter = n / (W * H / 1e6)
    lvar = nd.gaussian_filter(L, 60)[mask].std()
    mx, mn = im.max(-1), im.min(-1); S = np.where(mx > 1e-3, (mx - mn) / np.maximum(mx, 1e-3), 0)
    r, g, b = im[..., 0], im[..., 1], im[..., 2]
    hh = (np.degrees(np.arctan2(np.sqrt(3) * (g - b), 2 * r - g - b)) + 360) % 360
    sat = (S > 0.35) & (mx > 0.2) & mask
    hist = np.histogram(hh[sat], bins=12, range=(0, 360))[0] / max(sat.sum(), 1)
    return dict(flat=flat, tex=tex, ink=inkp, inkW=inkW, depth=depth, clutter=clutter, lvar=lvar, hue=int((hist > 0.04).sum()))


def run(label, paths):
    rows = []
    for p in paths:
        for path in sorted(glob.glob(p)) or [p]:
            for im in load(path): rows.append(metrics(im))
    keys = list(rows[0].keys())
    med = {k: float(np.median([r[k] for r in rows])) for k in keys}
    print(f'{label}: {len(rows)} frames  ' + '  '.join(f'{k} {med[k]:.2f}' for k in keys))
    out = f'{label}.world.json'; json.dump({'median': med, 'rows': rows}, open(out, 'w'), indent=1, default=float); print('  ->', out)


def compare(a, b):
    A, B = json.load(open(a))['median'], json.load(open(b))['median']
    print(f'{"metric":8s} {"ref":>9s} {"ours":>9s}  gap')
    worst = sorted(A, key=lambda k: -abs(np.log((B[k] + 1e-3) / (A[k] + 1e-3))))
    for k in A: print(f'{k:8s} {A[k]:9.2f} {B[k]:9.2f}  {(B[k] - A[k]) / max(abs(A[k]), 1e-3) * 100:+.0f}%')
    print('biggest gap first:', ', '.join(worst[:3]))


if __name__ == '__main__':
    if sys.argv[1] == '--compare': compare(sys.argv[2], sys.argv[3])
    else: run(sys.argv[1], sys.argv[2:])
