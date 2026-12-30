#!/usr/bin/env python3
"""Reel queue for Meta Business Suite. All state is in one file, queue.json, in the current folder.
  queue_reels.py init --account NAME --asset-id N --business-id N [--date-order dmy|mdy]
  queue_reels.py add FOLDER... --start YYYY-MM-DD --time HH:MM [--every DAYS]
                              each folder holds post.md, out/*.mp4 and out/cover*.png
  queue_reels.py check        test files, captions, dates and clashes
  queue_reels.py shrink       make upload copies under 10 MB in upload/ (originals are not touched)
  queue_reels.py list         the plan and the state of every reel
  queue_reels.py steps ID --tab TABID      the browser calls for one reel, ready to send
  queue_reels.py done ID      record a confirmed schedule here and in post.md
  queue_reels.py audit FILE   compare the lines read from Meta's Scheduled list with the queue"""
import argparse, datetime as dt, json, re, subprocess, sys, tempfile
from pathlib import Path

Q = Path('queue.json')
LIMIT = 10_000_000  # the Chrome upload tool refuses larger files
HERE = Path(__file__).resolve().parent


def die(m):
    print('STOP:', m)
    sys.exit(1)


def load():
    if not Q.exists():
        die('no queue.json here; run init first')
    return json.loads(Q.read_text())


def save(q):
    Q.write_text(json.dumps(q, indent=1, ensure_ascii=False) + '\n')


def when(r):
    return dt.datetime.fromisoformat(r['at'])


def first_line(r):
    return r['caption'].strip().split('\n')[0]


def upload_path(r):
    return Path('upload') / f"{r['id']}.mp4"


def find(q, id):
    return next((r for r in q['reels'] if r['id'] == id), None) or die(f'no reel {id} in the queue')


def init(a):
    if Q.exists():
        die('queue.json exists; edit it or use another folder')
    save(dict(account=a.account, asset_id=a.asset_id, business_id=a.business_id, date_order=a.date_order, reels=[]))
    print('made', Q.resolve())


def add(a):
    q = load()
    at = dt.datetime.fromisoformat(f'{a.start}T{a.time}')
    for name in a.folders:
        d = Path(name).resolve()
        if any(r['id'] == d.name for r in q['reels']):
            die(f'{d.name} is in the queue already')
        post = d / 'post.md'
        if not post.exists():
            die(f'{post} is missing')
        videos, covers = sorted(d.glob('out/*.mp4')), sorted(d.glob('out/cover*.png'))
        if len(videos) != 1 or len(covers) != 1:
            die(f'{d.name}: need one video and one cover in out/, found {len(videos)} and {len(covers)}')
        text = post.read_text()
        if re.search(r'^Status:\s*(scheduled|posted)', text, re.M | re.I):
            die(f'{d.name}: post.md says it is scheduled or posted already')
        caption = text.split('## Caption', 1)[1].strip() if '## Caption' in text else ''
        q['reels'].append(dict(id=d.name, at=at.isoformat(timespec='minutes'), video=str(videos[0]), cover=str(covers[0]), post=str(post), caption=caption, state='waiting'))
        at += dt.timedelta(days=a.every)
    save(q)
    show(q)


def problems(q):
    bad, now, seen = [], dt.datetime.now(), {}
    for r in q['reels']:
        n = r['id']
        for k in ('video', 'cover'):
            if not Path(r[k]).exists():
                bad.append(f'{n}: {k} file is missing')
        if not r['caption'] or 'TODO' in r['caption']:
            bad.append(f'{n}: caption is empty or has a TODO')
        elif len(r['caption']) > 2200:
            bad.append(f"{n}: caption has {len(r['caption'])} characters, the limit is 2200")
        if r['state'] == 'waiting' and when(r) < now + dt.timedelta(minutes=30):
            bad.append(f"{n}: {r['at']} is in the past or less than 30 minutes away")
        for key, what in ((r['at'], 'time'), (first_line(r) if r['caption'] else n, 'first caption line')):
            if (what, key) in seen:
                bad.append(f'{n}: same {what} as {seen[what, key]}')
            seen[what, key] = n
    return bad


