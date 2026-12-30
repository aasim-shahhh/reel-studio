#!/usr/bin/env python3
"""Animated reel tool. Run inside an episode's work folder (except `new`).
  reel.py init                            make accounts/ in the current folder
  reel.py link [--status|--env|--remove]  link the ElevenLabs key, or test it
  reel.py new <fyremaps|accym|cloudwink>            list past reels and top views, make nothing
  reel.py new <fyremaps|accym|cloudwink> <slug>     the same list, then make the next episode folder
  reel.py voice                           make voices, print word numbers
  reel.py test                            build, check and snap in one go, one picture sheet
  reel.py build                           mix sound, build the scene, check code
  reel.py check                           transcribe the mix and compare with the script
  reel.py snap [t,t,... | e3:5,h2:0,...]  picture sheets (no list = one frame per line)
  reel.py render                          final video, cover, contact sheet, quality checks, post.md draft, usage
  reel.py usage                           tokens and minutes of this chat, per request"""
import sys,os,re,csv,json,base64,subprocess,wave,difflib,shutil,glob,time,hashlib
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
SK=Path(__file__).resolve().parent;sys.path.insert(0,str(SK));import elevenlabs
TP=SK/'template'
def root():
    # the project that holds accounts/ and .env: $REEL_HOME, else a parent of the current folder, else the project this skill sits in
    if os.environ.get('REEL_HOME'):return Path(os.environ['REEL_HOME']).expanduser().resolve()
    for p in (Path.cwd(),*Path.cwd().parents,SK.parents[2]):
        if (p/'accounts').is_dir():return p
    return None
ROOT=root()
_hf=Path.home()/'.claude/skills/hyperframes/scripts/plugin-cli.mjs'
HF=['node',str(_hf)] if _hf.exists() else ['npx','--yes','hyperframes@0.10.79']
PAGE={'fyremaps':('fyremaps','maps-explained'),'accym':('accym.pov','hardware-explained'),'cloudwink':('cloudwink.pro','cloud-explained')}
VOICE={'h':'d4HKSPfcNWZBCEvLxipW','e':'nwj0s2LU9bDWRKND5yzA'} # human = Krish, buddy = Bunty
SR=44100
def die(m):print('STOP:',m);sys.exit(1)
def init():
    (Path.cwd()/'accounts').mkdir(exist_ok=True);g=Path.cwd()/'.gitignore'
    if not g.exists():g.write_text('.env\n')
    print('project ready:',Path.cwd(),'' if elevenlabs.find(Path.cwd())[0] else '\nnext, link ElevenLabs: reel.py link')
def ep():
    if not os.path.exists('episode.json'):die('no episode.json here; cd into the episode work folder')
    return json.load(open('episode.json'))
def curl(path,args,tmo=80):
    k,where=elevenlabs.find(ROOT)
    if not k:die('ElevenLabs is not linked. Run: reel.py link')
    d=elevenlabs.request(path,args,k,tmo)
    if isinstance(d.get('detail'),dict) and re.search('invalid_api_key|missing_permissions',str(d['detail'])):die(f"ElevenLabs refused the key from {where}: {elevenlabs.reason(d)}. Run: reel.py link")
    return d
def link(*a):elevenlabs.link(ROOT,{'human':VOICE['h'],'buddy':VOICE['e']},*a)
def past(base):
    print('Already covered:')
    for p in sorted(base.iterdir()):
        if not re.match(r'\d\d-',p.name):continue
        f=p/'work/episode.json';t=json.load(open(f)).get('title','') if f.exists() else ''
        print(' ',p.name+(f': {t}' if t else ''))
    f=base/'stats.csv'
    if not f.exists():return
    top={}
    for q in csv.DictReader(open(f)):
        if (q['views'] or '').isdigit() and int(q['views'])>=top.get(q['shortcode'],(0,))[0]:top[q['shortcode']]=(int(q['views']),q['reel'],q['read_at_pkt'][:10])
    print('Top views in stats.csv (views, reel, date read):')
    for v in sorted(top.values(),reverse=True)[:5]:print(' ',*v,sep='  ')
