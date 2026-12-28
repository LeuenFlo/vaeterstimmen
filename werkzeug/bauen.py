# Baut die Daten der Webseite. Aufruf: python3 bauen.py
import re,os,json,collections,shutil,subprocess
# Vorher holen:  git clone https://github.com/nico-ht/kirchenvaeter-werke quellen/vaeter
#                git clone https://github.com/LogosBible/SBLGNT quellen/sblgnt
W=os.path.dirname(os.path.abspath(__file__))+'/';os.chdir(W);OUT=W+'../docs/'
R='quellen/vaeter/werke'
NT='Mt Mk Lk Joh Apg Röm 1Kor 2Kor Gal Eph Phil Kol 1Thess 2Thess 1Tim 2Tim Tit Phlm Hebr Jak 1Petr 2Petr 1Joh 2Joh 3Joh Jud Offb'.split()
ENG='matthew mark luke john acts romans 1corinthians 2corinthians galatians ephesians philippians colossians 1thessalonians 2thessalonians 1timothy 2timothy titus philemon hebrews james 1peter 2peter 1john 2john 3john jude revelation'.split()
K=json.load(open('kjv.json'));V={}
for b,k in zip(K['books'][39:66],NT): V[k]={c['chapter']:max(v['verse'] for v in c['verses']) for c in b['chapters']}
fn=re.compile(r'^\[\^(bible-[^\]]+)\]:\s*(.+)$',re.M)
one=re.compile(r'^((?:[1-4] ?)?[A-Za-zÄÖÜäöüß]+)\.? (\d+)(?:,(\d+))?$')
allab=collections.Counter();bad=collections.Counter()
def pr(s):
    p=re.split(r'\s*[–-]\s*',s.strip()); a=one.match(p[0])
    if not a: bad[s]+=1; return None
    b=a[1].replace(' ','');c=int(a[2]);v=int(a[3]) if a[3] else None
    c2,v2=c,v
    if len(p)>1:
        z=one.match(p[1])
        if z: c2=int(z[2]);v2=int(z[3]) if z[3] else None
        elif re.match(r'^\d+$',p[1]): v2=int(p[1])
        elif (y:=re.match(r'^(\d+),(\d+)$',p[1])): c2,v2=int(y[1]),int(y[2])
    allab[b]+=1
    return b,c,v or 1,c2,v2 or (V.get(b,{}).get(c2,1))
KOM=[('Mt',r'matthäus|matthaeus|bergpredigt|zu mt|vaterunser'),('Mk','markus'),('Lk','lukas'),('Joh',r'johannesevang|über johannes(?!brief)|zu johannes(?!brief)|kommentar zu johannes'),('Apg','apostelgesch'),('Röm',r'zu römer|über römer|römerbrief'),('1Kor',r'(ersten|1\.) korinth'),('2Kor',r'(zweiten|2\.) korinth'),('Gal','galater'),('Eph','epheser'),('Phil',r'philipper'),('Kol','kolosser'),('1Thess',r'(ersten|1\.) thess'),('2Thess',r'(zweiten|2\.) thess'),('1Tim',r'(ersten|1\.) tim'),('2Tim',r'(zweiten|2\.) tim'),('Tit',r'titus'),('Phlm','philemon'),('Hebr','hebräerbrief|zu hebräer|über hebräer|über die hebräer'),('Jak','jakobusbrief'),('1Petr',r'(ersten|1\.) petrus'),('2Petr',r'(zweiten|2\.) petrus'),('1Joh',r'(ersten|1\.) johannesbrief|1\. johannes'),('Jud','judasbrief'),('Offb','offenbarung des johannes|apokalypse|zur offenbarung|über die offenbarung')]
EV=re.compile('evangelien',re.I)
KT=re.compile(r'kommentar|homilie|predigt|auslegung|traktat|fragment|fragen|erklär|nachträge|scholien|bergpredigt|vaterunser|evangelien|römer|korinth|galat|ephes|philipp|koloss|thess|timoth|titus|philem|hebrä|johannes|matthä|mark|luk|apostelg|offenb',re.I)

A={}
for l in open(W+'autoren.txt',encoding='utf8'):
    n,y,s,d=l.strip().split('|');A[n]=dict(y=int(y),s=s,d=d)
