#!/usr/bin/env python3
"""Make many reels for one account with parallel agents that share context.

Coordinator (run inside the project that holds accounts/):
  batch.py new PAGE NAME TOPICS.json   make one work folder per topic; PAGE is fyremaps, accym or cloudwink
  batch.py review NAME                 all scripts together, with repeats marked
  batch.py approve NAME EP... | all    allow voices for these scripts
  batch.py worker NAME                 render everything that is ready, one at a time (run in the background)
  batch.py status NAME                 stage of every reel
  batch.py stop NAME                   let the worker finish its current render, then stop

Agent (run inside its own work folder):
  batch.py context                     account context, own topic, other reels, notes
  batch.py note "TEXT"                 tell all other agents something useful
  batch.py submit                      hand in the script and see clashes with other reels
  batch.py voice | test | build | check | snap e3:5,h2:0
  batch.py done                        final build, then join the render queue"""
import contextlib, fcntl, hashlib, io, json, os, re, subprocess, sys, time, traceback
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parents[1] / 'animated-reel'))
import reel  # noqa: E402

die = reel.die
LIMITS = dict(script_max=500, spend_max=600, quota_reserve=150)  # voice characters: per script, per reel with redone lines, left untouched
LOCKS = Path.home() / '.cache/reel-studio/locks'  # one place for the whole machine, so two batches also take turns
CONTEXT = """# Shared context for this account

Every agent on this account reads this file. Keep it short and true. The coordinator edits it; agents use `batch.py note`.

## Audience and tone

TODO: who watches, and how the reels should feel

## Always

- One small everyday disaster, one simple picture, one dry last joke.
- Every fact must be true and stay inside `truth` of the topic.

## Never

TODO: claims, jokes or words to avoid

## Learned from earlier reels
"""


def plain(s):
    return re.sub(r'\[[^\]]*\]\s*', '', s).strip()


def words(s):
    return re.findall(r"[a-z0-9']+", plain(s).lower())


def load(p, default=None):
    return json.loads(Path(p).read_text()) if Path(p).exists() else default


def store(p, data):
    """Write in one move, so another agent never reads half a file."""
    p = Path(p)
    t = p.with_name(f'.{p.name}.{os.getpid()}')
    t.write_text(json.dumps(data, indent=1, ensure_ascii=False) + '\n')
    t.replace(p)


def lock(name, wait=420):
    LOCKS.mkdir(parents=True, exist_ok=True)
    f, t = open(LOCKS / name, 'w'), time.time()
    while True:
        try:
            fcntl.flock(f, fcntl.LOCK_EX | fcntl.LOCK_NB)
            return f
        except OSError:
            if time.time() - t > wait:
                print('BUSY: other reels are using the machine. Run the same command again.')
                sys.exit(3)
            time.sleep(1)


class Batch:
    def __init__(self, folder):
        self.dir = Path(folder)
        self.conf = load(self.dir / 'batch.json') or die(f'no batch in {self.dir}')
        self.base = self.dir.parents[1]
        self.reels = self.conf['reels']

    def work(self, r):
        return self.base / r['folder'] / 'work'

    def script(self, r):
        return load(self.dir / f"scripts/{r['ep']}.json")

    def approved(self, r):
        # Approval belongs to the exact words, so a later change needs a new yes.
        s = self.script(r)
        return bool(s) and load(self.dir / f"approved/{r['ep']}.json") == s['lines']

    def stage(self, r):
        w = self.work(r)
        for f, name in (('x/RENDERED', 'rendered'), ('x/FAILED', 'render failed'), ('x/READY', 'ready to render'), ('x/sheet.jpg', 'checking pictures'), ('episode.js', 'scene written'), ('h1.wav', 'voiced')):
            if (w / f).exists():
                return name
        return 'approved' if self.approved(r) else 'script waiting for review' if self.script(r) else 'no script yet'


def named(name):
    if reel.ROOT is None:
        die('no project found; run this inside the folder that holds accounts/')
    hits = list(reel.ROOT.glob(f'accounts/*/batches/{name}'))
    return Batch(hits[0]) if len(hits) == 1 else die(f'{len(hits)} batches are called {name}')


def mine():
    d = Path.cwd().parent
    for f in d.parent.glob('batches/*/batch.json'):
        b = Batch(f.parent)
        for r in b.reels:
            if r['folder'] == d.name and Path.cwd().name == 'work':
                return b, r
    die('this folder is not a reel of a batch; cd into your work folder')