def new(show,slug=None):
    if show not in PAGE:die('page must be fyremaps, accym or cloudwink')
    base=ROOT/'accounts'/PAGE[show][0];base.mkdir(parents=True,exist_ok=True);past(base)
    if not slug:return
    nums=[int(p.name[:2]) for p in base.iterdir() if re.match(r'\d\d-',p.name)]
    eps=[int(x) for f in base.glob(f'*/out/{PAGE[show][1]}-ep*') for x in re.findall(r'-ep(\d+)',f.name)]+[json.load(open(f))['ep'] for f in base.glob('*/work/episode.json')]
    d=base/f'{max(nums+[0])+1:02d}-{slug}';w=d/'work';(w/'x').mkdir(parents=True);(d/'out').mkdir()
    shutil.copytree(TP/'assets',w/'assets')
    for f in('index.html','hyperframes.json','meta.json','package.json'):shutil.copy(TP/f,w/f)
    if (base/'logo.png').exists():shutil.copy(base/'logo.png',w/'assets/logo.png')
    e=dict(show=show,ep=max(eps+[0])+1,title='',lines=[],sfx=[],quiet=[]);json.dump(e,open(w/'episode.json','w'),indent=1)
    print(w,'\nepisode',e['ep'])
def pages(words,cap=28):
    out=[];sent=[]
    def split(s):
        L=lambda a,b:len(' '.join(s[a:b]));best=None
        for n in range(1,len(s)+1):
            memo={}
            def f(i,k):
                if k==1:return(L(i,len(s)),[len(s)-i])
                if(i,k) in memo:return memo[i,k]
                r=min(((max(L(i,j),f(j,k-1)[0])-(3 if s[j-1][-1]==',' else 0),[j-i]+f(j,k-1)[1]) for j in range(i+1,len(s)-k+2)),key=lambda q:q[0]);memo[i,k]=r;return r
            best=f(0,n)[1];i=0;ok=True
            for q in best:ok&=L(i,i+q)<=cap or q==1;i+=q
            if ok:return best
        return best
    for w in words:
        sent.append(w)
        if w[-1] in '.?!':out+=split(sent);sent=[]
    if sent:out+=split(sent)
    return out
