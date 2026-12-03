import json, re, sys
src, dst = sys.argv[1], sys.argv[2]
w = json.load(open(src))
w = [x for x in w if re.sub(r'[^A-Za-z]', '', x['w'])]
for x in w:
    t = x['w'].replace('"', '')
    if t.endswith('!'):
        t = t[:-1] + '.'
    x['w'] = t
json.dump(w, open(dst, 'w'))
print(len(w), ' '.join(x['w'] for x in w))
