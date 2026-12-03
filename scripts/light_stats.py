"""Grade/lighting numbers for a video (frames every STEP s, 540x960, caption band 64-78 % height masked).
usage: python light_stats.py video.mp4 [step] [t0] [t1]"""
import sys, os, subprocess, json
import numpy as np
from scipy import ndimage as nd

_ff_rel = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', 'tools', 'ffmpeg', 'ffmpeg.exe'))
FF = _ff_rel if os.path.isfile(_ff_rel) else 'ffmpeg'
W, H = 540, 960
vid = sys.argv[1]; step = float(sys.argv[2]) if len(sys.argv) > 2 else 2.0
t0 = float(sys.argv[3]) if len(sys.argv) > 3 else 0; t1 = float(sys.argv[4]) if len(sys.argv) > 4 else 9999
cmd = [FF, '-v', 'error', '-ss', str(t0), '-i', vid, '-t', str(t1 - t0), '-vf', f'fps=1/{step},scale={W}:{H}', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-']
raw = subprocess.run(cmd, capture_output=True).stdout
fr = np.frombuffer(raw, np.uint8).reshape(-1, H, W, 3).astype(np.float32) / 255
mask = np.ones((H, W), bool); mask[int(H * .64):int(H * .78)] = False

def srgb2lin(c): return np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)
rows = []
for im in fr:
    L = 0.2126 * im[..., 0] + 0.7152 * im[..., 1] + 0.0722 * im[..., 2]
    mx, mn = im.max(-1), im.min(-1); S = np.where(mx > 1e-3, (mx - mn) / np.maximum(mx, 1e-3), 0)
    Lm = L[mask]
    p = np.percentile(Lm, [1, 5, 50, 95, 99])
    lap = nd.laplace(L)[mask].var() * 1e4
    # blur: share of edge energy at fine scale vs coarse (1 = crisp)
    g1 = np.hypot(nd.sobel(L, 0), nd.sobel(L, 1))[mask].mean(); g3 = np.hypot(*np.gradient(nd.gaussian_filter(L, 2)))[mask].mean() * 8
    # bloom: mean luma 4-10 px outside highlight blobs minus 14-24 px outside (positive = glow halo)
    hi = (L > 0.92) & mask
    if hi.sum() > 50:
        d = nd.distance_transform_edt(~hi)
        halo = L[(d > 4) & (d < 10) & mask].mean() - L[(d > 14) & (d < 24) & mask].mean()
    else: halo = np.nan
    # shadow / highlight colour (R-B warmth), dark tint
    sh = im[(L < p[1] + (p[2] - p[1]) * 0.3) & mask].mean(0); hl = im[(L > p[3] - 0.05) & mask].mean(0)
    cy, cx = np.mgrid[0:H, 0:W]; rr = np.hypot((cx - W / 2) / (W / 2), (cy - H / 2) / (H / 2))
    vig = L[(rr > 1.05) & mask].mean() / max(L[(rr < 0.45) & mask].mean(), 1e-3)
    chroma = np.hypot(im[..., 0] - im[..., 1], 0.5 * (im[..., 0] + im[..., 1]) - im[..., 2])[mask].mean()
    rows.append(dict(mean=Lm.mean(), std=Lm.std(), p1=p[0], p5=p[1], p50=p[2], p95=p[3], p99=p[4], sat=S[mask].mean(), sat_hi=np.percentile(S[mask], 90),
                     chroma=chroma, lap=lap, crisp=g1 / max(g3, 1e-6), halo=halo, clip=(Lm > 0.98).mean() * 100, black=(Lm < 0.03).mean() * 100,
                     sh_r=sh[0], sh_g=sh[1], sh_b=sh[2], hl_r=hl[0], hl_g=hl[1], hl_b=hl[2], vig=vig))
k = rows[0].keys()
med = {x: float(np.nanmedian([r[x] for r in rows])) for x in k}
print(f'{vid.split(chr(92))[-1]}  frames {len(rows)}')
print('  luma mean {mean:.3f} std {std:.3f} | p1 {p1:.3f} p5 {p5:.3f} p50 {p50:.3f} p95 {p95:.3f} p99 {p99:.3f} | clip>98% {clip:.2f}% black<3% {black:.2f}%'.format(**med))
print('  sat mean {sat:.3f} p90 {sat_hi:.3f} chroma {chroma:.3f} | laplacian {lap:.1f} crisp {crisp:.3f} | bloom halo {halo:+.3f} | vignette {vig:.3f}'.format(**med))
print('  shadow rgb ({sh_r:.3f},{sh_g:.3f},{sh_b:.3f})  highlight rgb ({hl_r:.3f},{hl_g:.3f},{hl_b:.3f})'.format(**med))
json.dump(med, open(vid + '.light.json', 'w'), indent=1)