def voice():
    import numpy as np
    E=ep();say={'Fire':'Fyre',**E.get('say',{})} if E['show']=='fyremaps' else E.get('say',{})
    ids=[l['id'] for l in E['lines']]
    if len(set(ids))!=len(ids) or any(i[0] not in 'he' for i in ids):die('line ids must be unique and start with h or e')
    def gen(l):
        n=l['id'];st=l.get('stability',1 if n[0]=='e' else .5);key=hashlib.md5(json.dumps([l['say'],st,VOICE[n[0]]]).encode()).hexdigest()
        if os.path.exists(n+'.json') and json.load(open(n+'.json')).get('key')==key:return None
        r=curl(f"text-to-speech/{VOICE[n[0]]}/with-timestamps?output_format=mp3_44100_128",['-H','Content-Type: application/json','--data-binary',json.dumps({'text':l['say'],'model_id':'eleven_v4','voice_settings':{'stability':st,'similarity_boost':.8}})])
        if 'audio_base64' not in r:return f'{n}: {str(r)[:200]}'
        open(n+'.mp3','wb').write(base64.b64decode(r['audio_base64']));json.dump({'key':key,**r['alignment']},open(n+'.json','w'))
    with ThreadPoolExecutor(3) as x:bad=[b for b in x.map(gen,E['lines']) if b]
    if bad:die('voice failed\n'+'\n'.join(bad))
    tot=0;strip=lambda w:re.sub(r'[^\w]+$','',w)
    for l in E['lines']:
        n=l['id'];sp=l.get('speed',1.06)
        y=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',n+'.mp3','-af',f'atempo={sp},loudnorm=I=-16:TP=-2,aresample=44100','-ac','1','-f','f32le','-'],capture_output=True).stdout,np.float32)
        e=np.array([np.sqrt((y[i:i+441]**2).mean()) for i in range(0,len(y)-441,441)]);h=np.where(e>.012)[0];a0=max(0,h[0]*.01-.04);b0=min(len(y)/SR,h[-1]*.01+.1)
        y=y[int(a0*SR):int(b0*SR)].copy();y[-800:]*=np.linspace(1,0,800)
        w=wave.open(n+'.wav','wb');w.setnchannels(1);w.setsampwidth(2);w.setframerate(SR);w.writeframes((np.clip(y,-1,1)*32767).astype(np.int16).tobytes());w.close()
        al=json.load(open(n+'.json'));W=[];cur=None;tag=False
        for ch,p,q in zip(al['characters'],al['character_start_times_seconds'],al['character_end_times_seconds']):
            if ch=='[':tag=True
            if tag or ch==' ':cur=None;tag=tag and ch!=']';continue
            if cur is None:cur=['',float(max(0,p/sp-a0)),float(q/sp-a0)];W.append(cur)
            cur[0]+=ch;cur[2]=float(q/sp-a0)
        for spoken,shown in say.items():
            k=spoken.split();i=0
            while i<=len(W)-len(k):
                if [strip(q[0]) for q in W[i:i+len(k)]]==k:W[i:i+len(k)]=[[shown+W[i+len(k)-1][0][len(k[-1]):],W[i][1],W[i+len(k)-1][2]]]
                i+=1
        json.dump(W,open(n+'.words.json','w'));tot+=len(y)/SR
        print(f"{n} {len(y)/SR:.1f}s ",' '.join(f'{i}:{q[0]}' for i,q in enumerate(W)))
    print(f'speech {tot:.1f}s, voice characters {sum(len(l["say"]) for l in E["lines"])}')