A['Unbekannt']=dict(y=0,s='u',d='Verfasser unbekannt')
NAME='Matthäus|Markus|Lukas|Johannes|Apostelgeschichte|Römer|1. Korinther|2. Korinther|Galater|Epheser|Philipper|Kolosser|1. Thessalonicher|2. Thessalonicher|1. Timotheus|2. Timotheus|Titus|Philemon|Hebräer|Jakobus|1. Petrus|2. Petrus|1. Johannes|2. Johannes|3. Johannes|Judas|Offenbarung'.split('|')
SL=[b.lower().replace('ö','oe') for b in NT]
SBL='Matt Mark Luke John Acts Rom 1Cor 2Cor Gal Eph Phil Col 1Thess 2Thess 1Tim 2Tim Titus Phlm Heb Jas 1Pet 2Pet 1John 2John 3John Jude Rev'.split()
def sents(t):
    o=[0]
    for m in re.finditer(r'[.!?…]["“”‘’»«)]*\s+(?=["„‚»«(]?[A-ZÄÖÜ])',t):
        if re.search(r'(\b[A-Za-z]|\d|\bvgl|\bbzw|\busw|\bSt|\bKap)\.\s*$',t[max(0,m.end()-12):m.end()]):continue
        o.append(m.end())
    return o+[len(t)]
def books(werk):
    w=werk.lower();kb={k for k,q in KOM if re.search(q,w)}
    if EV.search(w):kb|={'Mt','Mk','Lk','Joh'}
    if 'judas' in w and 'brief' not in w:kb.discard('Jud')
    if re.search('leben|akten|taten|brief an',w) and not re.search('kommentar|homili',w):kb=set()
    return kb
CH=collections.defaultdict(list);AU=collections.defaultdict(set);TX=[];nrec=0
for r,d,f in sorted(os.walk(R)):
  for x in sorted(f):
    if x=='README.md' or not x.endswith('.md'):continue
    t=open(f'{r}/{x}',encoding='utf8').read()
    F={a:[z for z in (pr(y) for y in b.split(';')) if z and z[0] in V] for a,b in fn.findall(t)}
    if not any(F.values()):continue
    p=f'{r}/{x}'.split('/')[3:-1];a=p[0];w=p[-1];kb=books(' – '.join(p[1:]))
    ti=re.search(r'^# (.+)$',t,re.M)[1].replace('\\','')
    if ti.startswith(w):ti=ti[len(w):].strip(' –:')
    u=re.search(r'\((https://erste-christen\.de/werke/[^)]+)\)',t);u=u[1] if u else ''
    body=re.split(r'^\[\^[^\]]+\]:',t,flags=re.M)[0];i=body.find('kennzeichnen.');body=body[i+13:] if i>0 else body
    P=[]
    for para in re.split(r'\n\s*\n',body):
        parts=re.split(r'\[\^([^\]]+)\]',para.strip());tx='';rf=[]
        for j,s in enumerate(parts):
            if j%2==0:tx+=re.sub(r'\*+','',re.sub(r'\\(.)',r'\1',s))
            else:rf+=[(len(tx),z) for z in F.get(s,[]) if z[2-1] in V[z[0]] and z[3] in V[z[0]]]
        h=re.match(r'^#+\s*',tx)
        if h:tx=tx[h.end():];rf=[(max(0,q-h.end()),z) for q,z in rf]
        if tx.strip():P.append((tx,rf))
    for q,(tx,rf) in enumerate(P):
        if not rf:continue
        full=tx;k=q+1
        while k<len(P) and not P[k][1] and (kb or len(full)<220) and len(full)+len(P[k][0])<(4500 if kb else 1200):full+='\n\n'+P[k][0];k+=1
        S=sents(full);v={}
        for pos,(b,c1,v1,c2,v2) in rf:
            L=[(b,c,y) for c in range(c1,c2+1) for y in range(v1 if c==c1 else 1,min(v2 if c==c2 else 999,V[b][c])+1)]
            if len(L)>5:continue
            n=min(max(i for i,o in enumerate(S) if o<=max(0,pos-2)),len(S)-2)
            for cy in L:
                e=v.setdefault(cy,[S[n],S[n+1],0,len(L)]);e[2]+=1;e[3]=min(e[3],len(L))
        if not v:continue
        key=a if a!='Unbekannt' else 'Unbekannt: '+w
        nrec+=1;pid=None;per=collections.defaultdict(list)
        for (b,c,y),e in v.items():
            m0,m1=e[0],e[1];s0=m0
            for o in reversed([o for o in S if o<m0]):
                if len(full)-s0>=170 or m0-o>450:break
                s0=o
            z=len(full)
            if z-s0>480:
                z=max(s0+450,min(m1,s0+700));z2=full.rfind(' ',s0+1,z);z=z2 if z2>s0+100 else z
            more=int(s0>0 or z<len(full))
            g=int(b in kb)
            rk=g*1000+min(e[2],4)*20+(30 if e[3]==1 else 0)+min(len(full)-m1,600)//20
            per[(b,c)].append([y,full[s0:z],s0,m0,min(m1,z) if m1>z else m1,more,rk]);AU[key].add((b,c,y))
        if any(l[5] for L in per.values() for l in L):pid=len(TX);TX.append(full)
        for (b,c),L in per.items():CH[(b,c)].append((key,w,ti,u,int(b in kb),pid,L))
