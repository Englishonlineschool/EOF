"""Put the v3 General English question bank into eof-exam-full.html (run from the repo root).
   python3 _tools/general-placement/build_general_test.py
Then rebuild the school pages, which use eof-exam-full.html as their template."""
import json, os, random, re, sys, importlib.util
here = os.path.dirname(os.path.abspath(__file__))
def load(name, path):
    s = importlib.util.spec_from_file_location(name, path); m = importlib.util.module_from_spec(s); s.loader.exec_module(m); return m
B = load('g', os.path.join(here, 'bank_general.py')); F = 'eof-exam-full.html'
h = open(F, encoding='utf-8').read(); m = re.search(r'  var EXAM = (\{.*?\});\n', h); E = json.loads(m[1])
def mk(i, prompt, opts):
    o = list(range(4)); random.Random('eof-v3-' + i + prompt).shuffle(o)
    return dict(id=i, prompt=prompt, options=[opts[k] for k in o], answer=o.index(0))
E['timeLimitSec'] = 70 * 60
secs = {s['key']: s for s in E['sections']}
secs['uoe']['items'] = [dict(mk(i, p, o), level=l, b=0.0) for i, l, p, o in B.GRAMMAR]
for key, keep, newq, new in (('reading', B.READING_KEEP, B.READING_Q, B.READING_NEW), ('listening', B.LISTENING_KEEP, B.LISTENING_Q, B.LISTENING_NEW)):
    old = {i['id']: i for i in secs[key]['items']}; out = []
    for k in keep:
        it = old[k]
        if k in newq: it['questions'] = [mk(f'{k}v3q{n+1}', p, o) for n, (p, o) in enumerate(newq[k])]
        out.append(it)
    for n in new:
        d = dict(id=n['id'], level=n['level'], b=0.0, title=n['title'], questions=[mk(f"{n['id']}v3q{j+1}", p, o) for j, (p, o) in enumerate(n['qs'])])
        if key == 'reading': d['passage'] = n['passage']
        else: d['audio'] = 'eof-audio/' + n['id'] + '.mp3'
        out.append(d)
    secs[key]['items'] = out
h = h[:m.start()] + '  var EXAM = ' + json.dumps(E, ensure_ascii=False) + ';\n' + h[m.end():]
open(F, 'w', encoding='utf-8').write(h)
print('General English:', sum(len(i.get('questions', [0])) for s in E['sections'] for i in s['items']), 'questions')
