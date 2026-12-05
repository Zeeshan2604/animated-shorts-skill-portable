"""Style contract check: does a render sit inside Rick's measured range for its scene class?
Targets are percentile bands over every reference frame (one per 2 s, six shorts), split by scene class:
  bright  L50 >= 50   lit interiors, daylight exteriors
  mid     30..50      evening, warm dim rooms, mixed
  dark    L50 < 30    night, caves, storms
usage: python style_check.py build <refdir> [out.json]     (refdir holds refN.color.json + refN.world.json pairs)
       python style_check.py check <targets.json> <image-or-video> [...] [--class bright|mid|dark]
Verdict per metric: OK inside p25..p75, NEAR inside p10..p90, OFF outside (with the direction to move).
"""
import sys, os, json, glob
import numpy as np

CLASSES = (('bright', 50, 101), ('mid', 30, 50), ('dark', -1, 30))
SKIP = {'hue'}


def klass(L50):
    return next(n for n, lo, hi in CLASSES if lo <= L50 < hi)


def build(refdir, out):
    rows = []
    for cp in sorted(glob.glob(os.path.join(refdir, 'ref[0-9].color.json'))):
        wp = cp.replace('.color.json', '.world.json')
        if not os.path.isfile(wp): continue
        C, W = json.load(open(cp))['rows'], json.load(open(wp))['rows']
        rows += [{**c, **w} for c, w in zip(C, W)]
    T = {'frames': len(rows), 'classes': {}}
    for name, lo, hi in CLASSES:
        sel = [r for r in rows if lo <= r['L50'] < hi]
        if not sel: continue
        T['classes'][name] = {'n': len(sel), 'metrics': {k: {p: float(np.percentile([r[k] for r in sel], int(p[1:]))) for p in ('p10', 'p25', 'p50', 'p75', 'p90')}
                                                         for k in sel[0] if k not in SKIP}}
    json.dump(T, open(out, 'w'), indent=1); print(f'{len(rows)} reference frames ->', out)
    for n, c in T['classes'].items(): print(f"  {n:6s} {c['n']:3d} frames")


def check(tpath, paths, force=None):
    sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
    import world_stats, color_stats
    T = json.load(open(tpath))['classes']
    ims = [im for p in paths for path in (sorted(glob.glob(p)) or [p]) for im in world_stats.load(path)]
    rows = [{**{k: float(v) for k, v in color_stats.metrics(im).items()}, **world_stats.metrics(im)} for im in ims]
    med = {k: float(np.median([r[k] for r in rows])) for k in rows[0] if k not in SKIP}
    cls = force or klass(med['L50']); B = T[cls]['metrics']
    print(f'{len(rows)} frames, class {cls} (L50 {med["L50"]:.1f})')
    print(f'{"metric":9s} {"ours":>8s}   {"p10":>7s} {"p25":>7s} {"p50":>7s} {"p75":>7s} {"p90":>7s}  verdict')
    bad = 0
    for k, b in B.items():
        v = med[k]
        if b['p25'] <= v <= b['p75']: verdict = 'OK'
        elif b['p10'] <= v <= b['p90']: verdict = 'NEAR ' + ('lower' if v > b['p75'] else 'raise')
        else: verdict = 'OFF  ' + ('lower' if v > b['p90'] else 'raise'); bad += 1
        print(f'{k:9s} {v:8.2f}   {b["p10"]:7.2f} {b["p25"]:7.2f} {b["p50"]:7.2f} {b["p75"]:7.2f} {b["p90"]:7.2f}  {verdict}')
    print(f'{bad} metric(s) OFF')
    return bad


if __name__ == '__main__':
    a = sys.argv[1:]
    if a[0] == 'build': build(a[1], a[2] if len(a) > 2 else 'style_targets.json')
    else:
        force = a[a.index('--class') + 1] if '--class' in a else None
        files = [x for i, x in enumerate(a[2:], 2) if x != '--class' and (i == 0 or a[i - 1] != '--class')]
        sys.exit(1 if check(a[1], files, force) else 0)
