"""Token and time report per user request, read from a Claude Code session log.
Usage: python3 usage.py <session.jsonl> [how many recent requests]"""
import json,re,sys
from datetime import datetime
P=sys.argv[1];N=int(sys.argv[2]) if len(sys.argv)>2 else 8
ts=lambda s:datetime.fromisoformat(s.replace('Z','+00:00'))
turns=[];seen={}
for l in open(P):
    try:d=json.loads(l)
    except ValueError:continue
    m=d.get('message')
    if not isinstance(m,dict) or not d.get('timestamp') or d.get('isSidechain'):continue
    t=ts(d['timestamp'])
    if d['type']=='user' and not d.get('isMeta') and not d.get('isCompactSummary'):
        c=m.get('content');tx=c if isinstance(c,str) else ' '.join(b.get('text','') for b in c if b.get('type')=='text')
        res=not isinstance(c,str) and any(b.get('type')=='tool_result' for b in c)
        if '<task-notification>' in tx:continue
        tx=re.sub(r'<(ide_\w+|system-reminder)>.*?</\1>','',tx,flags=re.S)
        cm=re.search(r'<command-name>(.*?)</command-name>',tx);ca=re.search(r'<command-args>(.*?)</command-args>',tx,re.S)
        if cm:tx=cm.group(1)+' '+(ca.group(1) if ca else '')
        tx=re.sub(r'</?pasted_content[^>]*>','',tx).strip()
        if tx and not res and not tx.startswith('<') and not tx.startswith('['):
            turns.append(dict(q=tx[:60].replace('\n',' '),a=t,z=t,m={}))
    if turns:
        if d['type']=='assistant':turns[-1]['z']=max(turns[-1]['z'],t)
        if m.get('usage') and m.get('id'):turns[-1]['m'][m['id']]=m['usage']  # one reply is logged several times: keep last
print(f"{'min':>5} {'calls':>5} {'fresh in':>9} {'cache write':>11} {'cache read':>11} {'output':>8}  request")
for x in turns[-N:]:
    s=lambda k:sum(u.get(k) or 0 for u in x['m'].values())
    print(f"{(x['z']-x['a']).total_seconds()/60:5.1f} {len(x['m']):5} {s('input_tokens'):9,} {s('cache_creation_input_tokens'):11,} {s('cache_read_input_tokens'):11,} {s('output_tokens'):8,}  {x['a']:%H:%M} {x['q']}")