miss={k for k in AU if not k.startswith('Unbekannt: ')}-set(A);assert not miss,miss
for d in('d','t','b'):shutil.rmtree(OUT+d,ignore_errors=True);os.makedirs(OUT+d)
def rows(p,L):
    with open(OUT+p,'w',encoding='utf8') as f:f.write('[\n'+',\n'.join(json.dumps(o,ensure_ascii=False,separators=(',',':')) for o in L)+'\n]')
# lange Fassungen in Paketen
lo=0;pak=[];size=0;start=[]
for i,t in enumerate(TX):
    if not pak:start.append(i)
    pak.append(t);size+=len(t)
    if size>260000 or i==len(TX)-1:rows(f't/{len(start)-1}.json',pak);pak=[];size=0
names=sorted(AU,key=lambda k:(-len(AU[k]),k));ix={k:i for i,k in enumerate(names)}
leo=json.load(open('leonberger-na28.json'))['books'][39:]
cnt=collections.defaultdict(int)
for k,s in AU.items():
    for q in s:cnt[q]+=1
BU=[];off=0;chidx={}
for bi,b in enumerate(NT):
    gr=subprocess.run(['git','-C','quellen/sblgnt','show',f'HEAD:data/sblgnt/text/{SBL[bi]}.txt'],capture_output=True,text=True).stdout
    G={}
    for l in gr.splitlines():
        m=re.match(r'\S+ (\d+):(\d+)\t(.+)',l)
        if m:G[(int(m[1]),int(m[2]))]=re.sub('[⸀⸁⸂⸃⸄⸅⟦⟧]','',m[3]).strip()
    L=[];K2=[]
    for c in leo[bi]['chapters']:
        cn=c['chapter'];vs={v['verse']:v['text'].strip() for v in c['verses']}
        for y in range(1,max(max(vs),V[b][cn])+1):L.append(dict(c=cn,v=y,t=vs.get(y,''),g=G.get((cn,y),''),a=cnt[(b,cn,y)]))
        cc=[x['a'] for x in L if x['c']==cn];K2.append([len(cc),round(sum(cc)/len(cc),1)]);chidx[(b,cn)]=off;off+=1
        out=[dict(a=ix[k],w=w,k=ti,u=u,g=g,p=pid,v=v) for k,w,ti,u,g,pid,v in CH[(b,cn)]]
        rows(f'd/{SL[bi]}-{cn}.json',out)
    rows(f'b/{SL[bi]}.json',L);BU.append(dict(n=NAME[bi],k=NT[bi],s=SL[bi],c=K2))
rows('buecher.json',BU)
def slug(s):
    s=s.lower()
    for a_,b_ in(('ä','ae'),('ö','oe'),('ü','ue'),('ß','ss')):s=s.replace(a_,b_)
    return re.sub('[^a-z0-9]+','-',s).strip('-')[:60]
AL=[]
for k in names:
    m=A['Unbekannt'] if k.startswith('Unbekannt: ') else A[k];c=collections.Counter(chidx[(b,cn)] for b,cn,_ in AU[k])
    AL.append(dict(n=k.replace('Unbekannt: ',''),x=int(k.startswith('Unbekannt: ')),s=slug(k),y=m['y'],l=m['s'],d=m['d'],z=len(AU[k]),c=sorted(c.items())))
assert len({a['s'] for a in AL})==len(AL)
rows('autoren.json',AL);json.dump(start,open(OUT+'pakete.json','w'))
allv=[cnt[(b,c,y)] for b in NT for c in V[b] for y in range(1,V[b][c]+1)]
print('Absätze',nrec,'Verse',len(allv),'mit Stimme',sum(x>0 for x in allv),'Schnitt',sum(allv)/len(allv),'max',max(cnt.items(),key=lambda x:x[1]))
print('Autoren',sum(not a['x'] for a in AL),'anonyme Werke',sum(a['x'] for a in AL),'Pakete',len(start))
av=sorted(c[1] for b in BU for c in b['c']);print('Kapitelschnitt Quantile',[av[int(len(av)*q)] for q in(0,.1,.3,.5,.7,.9,.97)],av[-1])
print([(b['n'],round(sum(n*a for n,a in b['c'])/sum(n for n,a in b['c']),1)) for b in BU])
