"""Colour metrics (what world_stats does not see): how bright, how saturated and how colourful a frame reads.
Frames are centre-cropped to 9:16, resized to 540x960, caption band (64-78 % height) masked.
usage: python color_stats.py <label> <image-or-video> [<image-or-video> ...]   (videos: one frame every 2 s)
       python color_stats.py --compare ref.color.json ours.color.json
Columns (all, then c_ = centre ellipse, o_ = outer band)
  L50 / L90   median / 90th percentile luma (0..100)
  black       2nd percentile luma: lifted blacks read as faint
  sat / sat90 mean / 90th percentile HSV saturation (0..100) of pixels brighter than 15 %
  colf        Hasler-Suesstrunk colourfulness (opponent-channel spread): the "vivid" number
  chroma      mean OKLab chroma x100 (perceptual saturation, independent of brightness)
"""
import sys, json
import numpy as np
from world_stats import load, mask, centre, outer


def oklab_chroma(im):
    c = np.where(im <= 0.04045, im / 12.92, ((im + 0.055) / 1.055) ** 2.4)
    l = 0.4122214708 * c[..., 0] + 0.5363325363 * c[..., 1] + 0.0514459929 * c[..., 2]
    m = 0.2119034982 * c[..., 0] + 0.6806995451 * c[..., 1] + 0.1073969566 * c[..., 2]
    s = 0.0883024619 * c[..., 0] + 0.2817188376 * c[..., 1] + 0.6299787005 * c[..., 2]
    l, m, s = np.cbrt(l), np.cbrt(m), np.cbrt(s)
    a = 1.9779984951 * l - 2.4285922050 * m + 0.4505937099 * s
    b = 0.0259040371 * l + 0.7827717662 * m - 0.8086757660 * s
    return np.hypot(a, b)


def region(im, sel):
    px = im[sel]; L = px @ np.array([0.2126, 0.7152, 0.0722])
    mx, mn = px.max(1), px.min(1); S = np.where(mx > 1e-4, (mx - mn) / np.maximum(mx, 1e-4), 0); lit = mx > 0.15
    rg = px[:, 0] - px[:, 1]; yb = 0.5 * (px[:, 0] + px[:, 1]) - px[:, 2]
    colf = np.hypot(rg.std(), yb.std()) + 0.3 * np.hypot(rg.mean(), yb.mean())
    return {'L50': np.percentile(L, 50) * 100, 'L90': np.percentile(L, 90) * 100, 'black': np.percentile(L, 2) * 100,
            'sat': S[lit].mean() * 100, 'sat90': np.percentile(S[lit], 90) * 100, 'colf': colf * 100, 'chroma': oklab_chroma(px).mean() * 100}


def metrics(im):
    out = region(im, mask)
    for p, sel in (('c_', centre), ('o_', outer)):
        r = region(im, sel); out[p + 'sat'] = r['sat']; out[p + 'L50'] = r['L50']; out[p + 'chroma'] = r['chroma']
    return out


def main():
    if sys.argv[1] == '--compare':
        a, b = (json.load(open(p))['median'] for p in sys.argv[2:4])
        print(f"{'metric':10} {'ref':>8} {'ours':>9}  gap")
        for k in a: print(f"{k:10} {a[k]:8.2f} {b[k]:9.2f}  {(b[k] - a[k]) / max(abs(a[k]), 1e-6) * 100:+.0f}%")
        return
    label, rows = sys.argv[1], []
    for p in sys.argv[2:]:
        for im in load(p): rows.append({k: float(v) for k, v in metrics(im).items()})
    med = {k: float(np.median([r[k] for r in rows])) for k in rows[0]}
    print(f"{label}: {len(rows)} frames  " + '  '.join(f"{k} {v:.1f}" for k, v in med.items()))
    json.dump({'median': med, 'rows': rows}, open(f'{label}.color.json', 'w'), indent=1); print(f'  -> {label}.color.json')


if __name__ == '__main__':
    main()
