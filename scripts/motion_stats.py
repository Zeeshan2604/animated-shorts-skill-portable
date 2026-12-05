"""Character motion metrics from video: track the white round faces (Rick-style cast) and measure how they move.
usage: python motion_stats.py <label> <video> [<video> ...] [--from S --to S]      -> <label>.motion.json + summary
       python motion_stats.py --compare ref.motion.json ours.motion.json
Everything is in face diameters (d) so it is independent of shot size:
  shot_s      median shot length in seconds (cut detector on frame difference)
  move_frac   fraction of tracked face-seconds that are travelling (speed > 0.5 d/s)
  walk_hz     dominant head-bob frequency while travelling = steps per second (two bobs per stride cycle)
  walk_bob    head-bob peak-to-peak while travelling, in d
  walk_speed  travel speed in d/s (median over moving windows; walk and run mixed, see speed_p90)
  run_hz      bob frequency of the fastest quartile of moving windows
  idle_hz     dominant vertical frequency while standing (breath / talk nods)
  idle_bob    vertical peak-to-peak while standing, in d
  idle_sway   horizontal peak-to-peak while standing, in d
"""
import sys, os, json, subprocess
import numpy as np
from scipy import ndimage as nd

W, H, FPS = 360, 640, 30
_ff = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', 'tools', 'ffmpeg', 'ffmpeg.exe'))
FF = _ff if os.path.isfile(_ff) else 'ffmpeg'
CAP = (int(H * .64), int(H * .78))           # caption band: captions are white with ink edges, never faces


