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
# Kurzer Satz für den Überblick: der erste ganze Satz, der nicht nur den Vers zitiert
def zit(t):
    q=d=0
    for ch in t:
        if ch in '„‚':d+=1
        elif ch in '“‘':d=max(0,d-1)
        elif d:q+=1
    return q/max(1,len(t))
def kurzsatz(t,p,q):
    t=re.sub(r'\s',' ',t);w=t[p:] if q>p else t;L=[x.strip() for x in re.findall(r'[^.!?]+[.!?…]+[“‘"]*',w)] or [w];o=0;g=None
    for x in L:
        b=x.count('„')-x.count('“')
        if o<=0 and not b and zit(x)<.4 and len(x)>45:g=x;break
        o+=b
    g=g or next((x for x in L if len(x)>45),None) or (w if len(w)>45 else t)
    g=re.sub(r'\s+',' ',g);g=re.sub(r'^[ …“‘]+|[ …]+$','',g);g=g[:1].upper()+g[1:]
    if len(g)>150:return re.sub(r'[,;:– -]+$','',g[:g.rfind(' ',0,146)])+' …'
    return g if re.search(r'[.!?“‘"]$',g) else g+' …'
natur=lambda t:[int(x) if x.isdigit() else x.lower() for x in re.split(r'(\d+)',t)]
WK=collections.defaultdict(dict) # Autor -> Werkpfad -> [Sammlung, Werk, erstes Kapitel, Kapiteltitel, Link]
CH=collections.defaultdict(list);AU=collections.defaultdict(set);TX=[];nrec=0
for r,d,f in sorted(os.walk(R)):
  for x in sorted(f):
    if x=='README.md' or not x.endswith('.md'):continue
    t=open(f'{r}/{x}',encoding='utf8').read()
    F={a:[z for z in (pr(y) for y in b.split(';')) if z and z[0] in V] for a,b in fn.findall(t)}
    p=f'{r}/{x}'.split('/')[3:-1];a=p[0];w=p[-1];kb=books(' – '.join(p[1:]))
    ti=re.sub(r'\\(.)',r'\1',re.search(r'^# (.+)$',t,re.M)[1])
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
        if h and tx.strip(': \n')=='Bibelverweise':break
        if tx.strip() and not re.match(r'^[-_* ]{3,}$',tx.strip()):P.append((tx,rf,bool(h)))
    kid=len(TX);TX.append([('# ' if h else '')+re.sub(r'\s+',' ',t_).strip() if h else t_ for t_,_,h in P])
    key=a if a!='Unbekannt' else 'Unbekannt: '+w
    AU[key];W1=WK[key].setdefault('/'.join(p[1:]),[p[1] if len(p)>2 else '',w,kid,[],u.split('#')[0]]);W1[3].append(ti if ti!=w else '')
    for q,(tx,rf,_) in enumerate(P):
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
        nrec+=1;per=collections.defaultdict(list)
        for (b,c,y),e in v.items():
            m0,m1=e[0],e[1];s0=m0
            for o in reversed([o for o in S if o<m0]):
                if len(full)-s0>=170 or m0-o>450:break
                s0=o
            z=len(full)
            if z-s0>480:
                z=max(s0+450,min(m1,s0+700));z2=full.rfind(' ',s0+1,z);z=z2 if z2>s0+100 else z
            g=int(b in kb)
            rk=g*1000+min(e[2],4)*20+(30 if e[3]==1 else 0)+min(len(full)-m1,600)//20
            z0,z1=min(m0,len(tx)),min(m1,len(tx))
            if z1<=z0:z0,z1=0,len(tx)
            per[(b,c)].append([y,z0,z1,rk,kurzsatz(full[s0:z],m0-s0,min(m1,z)-s0)]);AU[key].add((b,c,y))
        for (b,c),L in per.items():CH[(b,c)].append((key,w,ti,u,int(b in kb),kid,q,tx,L,'/'.join(p[1:]),len(W1[3])))
miss={k for k in AU if not k.startswith('Unbekannt: ')}-set(A);assert not miss,miss
for d in('v','k','w','b','a'):shutil.rmtree(OUT+d,ignore_errors=True);os.makedirs(OUT+d)
def rows(p,L):
    with open(OUT+p,'w',encoding='utf8') as f:f.write('[\n'+',\n'.join(json.dumps(o,ensure_ascii=False,separators=(',',':')) for o in L)+'\n]')