def new(page, name, topics):
    if page not in reel.PAGE:
        die('page must be one of ' + ', '.join(reel.PAGE))
    if reel.ROOT is None:
        die('no project found; run this inside the folder that holds accounts/')
    if not re.fullmatch(r'[a-z0-9][a-z0-9-]*', name):
        die('batch name: small letters, numbers and hyphens')
    T = load(topics) or die(f'{topics} is missing or empty')
    for t in T:
        if not all(t.get(k) for k in ('slug', 'question', 'truth')) or not re.fullmatch(r'[a-z0-9-]+', t['slug']):
            die(f'each topic needs slug, question and truth: {t}')
    if len({t['slug'] for t in T}) != len(T):
        die('two topics have the same slug')
    base = reel.ROOT / 'accounts' / reel.PAGE[page][0]
    base.mkdir(parents=True, exist_ok=True)
    keep = lock('new-' + reel.PAGE[page][0])  # episode numbers are given out by one process at a time
    old = {p.name[3:] for p in base.iterdir() if re.match(r'\d\d-', p.name)}
    if used := [t['slug'] for t in T if t['slug'] in old]:
        die('this account has these already: ' + ', '.join(used))
    if list(reel.ROOT.glob(f'accounts/*/batches/{name}')):
        die(f'batch {name} exists already')
    out = base / 'batches' / name
    for d in ('scripts', 'approved'):
        (out / d).mkdir(parents=True)
    if not (base / 'context.md').exists():
        (base / 'context.md').write_text(CONTEXT)
    reels = []
    for t in T:
        b = io.StringIO()
        with contextlib.redirect_stdout(b):
            reel.new(page, t['slug'])
        L = b.getvalue().strip().split('\n')
        reels.append(dict(ep=int(L[-1].split()[1]), folder=Path(L[-2].strip()).parent.name, **{k: t[k] for k in ('slug', 'question', 'truth')}))
    store(out / 'batch.json', dict(page=page, limits=LIMITS, reels=reels))
    keep.close()
    print('batch:', out, '\ncontext:', base / 'context.md', '(fill in every TODO before you start agents)' if 'TODO' in (base / 'context.md').read_text() else '')
    for r in reels:
        print(r['ep'], base / r['folder'] / 'work', '|', r['question'])


def clashes(b, r, lines):
    """Things two reels of one account should not share: opening words, last joke, whole phrases."""
    out, say = [], [l['say'] for l in lines]
    grams = lambda L: {tuple(w[i:i + 5]) for w in map(words, L) for i in range(len(w) - 4)}
    for o in b.reels:
        s = b.script(o)
        if o['ep'] == r['ep'] or not s:
            continue
        other = [l['say'] for l in s['lines']]
        if words(say[0])[:3] == words(other[0])[:3]:
            out.append(f"ep {o['ep']}: same opening \"{' '.join(words(say[0])[:3])}\"")
        if words(say[-1])[-3:] == words(other[-1])[-3:]:
            out.append(f"ep {o['ep']}: same ending \"{' '.join(words(say[-1])[-3:])}\"")
        for g in sorted(grams(say) & grams(other))[:2]:
            out.append(f"ep {o['ep']}: same phrase \"{' '.join(g)}\"")
    return out


def context():
    b, r = mine()
    text = (b.base / 'context.md').read_text()
    if 'TODO' in text:
        die('context.md still has a TODO; tell the coordinator')
    print(text.strip(), f"\n\n# Your reel\n\nepisode {r['ep']}, folder {Path.cwd()}\nquestion: {r['question']}\ntruth: {r['truth']}\nlimit: {b.conf['limits']['script_max']} characters over all `say` values, acting tags included")
    print('\n# Other reels in this batch\n')
    for o in b.reels:
        if o['ep'] != r['ep']:
            s = b.script(o)
            print(f"ep {o['ep']}: {o['question']}" + (f"\n  opens: {plain(s['lines'][0]['say'])}\n  ends: {plain(s['lines'][-1]['say'])}" if s else ''))
    own = {o['folder'] for o in b.reels}
    past = [p for p in sorted(b.base.glob('[0-9][0-9]-*/work/episode.json')) if p.parents[1].name not in own][-8:]
    print('\n# Latest earlier reels on this account\n')
    for p in past:
        E = load(p)
        if E.get('lines'):
            print(f"ep {E['ep']}: {E.get('title', '')}\n  opens: {plain(E['lines'][0]['say'])}\n  ends: {plain(E['lines'][-1]['say'])}")
    n = b.dir / 'notes.md'
    print('\n# Notes from other agents\n\n' + (n.read_text().strip() if n.exists() else 'none yet'))