def frames(path, t0=None, t1=None):
    a = [FF, '-v', 'error'] + (['-ss', str(t0)] if t0 else []) + (['-to', str(t1)] if t1 else []) + ['-i', path,
         '-vf', f'fps={FPS},scale={W}:{H}:force_original_aspect_ratio=increase,crop={W}:{H}', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-']
    p = subprocess.Popen(a, stdout=subprocess.PIPE); n = W * H * 3
    while True:
        b = p.stdout.read(n)
        if len(b) < n: break
        yield np.frombuffer(b, np.uint8).reshape(H, W, 3).astype(np.float32) / 255


def faces(im):
    mx, mn = im.max(-1), im.min(-1); S = (mx - mn) / np.maximum(mx, 1e-3)
    m = (mx > 0.8) & (S < 0.14); m[CAP[0]:CAP[1]] = False
    m = nd.binary_fill_holes(nd.binary_opening(m, iterations=1))   # eyes / mouth are holes inside the face
    lab, k = nd.label(m); out = []
    if not k: return out
    L = im @ np.array([0.2126, 0.7152, 0.0722])
    for i, sl in enumerate(nd.find_objects(lab), 1):
        h, w = sl[0].stop - sl[0].start, sl[1].stop - sl[1].start
        if not (10 <= w <= 200 and 10 <= h <= 220): continue
        A = (lab[sl] == i).sum(); fill = A / (w * h); asp = h / w
        if not (0.66 <= fill <= 0.9 and 0.6 <= asp <= 1.45): continue
        y0, y1, x0, x1 = max(sl[0].start - 3, 0), min(sl[0].stop + 3, H), max(sl[1].start - 3, 0), min(sl[1].stop + 3, W)
        ring = nd.binary_dilation(lab[y0:y1, x0:x1] == i, iterations=3) & ~(lab[y0:y1, x0:x1] == i)
        if L[y0:y1, x0:x1][ring].mean() > 0.55: continue      # a face has an ink outline (and hair) around it
        cy, cx = nd.center_of_mass(lab[sl] == i)
        out.append((sl[1].start + cx, sl[0].start + cy, np.sqrt(4 * A / np.pi)))
    return out


def track(path, t0=None, t1=None):
    prev, shots, tracks, live, f, hist = None, [0], [], [], 0, []
    for im in frames(path, t0, t1):
        g = nd.zoom(im.mean(-1), 0.125, order=1)
        if prev is not None:
            dif = np.abs(g - prev).mean(); base = np.median(hist[-10:]) if hist else 0.02; hist.append(dif)
            if dif > 0.035 and dif > 3.5 * base:               # a spike, not a fast move / zoom transition (relative: dark films too)
                if f - shots[-1] >= 6: shots.append(f)
                tracks += live; live = []
        prev = g; dets = faces(im); used = set(); nxt = []
        for tr in live:
            x, y, d = tr[-1][1:]; best, bi = None, -1
            for j, (dx, dy, dd) in enumerate(dets):
                if j in used: continue
                dist = np.hypot(dx - x, dy - y)
                if dist < 0.6 * d and abs(dd - d) < 0.3 * d and (best is None or dist < best): best, bi = dist, j
            if bi >= 0 and tr[-1][0] >= f - 3: used.add(bi); tr.append((f, *dets[bi])); nxt.append(tr)
            elif tr[-1][0] >= f - 3: nxt.append(tr)
            else: tracks.append(tr)
        for j, dt in enumerate(dets):
            if j not in used: nxt.append([(f, *dt)])
        live = nxt; f += 1
    tracks += live; shots.append(f)
    return [np.array(t) for t in tracks if len(t) >= 45], np.diff(shots) / FPS


def dom_freq(sig, lo=0.6, hi=8.0):
    s = sig - sig.mean(); n = len(s)
    if n < 16 or s.std() < 1e-6: return 0.0
    win = np.hanning(n); P = np.abs(np.fft.rfft(s * win, 4 * n)) ** 2; fr = np.fft.rfftfreq(4 * n, 1 / FPS)
    band = (fr >= lo) & (fr <= hi)
    return float(fr[band][np.argmax(P[band])]) if band.any() else 0.0


def period(r, lo=5, hi=20):
    """step period from autocorrelation of the high-passed head height: (lag in frames, peak correlation)"""
    r = r - r.mean()
    if r.std() < 1e-6: return 0, 0.0
    ac = np.correlate(r, r, 'full')[len(r) - 1:]; ac = ac / ac[0]
    seg = ac[lo:hi + 1]; i = int(np.argmax(seg))
    if i in (0, len(seg) - 1): return 0, float(seg[i])     # no interior peak = not periodic
    return lo + i, float(seg[i])


def windows(tr, L=45, step=15, t0=0.0):
    """1.5 s windows on a track: speed (d/s), bob, sway, bob frequency; t = window start in the video (s)"""
    out = []
    f, x, y, d = tr.T; D = np.median(d)
    fi = np.arange(f[0], f[-1] + 1); x, y = np.interp(fi, f, x), np.interp(fi, f, y)
    for a in range(0, len(fi) - L + 1, step):
        xs, ys = x[a:a + L], y[a:a + L]; t = np.arange(L) / FPS
        vx, vy = np.polyfit(t, xs, 1)[0], np.polyfit(t, ys, 1)[0]
        ry = ys - nd.uniform_filter1d(ys, 15, mode='nearest'); rx = xs - np.polyval(np.polyfit(t, xs, 1), t)   # high-pass: camera drift out
        ry = nd.uniform_filter1d(ry, 3); rx = nd.uniform_filter1d(rx, 3)
        lag, ac = period(ry)
        out.append(dict(t=float(fi[a] / FPS + t0), speed=float(np.hypot(vx, vy) / D), vx=float(vx / D), bob=float(np.ptp(ry[3:-3]) / D), sway=float(np.ptp(rx) / D),
                        hz=FPS / lag if lag else 0.0, ac=ac, d=float(D)))
    return out


def summarise(W_, shots):
    mv = [w for w in W_ if w['ac'] > 0.4 and w['hz'] >= 1.5 and w['bob'] > 0.05]          # periodic head bob = stepping (camera can track along)
    st = [w for w in W_ if w not in mv and w['speed'] < 0.25]
    q = lambda xs, p=50: float(np.percentile(xs, p)) if len(xs) else 0.0
    fast = [w for w in mv if w['hz'] >= 4]
    return dict(shot_s=q(shots), step_frac=len(mv) / max(len(W_), 1),
                walk_hz=q([w['hz'] for w in mv if w['hz'] < 4]), walk_bob=q([w['bob'] for w in mv if w['hz'] < 4]), walk_speed=q([w['speed'] for w in mv]),
                run_hz=q([w['hz'] for w in fast]), run_bob=q([w['bob'] for w in fast]),
                idle_bob=q([w['bob'] for w in st]), idle_sway=q([w['sway'] for w in st]),
                n_win=len(W_), n_step=len(mv), n_run=len(fast), n_idle=len(st))


def main():
    a = sys.argv[1:]
    if a[0] == '--compare':
        A, B = (json.load(open(p))['summary'] for p in a[1:3])
        print(f"{'metric':11s} {'ref':>8s} {'ours':>8s}  gap")
        for k in A: print(f"{k:11s} {A[k]:8.3f} {B[k]:8.3f}  {(B[k] - A[k]) / max(abs(A[k]), 1e-6) * 100:+.0f}%")
        return
    t0 = float(a[a.index('--from') + 1]) if '--from' in a else None; t1 = float(a[a.index('--to') + 1]) if '--to' in a else None
    vids = [x for i, x in enumerate(a[1:], 1) if not x.startswith('--') and a[i - 1] not in ('--from', '--to')]
    allW, allS, per = [], [], {}
    for v in vids:
        trs, shots = track(v, t0, t1); Wv = [dict(w, v=os.path.basename(v)[:24]) for t in trs for w in windows(t, t0=t0 or 0.0)]
        allW += Wv; allS += list(shots); per[os.path.basename(v)] = summarise(Wv, shots)
        print(f"{os.path.basename(v)[:40]:40s} tracks {len(trs):3d}  " + '  '.join(f"{k} {x:.3f}" for k, x in per[os.path.basename(v)].items() if not k.startswith('n_')))
    S = summarise(allW, allS)
    print('ALL', '  '.join(f'{k} {x:.3f}' for k, x in S.items()))
    json.dump({'summary': S, 'videos': per, 'windows': allW}, open(f'{a[0]}.motion.json', 'w'), indent=1); print('  ->', f'{a[0]}.motion.json')


if __name__ == '__main__':
    main()