# ganze Kapitel der Väter in Paketen
lo=0;pak=[];size=0;start=[]
for i,t in enumerate(TX):
    if not pak:start.append(i)
    assert t is not None;pak.append(t);size+=sum(map(len,t))
    if size>70000 or i==len(TX)-1:rows(f'k/{len(start)-1}.json',pak);pak=[];size=0
names=sorted(AU,key=lambda k:(-len(AU[k]),k));ix={k:i for i,k in enumerate(names)}
# Werke je Autor in natürlicher Reihenfolge, Sammlungen beisammen
WNR={};WL={}
for k,m in WK.items():
    L=sorted(m.items(),key=lambda e:(natur(e[1][0] or e[1][1]),natur(e[1][1])));WL[k]=[e[1] for e in L]
    for i,(pf,_) in enumerate(L):WNR[(k,pf)]=i+1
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
        if m:G[(int(m[1]),int(m[2]))]=re.sub('[⸀⸁⸂⸃⸄⸅⟦⟧][0-9]?','',m[3]).strip()
    L=[];K2=[]
    for c in leo[bi]['chapters']:
        cn=c['chapter'];vs={v['verse']:v['text'].strip() for v in c['verses']}
        for y in range(1,max(max(vs),V[b][cn])+1):L.append(dict(c=cn,v=y,t=vs.get(y,''),g=G.get((cn,y),''),a=cnt[(b,cn,y)]))
        cc=[x['a'] for x in L if x['c']==cn];K2.append([len(cc),round(sum(cc)/len(cc),1)]);chidx[(b,cn)]=off;off+=1
        best={}
        for k,_,_,_,_,_,_,_,v,_,_ in CH[(b,cn)]:
            for x in v:
                if (k,x[0]) not in best or x[3]>best[(k,x[0])][3]:best[(k,x[0])]=x
        # Stelle: [Vers, Anfang, Ende im Absatz, Rang, kurzer Satz nur bei der wichtigsten Stelle eines Autors]
        out=[dict(a=ix[k],w=w,**({'k':ti} if ti and ti!=w else {}),u=u,**({'g':1} if g else {}),i=kid,p=q,n=WNR[(k,pf)],j=kj,v=[x if best[(k,x[0])] is x else x[:4] for x in v]) for k,w,ti,u,g,kid,q,_,v,pf,kj in CH[(b,cn)]]
        rows(f'v/{SL[bi]}-{cn}.json',out);
        # Suchtext: [Beginn, Absatz], lange Absätze nur rund um die Stelle
        def fenster(t_,v):
            lo=max(0,min(x[1] for x in v)-300);hi=min(len(t_),max(x[2] for x in v)+500)
            if lo:lo=t_.find(' ',lo)+1
            if hi<len(t_):hi=t_.rfind(' ',lo,hi)
            return [lo,t_[lo:hi]]
        rows(f'w/{SL[bi]}-{cn}.json',[fenster(q[7],q[8]) for q in CH[(b,cn)]])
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
    AL[-1]['o']=len(WL[k]);rows(f"a/{AL[-1]['s']}.json",[[g_,w_,i_,[re.sub(r'\s+',' ',x) for x in t_],u_] for g_,w_,i_,t_,u_ in WL[k]])
assert len({a['s'] for a in AL})==len(AL)
rows('autoren.json',AL);json.dump(start,open(OUT+'kapitel.json','w'))
allv=[cnt[(b,c,y)] for b in NT for c in V[b] for y in range(1,V[b][c]+1)]
print('Absätze',nrec,'Verse',len(allv),'mit Stimme',sum(x>0 for x in allv),'Schnitt',sum(allv)/len(allv),'max',max(cnt.items(),key=lambda x:x[1]))
print('Autoren',sum(not a['x'] for a in AL),'anonyme Werke',sum(a['x'] for a in AL),'Pakete',len(start))
av=sorted(c[1] for b in BU for c in b['c']);print('Kapitelschnitt Quantile',[av[int(len(av)*q)] for q in(0,.1,.3,.5,.7,.9,.97)],av[-1])
print([(b['n'],round(sum(n*a for n,a in b['c'])/sum(n for n,a in b['c']),1)) for b in BU])