def check(a):
    q = load()
    bad = problems(q)
    print('\n'.join(bad) or f"{len(q['reels'])} reels, no problems")
    far = [r['id'] for r in q['reels'] if when(r) > dt.datetime.now() + dt.timedelta(days=28)]
    if far:
        print('note: more than 28 days away, Meta may refuse the date:', ', '.join(far))
    if bad:
        sys.exit(1)


def seconds(f):
    return float(subprocess.check_output(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', str(f)]))


def shrink(a):
    q = load()
    Path('upload').mkdir(exist_ok=True)
    for r in q['reels']:
        out, src = upload_path(r), Path(r['video'])
        if out.exists() or r['state'] == 'scheduled':
            continue
        if src.stat().st_size < LIMIT:
            out.write_bytes(src.read_bytes())
            print(r['id'], 'small already, copied', flush=True)
            continue
        d = seconds(src)
        rate = int(9.3 * 8000 / d - 128)
        if rate < 500:
            die(f"{r['id']}: {d:.0f} seconds is too long for a good copy under 10 MB; upload the original by hand")
        part = out.with_suffix('.part.mp4')
        with tempfile.TemporaryDirectory() as t:
            enc = ['nice', '-n', '12', 'ffmpeg', '-v', 'error', '-y', '-i', str(src), '-c:v', 'libx264', '-preset', 'medium', '-threads', '4', '-b:v', f'{rate}k', '-passlogfile', f'{t}/pass']
            subprocess.run(enc + ['-pass', '1', '-an', '-f', 'null', '/dev/null'], check=True)
            subprocess.run(enc + ['-pass', '2', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '128k', '-movflags', '+faststart', str(part)], check=True)
        if abs(seconds(part) - d) > .15 or part.stat().st_size >= LIMIT:
            die(f"{r['id']}: the copy has a wrong length or size, see {part}")
        part.rename(out)
        print(r['id'], f'{d:.0f}s', f'{out.stat().st_size / 1e6:.1f} MB', flush=True)
    print('all copies ready')


def show(q):
    for r in sorted(q['reels'], key=when):
        print(f"{when(r):%a %d %b %Y %H:%M}  {r['state']:9}  {'copy' if upload_path(r).exists() else '-':4}  {r['id']}  {first_line(r)[:60] if r['caption'] else 'NO CAPTION'}")


def steps(a):
    q = load()
    r = find(q, a.id)
    if r['state'] == 'scheduled':
        die(f"{r['id']} is scheduled already")
    bad = [b for b in problems(q) if b.startswith(r['id'] + ':')]
    if bad:
        die('; '.join(bad))
    up, t, tab = upload_path(r), when(r), a.tab
    if not up.exists() or up.stat().st_size >= LIMIT:
        die('no upload copy; run shrink first')
    J = lambda s: json.dumps(s, ensure_ascii=False)
    js = lambda s: dict(name='javascript_tool', input=dict(action='javascript_exec', tabId=tab, text=s))
    pc = lambda **k: dict(name='computer', input=dict(tabId=tab, **k))
    pick = dict(name='find', input=dict(tabId=tab, query='reel file input'))
    url = f"https://business.facebook.com/latest/reels_composer/?asset_id={q['asset_id']}&business_id={q['business_id']}"
    day = f'{t:%d/%m/%Y}' if q['date_order'] == 'dmy' else f'{t:%m/%d/%Y}'
    order = J('dd/mm' if q['date_order'] == 'dmy' else 'mm/dd')
    select_all = 'cmd+a' if sys.platform == 'darwin' else 'ctrl+a'
    name, line = J(up.name), J(first_line(r)[:40])
    goal = f'{t.year},{t.month},{t.day},{t.hour},{t.minute}'
    batch = lambda title, acts: print(f"\n### {title}\nbrowser_batch\n{json.dumps(dict(actions=acts), ensure_ascii=False)}")
    upload = lambda f: print(f"\n### Upload\nfile_upload, with the ref that `find` gave for \"reel file input\"\n{J(dict(tabId=tab, ref='REF', paths=[str(Path(f).resolve())]))}")
    print(f"{r['id']}  {t:%a %d %b %Y %H:%M}  on {q['account']}")
    batch('1. Open the form and set the target', [
        dict(name='navigate', input=dict(tabId=tab, url=url)), pc(action='wait', duration=5),
        js((HERE / 'composer.js').read_text() + f"\nawait RS.open({J(q['account'])})"), pick])
    upload(up)
    batch('2. Wait for the video, type the caption, open the cover picker', [
        js(f'await RS.uploaded({name})'), js(f'await RS.uploaded({name})'), js(f'await RS.uploaded({name}, true); RS.caption()'),
        # the last space closes the hashtag list, which would cover the form
        pc(action='type', text=r['caption'] + ' '), js('await RS.pickCover()'), pick])
    upload(r['cover'])
    batch('3. Set date and time, check everything, schedule', [
        js(f'await RS.toSchedule({line}, {order})'),
        pc(action='key', text=select_all), pc(action='type', text=day), pc(action='key', text='Return'),
        js("await RS.field('hours')"), pc(action='type', text=f'{t:%H}'),
        js("await RS.field('minutes')"), pc(action='type', text=f'{t:%M}'),
        js(f"await RS.schedule({J(q['account'])}, {line}, [{goal}])")])
    print(f"\nWhen step 3 returns \"Your reel is scheduled\" with the right date: done {r['id']}")


def done(a):
    q = load()
    r = find(q, a.id)
    r['state'] = 'scheduled'
    save(q)
    p = Path(r['post'])
    s, n = re.subn(r'^Status:.*$', f"Status: scheduled in Meta Business Suite for {when(r):%d %B %Y, %H:%M} on {q['account']}.", p.read_text(), count=1, flags=re.M)
    if n:
        p.write_text(s)
    left = [x['id'] for x in sorted(q['reels'], key=when) if x['state'] == 'waiting']
    print(f"{r['id']} recorded; {len(left)} left", f'; next: {left[0]}' if left else '')


def audit(a):
    """Input lines look like `25 Jan 2027|First words of the caption`."""
    q, got = load(), []
    for l in Path(a.file).read_text().splitlines():
        m = re.match(r'\s*(\d{1,2} \w{3,9} \d{4})\s*\|\s*(.+)', l)
        if m:
            got.append((dt.datetime.strptime(' '.join(w[:3] if i == 1 else w for i, w in enumerate(m[1].split())), '%d %b %Y').date(), m[2].strip()))
    if not got:
        die('no lines of the form `25 Jan 2027|caption start`')
    bad = 0
    for r in sorted(q['reels'], key=when):
        hits = [d for d, c in got if first_line(r).startswith(c)]
        want = 1 if r['state'] == 'scheduled' else 0
        if len(hits) != want or (want and hits[0] != when(r).date()):
            bad += 1
            print(f"{r['id']}: queue says {r['state']} {when(r):%d %b %Y}, Meta shows {', '.join(f'{d:%d %b %Y}' for d in hits) or 'nothing'}")
    print(f"{len(got)} lines read, {bad} differences")
    if bad:
        sys.exit(1)


def main():
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    s = p.add_subparsers(dest='cmd', required=True)
    x = s.add_parser('init')
    x.add_argument('--account', required=True)
    x.add_argument('--asset-id', required=True)
    x.add_argument('--business-id', required=True)
    x.add_argument('--date-order', choices=['dmy', 'mdy'], default='dmy')
    x = s.add_parser('add')
    x.add_argument('folders', nargs='+')
    x.add_argument('--start', required=True)
    x.add_argument('--time', required=True)
    x.add_argument('--every', type=int, default=1)
    for c in ('check', 'shrink', 'list'):
        s.add_parser(c)
    x = s.add_parser('steps')
    x.add_argument('id')
    x.add_argument('--tab', type=int, required=True)
    s.add_parser('done').add_argument('id')
    s.add_parser('audit').add_argument('file')
    a = p.parse_args()
    {'init': init, 'add': add, 'check': check, 'shrink': shrink, 'list': lambda a: show(load()), 'steps': steps, 'done': done, 'audit': audit}[a.cmd](a)


if __name__ == '__main__':
    main()