def mix(E):
    import numpy as np
    order=[(l['id'],l.get('gap',.15)) for l in E['lines']]
    def load(f,ss=0):return np.frombuffer(subprocess.run(['ffmpeg','-v','error','-ss',str(ss),'-i',str(f),'-ac','1','-ar',str(SR),'-f','f32le','-'],capture_output=True).stdout,np.float32).copy()
    t=0;AT={};A={n:load(n+'.wav') for n,_ in order}
    for n,g in order:t+=g;AT[n]=t;t+=len(A[n])/SR
    DUR=round((t+3.0)*30)/30;N=int(DUR*SR);voice=np.zeros(N,np.float32);env={'e':np.zeros(N),'h':np.zeros(N)};lines=[]
    for n,_ in order:
        x=A[n];i=int(AT[n]*SR);voice[i:i+len(x)]+=x;env[n[0]][i:i+len(x)]+=np.abs(x);w=json.load(open(n+'.words.json'))
        lines.append(dict(id=n,start=AT[n],end=AT[n]+len(x)/SR,pages=pages([q[0] for q in w]),words=[[q[0],round(AT[n]+q[1],3),round(AT[n]+q[2],3)] for q in w]))
    W={l['id']:[w[1] for w in l['words']] for l in lines};F=round(DUR*30)
    def fr(e):
        o=np.array([np.sqrt(np.mean(e[int(k/30*SR):max(int(k/30*SR)+1,int((k+1)/30*SR))]**2)) for k in range(F)]);return(o/np.percentile(o[o>.005],90)).clip(0,1).round(3).tolist()
    fx=np.zeros(N,np.float32);rng=np.random.default_rng(4)
    def add(t,s,g):i=max(0,int(t*SR));s=s[:max(0,N-i)];fx[i:i+len(s)]+=s*g
    def pop(f=420,d=.09):t=np.arange(int(d*SR))/SR;return np.sin(2*np.pi*(f*t+f*1.2*t*t/d/2))*np.exp(-t*45)*np.minimum(1,t*900)
    def whoosh(d=.4):n=np.convolve(rng.standard_normal(int(d*SR)),np.ones(24)/24,'same');n-=np.convolve(n,np.ones(200)/200,'same');return n*np.sin(np.pi*np.linspace(0,1,len(n)))**2*2.2
    def ding():t=np.arange(int(.5*SR))/SR;return(np.sin(2*np.pi*880*t)+.6*np.sin(2*np.pi*1320*t)*(t>.08))*np.exp(-t*9)*np.minimum(1,t*600)
    KIND={'pop':lambda t:add(t-.07,pop(480),.17),'high':lambda t:add(t-.07,pop(640),.17),'thud':lambda t:add(t,pop(170,.3),.3),'ding':lambda t:add(t-.08,ding(),.08),'click':lambda t:add(t,pop(900,.03),.14),'whoosh':lambda t:add(t-.1,whoosh(),.15),'type':lambda t:[add(t+q*.09,pop(900,.03),.12) for q in range(5)],'run':lambda t:[add(t+q*.09,pop(320+q*30,.05),.09) for q in range(8)]}
    for id,i,k in E.get('sfx',[]):
        if k not in KIND:die(f'unknown sound {k}; use {", ".join(KIND)}')
        if id not in W or i>=len(W[id]):die(f'sound on missing word {id}:{i}')
        KIND[k](AT[id] if i<0 else W[id][i])
    last=order[-1][0];add(AT[last]+len(A[last])/SR+.9,pop(360,.14),.22)
    rain=rng.standard_normal(N);rain=np.convolve(rain,np.ones(5)/5,'same');rain-=np.convolve(rain,np.ones(60)/60,'same')
    f=next((p for p in(ROOT/'accounts'/PAGE[E['show']][0]/'music.mp3',ROOT/'music.mp3') if p.exists()),None);m=load(f) if f else np.zeros(0,np.float32)
    if len(m)>SR:
        if len(m)>34*SR:m=m[10*SR:int(33.1*SR)] # a steady part from the middle, looped
        xf=int(.03*SR);m[:xf]*=np.linspace(0,1,xf);m[-xf:]*=np.linspace(1,0,xf);m=np.tile(m,N//len(m)+1)[:N];m[-int(1.2*SR):]*=np.linspace(1,0,int(1.2*SR))
    else:m=np.zeros(N,np.float32);print('no music.mp3 in the project, so this reel has voices and sounds only')
    act=np.convolve((env['e']+env['h']>.01).astype(float)[::441],np.ones(35)/35,'same');duck=np.interp(np.arange(N),np.arange(len(act))*441,1-.45*np.clip(act*1.5,0,1));tt=np.arange(N)/SR
    for id in E.get('quiet',[]):p,q=AT[id]-.2,AT[id]+len(A[id])/SR+(.6 if id==last else .1);duck=duck*(1-.85*np.clip((tt-p)/.15,0,1)*np.clip((q-tt)/.15,0,1))
    out=voice+fx+m*.2*duck+rain*.012
    w=wave.open('x/raw.wav','wb');w.setnchannels(1);w.setsampwidth(2);w.setframerate(SR);w.writeframes((out/max(1,abs(out).max())*32767).astype(np.int16).tobytes());w.close()
    subprocess.run('ffmpeg -v error -y -i x/raw.wav -af loudnorm=I=-15:TP=-1.5:LRA=11,volume=1.2dB,alimiter=limit=0.84:level=false -ar 48000 -ac 2 assets/mix.wav',shell=True,check=True)
    D=dict(show=E['show'],ep=E['ep'],dur=DUR,lines=lines,env=fr(env['e']),hum=fr(env['h']));open('assets/data.js','w').write('window.D='+json.dumps(D))
    s=open('index.html').read();s=re.sub(r'data-duration="[\d.]+"',f'data-duration="{DUR:.4f}"',s);s=re.sub(r'<title>.*?</title>',lambda _:f"<title>{E['title']}</title>",s);open('index.html','w').write(s)
    return D
def data():s=open('assets/data.js').read();return json.loads(s[s.index('{'):])
def build():
    E=ep();D=mix(E);W={l['id']:len(l['words']) for l in D['lines']};src=open('episode.js').read()
    code=re.sub(r'//[^\n]*','',src)
    for id,i in re.findall(r"\b(?:wt|pop|fade|glide|said)\('(\w+)',(-?\d+)",code):
        if id not in W or int(i)>=W[id]:die(f'episode.js uses missing word {id}:{i}')
    for id in re.findall(r"\b(?:S|AFT)\('(\w+)'\)",code):
        if id not in W:die(f'episode.js uses missing line {id}')
    open('scene.js','w').write((TP/'engine.js').read_text().replace('/*EPISODE*/','\n'+src+'\n'));shutil.copy('scene.js','x/s.mjs')
    r=subprocess.run(['node','--check','x/s.mjs'],capture_output=True,text=True)
    if r.returncode:die('code error (line minus the engine offset)\n'+r.stderr[:900])
    print(f"built, {D['dur']:.1f}s, {sum(W.values())} words;",' '.join(f"{l['id']}@{l['start']:.1f}" for l in D['lines']))
def check():
    subprocess.run('ffmpeg -v error -y -i assets/mix.wav -ac 1 -b:a 96k x/check.mp3',shell=True,check=True)
    for k in range(2):
        d=curl('speech-to-text',['-F','model_id=scribe_v1','-F','diarize=true','-F','num_speakers=2','-F','timestamps_granularity=word','-F','file=@x/check.mp3'],50)
        if 'words' in d:break
    else:die('transcriber: '+str(d)[:200])
    n=lambda s:re.sub(r"[^a-z0-9']",'',s.lower().replace('fyre','fire'));W=[w for w in d['words'] if w['type']=='word']
    P=[(n(w[0]),w[1],l['id']) for l in data()['lines'] for w in l['words']];A=[p[0] for p in P];B=[n(w['text']) for w in W];hit=0;who={};late=[]
    for op,a,b,c,e in difflib.SequenceMatcher(None,A,B,autojunk=False).get_opcodes():
        if op!='equal':print('  differs at',P[min(a,len(P)-1)][2],A[a:b],'heard',B[c:e]);continue
        for i in range(b-a):
            hit+=1;k=(P[a+i][2][0],W[c+i]['speaker_id']);who[k]=who.get(k,0)+1;x=W[c+i]['start']-P[a+i][1]
            if abs(x)>.25:late.append((A[a+i],round(x,2)))
    print(f'{hit}/{len(A)} words match; speakers',{f'{a}={b}':v for(a,b),v in who.items()},'; out of sync:',late or 'none')
def sheet(files,cols,out,w):
    from PIL import Image
    h=w*16//9;s=Image.new('RGB',(cols*w,-(-len(files)//cols)*h))
    for i,p in enumerate(files):s.paste(Image.open(p).convert('RGB').resize((w,h)),(i%cols*w,i//cols*h))
    s.save(out,quality=90)
def snap(arg=None):
    D=data();W={l['id']:l for l in D['lines']}
    def tm(x):
        if ':' in x:id,i=x.split(':');return W[id]['words'][int(i)][1]+.2
        return float(x)
    T=[tm(x) for x in arg.split(',')] if arg else [l['words'][int(len(l['words'])*.7)][1]+.15 for l in D['lines']]+[D['dur']-.8]
    T=sorted(set(round(t,2) for t in T));half=[T] if len(T)<=6 else [T[:len(T)//2],T[len(T)//2:]]
    def go(q):
        k,ts=q;d=f'x/snap{k}';shutil.rmtree(d,ignore_errors=True)
        r=subprocess.run(HF+['snapshot','-o',d,'--no-end','--at',','.join(map(str,ts))],capture_output=True,text=True)
        f=sorted(glob.glob(d+'/frame*.png'));msg=[l for l in(r.stdout+r.stderr).split('\n') if re.search('error|fail',l,re.I)][:5]
        if len(f)!=len(ts):msg.append(f'STOP: {len(f)} of {len(ts)} frames made for {ts}')
        return f,msg
    with ThreadPoolExecutor(2) as x:R=list(x.map(go,enumerate(half)))
    F=[p for f,_ in R for p in f]
    if F:sheet(F,min(6,len(F)),'x/sheet.jpg',260);print(os.path.abspath('x/sheet.jpg'),f'({len(F)} frames: {T})')
    for _,m in R:
        for l in m:print(' ',l)
def test():
    build()
    with ThreadPoolExecutor(1) as x:
        c=x.submit(check);snap();c.result()
def post(E):
    f=Path('../post.md')
    if f.exists():print('post.md exists, left as it is');return
    c=E.get('caption','').strip()
    series={'accym':'HARDWARE, EXPLAINED','fyremaps':'MAPS, EXPLAINED','cloudwink':'CLOUD, EXPLAINED'}[E['show']]
    f.write_text(f"# {Path.cwd().parent.name[:2]}: {E['title']} ({series}, EP {E['ep']})\n\nPurpose: {E.get('purpose') or 'TODO'}\n\nStatus: rendered, waiting for approval. Not posted.\n\n## Caption\n\n{c or 'TODO'}\n")
    print(f.resolve(),'' if c and E.get('purpose') else '(fill in the TODO parts)')
def render():
    E=ep();o=f"../out/{PAGE[E['show']][1]}-ep{E['ep']}.mp4";t=time.time()
    r=subprocess.run(HF+['render','-o',o,'--fps','30','--quality','high'],capture_output=True,text=True)
    if r.returncode or not os.path.exists(o):die('render failed\n'+(r.stdout+r.stderr)[-1200:])
    print(f'rendered in {time.time()-t:.0f}s');cov=f"../out/cover-ep{E['ep']}.png";dur=data()['dur']
    P=[subprocess.Popen(c,stdout=subprocess.PIPE,stderr=subprocess.STDOUT,text=True) for c in(
        ['ffmpeg','-hide_banner','-i',o,'-vf','scale=270:-1,blackdetect=d=0.03,freezedetect=n=0.0005:d=0.5','-af','ebur128=peak=true','-f','null','-'],
        ['ffmpeg','-v','error','-y','-i',o,'-vf',f'fps=16/{dur:.2f},scale=250:-1,tile=8x2','-frames:v','1','x/final.jpg'],
        ['ffmpeg','-v','error','-y','-ss',str(E.get('cover',1.9)),'-i',o,'-frames:v','1',cov])]
    L=P[0].communicate()[0].split('\n');[p.wait() for p in P[1:]]
    print('\n'.join(l.strip() for l in L if re.search(r'black_start|freeze_start|^ +(I|Peak):|Duration',l)));print('black or frozen frames:',any(re.search('black_start|freeze_start',l) for l in L))
    print(os.path.abspath(o),f'{os.path.getsize(o)/1e6:.0f} MB\n{os.path.abspath(cov)}\n{os.path.abspath("x/final.jpg")}')
    post(E)
    try:usage()
    except Exception as e:print('usage not available:',e)
def usage():
    # this chat's own log, whatever project it runs in; else the newest log of this project
    R=Path.home()/'.claude/projects';s=os.environ.get('CLAUDE_CODE_SESSION_ID')
    L=(list(R.glob(f'*/{s}.jsonl')) if s else []) or list((R/re.sub(r'[^A-Za-z0-9]','-',str(ROOT))).glob('*.jsonl'))
    f=max(L,key=os.path.getmtime);subprocess.run([sys.executable,str(SK/'usage.py'),str(f),'8'])
C=dict(init=init,link=link,new=new,test=test,voice=voice,build=build,check=check,snap=snap,render=render,usage=usage)
if __name__=='__main__':
    if len(sys.argv)<2 or sys.argv[1] not in C:print(__doc__);sys.exit(1)
    if ROOT is None and sys.argv[1] not in('init','link'):die('no project found: run `reel.py init` in a new folder, or set REEL_HOME to the folder that holds accounts/')
    C[sys.argv[1]](*sys.argv[2:])