def note(*text):
    b, r = mine()
    t = ' '.join(' '.join(text).split())
    if not 0 < len(t) <= 300:
        die('a note is 1 to 300 characters')
    with open(b.dir / 'notes.md', 'a') as f:
        fcntl.flock(f, fcntl.LOCK_EX)
        f.write(f"- ep {r['ep']}: {t}\n")
    print('shared')


def size(lines):
    return sum(len(l['say']) for l in lines)


def measure(lines):
    return f"{size(lines)} characters, {sum(len(plain(l['say']).split()) for l in lines)} words, {len(lines)} lines"


def submit():
    b, r = mine()
    E, top = reel.ep(), b.conf['limits']['script_max']
    if (E.get('ep'), E.get('show')) != (r['ep'], b.conf['page']):
        die(f"keep ep {r['ep']} and show {b.conf['page']} in episode.json")
    if miss := [k for k in ('title', 'purpose', 'caption', 'lines') if not E.get(k)]:
        die('episode.json needs ' + ', '.join(miss))
    ids = [l['id'] for l in E['lines']]
    if len(set(ids)) != len(ids) or any(i[0] not in 'he' for i in ids):
        die('line ids must be unique and start with h or e')
    if size(E['lines']) > top:
        die(f"script is {size(E['lines'])} characters with acting tags, limit {top}. Shorten it.")
    store(b.dir / f"scripts/{r['ep']}.json", dict(title=E['title'], lines=[{k: l[k] for k in ('id', 'say')} for l in E['lines']]))
    print(f"ep {r['ep']} handed in: {measure(E['lines'])}. Compare with the length in the account context.")
    c = clashes(b, r, E['lines'])
    print('\n'.join(['CLASH, change your line and submit again:'] + c) if c else 'no clash with the scripts handed in so far')


def review(name):
    b, total = named(name), 0
    for r in b.reels:
        s = b.script(r)
        print(f"\n## ep {r['ep']}: {s['title'] if s else r['question']} [{b.stage(r)}]")
        if s:
            total += size(s['lines'])
            print(measure(s['lines']))
            print('truth:', r['truth'])
            print('\n'.join(f"  {l['id']} {l['say']}" for l in s['lines']))
            for c in clashes(b, r, s['lines']):
                print('  CLASH', c)
    print(f"\n{sum(bool(b.script(r)) for r in b.reels)} of {len(b.reels)} scripts, {total} voice characters")


def approve(name, *eps):
    b = named(name)
    want = {str(r['ep']) for r in b.reels} if eps == ('all',) else set(eps)
    if not want or want - {str(r['ep']) for r in b.reels}:
        die('give episode numbers of this batch, or all')
    for r in b.reels:
        if str(r['ep']) in want:
            s = b.script(r) or die(f"ep {r['ep']} has no script")
            store(b.dir / f"approved/{r['ep']}.json", s['lines'])
            print('approved', r['ep'], s['title'])


def voiced(E):
    ok = set()
    for l in E['lines']:
        n = l['id']
        st = l.get('stability', 1 if n[0] == 'e' else .5)
        key = hashlib.md5(json.dumps([l['say'], st, reel.VOICE[n[0]]]).encode()).hexdigest()
        if (load(n + '.json') or {}).get('key') == key:
            ok.add(n)
    return ok


def voice():
    b, r = mine()
    E, lim = reel.ep(), b.conf['limits']
    if not b.approved(r):
        die('this script is not approved yet; submit it and stop here')
    if [{k: l[k] for k in ('id', 'say')} for l in E['lines']] != b.script(r)['lines']:
        die('episode.json differs from the approved script. Submit it again and tell the coordinator, or restore the line.')
    keep = lock('voice')  # one at a time, so the quota sum below stays right
    spent, before = load('x/spent.json', 0), voiced(E)
    chars = {l['id']: len(l['say']) for l in E['lines']}
    todo = sum(v for k, v in chars.items() if k not in before)
    if spent + todo > lim['spend_max']:
        die(f"this reel used {spent} characters and wants {todo} more, limit {lim['spend_max']}. Undo some changes or report it.")
    if todo:
        d = reel.curl('user/subscription', [])
        if 'character_limit' not in d:
            die('could not read the voice quota: ' + str(d)[:150])
        left = d['character_limit'] - d['character_count']
        others = sum(lim['script_max'] for o in b.reels if o['ep'] != r['ep'] and not (b.work(o) / 'x/spent.json').exists())
        print(f'voice quota left {left}, this call {todo}, kept for reels without a voice {others}')
        if left - todo < lim['quota_reserve'] or (spent and left - todo < lim['quota_reserve'] + others):
            die('not enough voice quota. Report it to the coordinator.')
    try:
        reel.voice()
    finally:
        if todo:
            store('x/spent.json', spent + sum(chars[k] for k in voiced(E) - before))
    keep.close()


