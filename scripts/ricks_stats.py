"""light_stats metrics on still frames (YouTube hq1-3 auto frames, centre 9:16 crop -> 540x960). usage: python ricks_stats.py <dir> [glob]"""
import sys, glob, json, numpy as np
from PIL import Image
from scipy import ndimage as nd
W, H = 540, 960
fs = sorted(glob.glob(sys.argv[1] + '/' + (sys.argv[2] if len(sys.argv) > 2 else '*_hq*.jpg')))
mask = np.ones((H, W), bool); mask[int(H * .64):int(H * .78)] = False
cy, cx = np.mgrid[0:H, 0:W]; rr = np.hypot((cx - W / 2) / (W / 2), (cy - H / 2) / (H / 2))
rows = []
for f in fs:
    im = Image.open(f).convert('RGB'); w, h = im.size
    if w > h: cw = int(h * 9 / 16); im = im.crop(((w - cw) // 2, 0, (w + cw) // 2, h))
    im = np.asarray(im.resize((W, H), Image.BICUBIC), np.float32) / 255
    L = 0.2126 * im[..., 0] + 0.7152 * im[..., 1] + 0.0722 * im[..., 2]
    mx, mn = im.max(-1), im.min(-1); S = np.where(mx > 1e-3, (mx - mn) / np.maximum(mx, 1e-3), 0)
    Lm = L[mask]; p = np.percentile(Lm, [1, 5, 50, 95, 99])
    hi = (L > 0.92) & mask
    if hi.sum() > 50:
        d = nd.distance_transform_edt(~hi); halo = L[(d > 4) & (d < 10) & mask].mean() - L[(d > 14) & (d < 24) & mask].mean()
    else: halo = np.nan
    sh = im[(L < p[1] + (p[2] - p[1]) * 0.3) & mask].mean(0); hl = im[(L > p[3] - 0.05) & mask].mean(0)
    vig = L[(rr > 1.05) & mask].mean() / max(L[(rr < 0.45) & mask].mean(), 1e-3)
    chroma = np.hypot(im[..., 0] - im[..., 1], 0.5 * (im[..., 0] + im[..., 1]) - im[..., 2])[mask].mean()
    # contrast: p95-p5 range; local contrast = std of luma minus its 24 px blur
    loc = (L - nd.gaussian_filter(L, 24))[mask].std()
    # gloss: share of pixels that are small specular hot spots (L>0.85, low sat, < 1.5 % area blobs) per 1000 px
    sp = (L > 0.85) & (S < 0.25) & mask; lab, n = nd.label(sp); sizes = nd.sum(sp, lab, range(1, n + 1)) if n else np.array([])
    gloss = sizes[(sizes >= 3) & (sizes < W * H * 0.0015)].sum() / (W * H) * 1000
    # sun warmth: highlight R-B, shadow B-R (purple/blue shadows > 0)
    rows.append(dict(mean=Lm.mean(), p5=p[1], p50=p[2], p95=p[3], rng=p[3] - p[1], loc=loc, sat=S[mask].mean(), chroma=chroma, halo=halo, vig=vig,
                     clip=(Lm > 0.98).mean() * 100, gloss=gloss, hl_warm=hl[0] - hl[2], sh_cool=sh[2] - sh[0], f=f.split('\\')[-1].split('/')[-1]))
k = [x for x in rows[0] if x != 'f']
med = {x: float(np.nanmedian([r[x] for r in rows])) for x in k}; q1 = {x: float(np.nanpercentile([r[x] for r in rows], 25)) for x in k}; q3 = {x: float(np.nanpercentile([r[x] for r in rows], 75)) for x in k}
print(f'frames {len(rows)}  (median [IQR])')
for x in k: print(f'  {x:8s} {med[x]:+.3f}  [{q1[x]:+.3f} .. {q3[x]:+.3f}]')
json.dump({'median': med, 'q1': q1, 'q3': q3, 'rows': rows}, open(sys.argv[1] + '/stats.json', 'w'), indent=1, default=float)