def trouble():
    """Reasons to let the machine rest. The readings exist on macOS only."""
    if sys.platform != 'darwin':
        return ['CPU busy'] if os.getloadavg()[0] > (os.cpu_count() or 4) * 1.5 else []
    run = lambda *a: subprocess.run(a, capture_output=True, text=True).stdout
    get = lambda rx, t, d: float(m[1]) if (m := re.search(rx, t)) else d
    batt, out = run('pmset', '-g', 'batt'), []
    if get(r'([\d.]+)% idle', run('top', '-l', '2', '-n', '0', '-s', '2').split('Load Avg')[-1], 100) < 35:
        out.append('CPU busy')
    if get(r'percentage: (\d+)', run('memory_pressure', '-Q'), 100) < 20:
        out.append('memory low')
    if get(r'CPU_Speed_Limit\s*=\s*(\d+)', run('pmset', '-g', 'therm'), 100) < 70:
        out.append('Mac hot')
    if 'AC Power' not in batt and get(r'(\d+)%', batt, 100) < 40:
        out.append('battery low, plug in')
    return out


def heavy(patient=False):
    f = lock('heavy', 1e9 if patient else 420)
    if os.nice(0) < 12:
        os.nice(12)
    t = time.time()
    while r := trouble():
        if not patient and time.time() - t > 150:
            print(f"BUSY: the machine needs a rest ({', '.join(r)}). Run the same command again.")
            sys.exit(3)
        time.sleep(8)
    return f


def picture(cmd, *a):
    b, r = mine()
    if not b.approved(r):
        die('this script is not approved yet')
    if Path('x/READY').exists():
        die('this reel is in the render queue already; ask the coordinator')
    keep = heavy()
    getattr(reel, cmd)(*a)
    keep.close()


def done():
    b, r = mine()
    sheet = Path('x/sheet.jpg')
    if not b.approved(r):
        die('this script is not approved yet')
    if not sheet.exists() or sheet.stat().st_mtime < max(Path(f).stat().st_mtime for f in ('episode.js', 'episode.json')):
        die('you changed files after the last picture sheet. Run build and snap, look at x/sheet.jpg, then run done.')
    keep = heavy()
    reel.build()
    Path('x/FAILED').unlink(missing_ok=True)
    Path('x/READY').write_text(time.ctime())
    keep.close()
    print('queued for rendering')


def worker(name):
    b = named(name)
    alone = lock('worker', 0)
    (b.dir / 'STOP').unlink(missing_ok=True)
    reel.usage = lambda: None
    run = subprocess.run
    # fewer render workers, so the machine stays usable
    reel.subprocess.run = lambda a, *x, **k: run(a + ['--workers', '4'] if isinstance(a, list) and 'render' in a else a, *x, **k)
    while not (b.dir / 'STOP').exists():
        left = [r for r in b.reels if b.stage(r) not in ('rendered', 'render failed')]
        if not left:
            break
        for r in left:
            w = b.work(r)
            if (b.dir / 'STOP').exists():
                break
            if not (w / 'x/READY').exists():
                continue
            os.chdir(w)
            keep = heavy(patient=True)
            print('=====', w.parent.name, time.ctime(), flush=True)
            try:
                reel.render()
                Path('x/RENDERED').write_text(time.ctime())
            except (SystemExit, Exception):
                traceback.print_exc()
                Path('x/FAILED').write_text(time.ctime())
                Path('x/READY').unlink(missing_ok=True)  # opens the folder for fixes again
            keep.close()
            sys.stdout.flush()
            time.sleep(10)  # cool down and let an agent in
        time.sleep(5)
    alone.close()
    print('worker finished')
    status(name)


def status(name):
    b, g = named(name), {}
    for r in b.reels:
        g.setdefault(b.stage(r), []).append(str(r['ep']))
    for k, v in g.items():
        print(f"{k}: ep {', '.join(v)}")


def stop(name):
    (named(name).dir / 'STOP').write_text('')
    print('the worker stops after its current render')


if __name__ == '__main__':
    c, a = (sys.argv[1] if len(sys.argv) > 1 else ''), sys.argv[2:]
    if c in ('test', 'build', 'check', 'snap'):
        picture(c, *a)
    elif c in ('new', 'review', 'approve', 'worker', 'status', 'stop', 'context', 'note', 'submit', 'voice', 'done'):
        try:
            globals()[c](*a)
        except TypeError as e:
            if 'positional argument' not in str(e):
                raise
            die(f'wrong arguments for {c}\n{__doc__}')
    else:
        print(__doc__)
        sys.exit(1)
