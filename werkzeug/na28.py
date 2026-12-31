"""Zieht aus dem Apparat des SBLGNT alle Stellen, an denen NA28 anders liest, und prüft sie am Text der Seite.
Aufruf: python3 werkzeug/na28.py <Ordner des geklonten LogosBible/SBLGNT>   schreibt werkzeug/na28.json
"""
import json,re,sys,unicodedata as U
from collections import Counter
from pathlib import Path
A=Path(sys.argv[1])/'data/sblgntapp/text';D=Path(__file__).parent.parent/'docs'
F='Matt Mark Luke John Acts Rom 1Cor 2Cor Gal Eph Phil Col 1Thess 2Thess 1Tim 2Tim Titus Phlm Heb Jas 1Pet 2Pet 1John 2John 3John Jude Rev'.split()
B=json.loads((D/'buecher.json').read_text());SIG=r'(?:⟦?\[?(?:WH(?:marg|app)?|Treg(?:marg)?|NA2[78]|NA|RP|NIV|Holmes|TR|ECM\*?|em)\]?⟧?)'
glatt=lambda s:' '.join(re.sub(r'[^\w ]',' ',''.join(c for c in U.normalize('NFD',s.replace('ʼ','').replace('’','')) if not U.combining(c)).lower()).split())
def teile(s):
    """„Lesart SIGEL SIGEL; Lesart SIGEL“ in (Lesart, Sigel) zerlegen"""
    out=[];vor=''
    for t in s.split(';'):
        m=re.match(rf'\s*(.*?)((?:\s+{SIG})+)\s*$',vor+t)
        if m:out.append((m[1].strip(),m[2].split()));vor=''
        else:vor+=t+';' # ein griechisches Fragezeichen, kein Trenner
    if vor:out.append((vor.strip(' ;'),[]))
    return out
def orte(roh):
    """Die Zeichen ⸀ ⸁ (nächstes Wort) und ⸂…⸃ (Wortgruppe) stehen in der Reihenfolge der Einträge: [Anfang, Ende] je Zeichen im Text ohne Zeichen"""
    t='';o=[];offen=[]
    for z in re.sub(r'([⸀⸁⸂⸃⸄⸅])\d',r'\1',roh):
        if z in '⸀⸁⸂⸄':
            o.append([len(t),None]);offen+=[o[-1]]*(z in '⸂⸄')
        elif z in '⸃⸅':
            if offen:offen.pop()[1]=len(t)
        elif z not in '⟦⟧':t+=z
    for p in o:
        if p[1] is None:p[1]=len(t) if p in offen else p[0]+len(re.match(r'\S*',t[p[0]:])[0])
        p[1]=p[0]+len(t[p[0]:p[1]].rstrip(' ,.;··—'))
        p[0]+=len(m[0]) if (m:=re.match(r'[ ,.;··—]+',t[p[0]:])) else 0
    v=len(t)-len(t.lstrip());return [[a-v,b-v] for a,b in o]
R=[];Z=Counter();fehl=[]
for b,f in enumerate(F):
    T={(x['c'],x['v']):x['g'] or '' for x in json.loads((D/f'b/{B[b]["s"]}.json').read_text())};c=v=0;O={(int(m[1]),int(m[2])):orte(m[3]) for m in re.finditer(r'(?m)^\S.* (\d+):(\d+)\t(.*)$',(A.parent.parent/f'sblgnt/text/{f}.txt').read_text(encoding='utf-8-sig'))}
    for l in re.split(r'[\r\n]+',(A/f'{f}.txt').read_text(encoding='utf-8-sig')):
        l=re.sub(r'\s+',' ',l).strip()
        if ' ] ' not in l:
            if m:=re.search(r' (\d+):(\d+)$',l):c,v=int(m[1]),int(m[2]);nr=-1
            continue
        L,Re=l.split(' ] ',1);Z['alle']+=1;nr+=1
        L=re.sub(r'^(•|\d+:\d+|\d+(?:[–-]\d+)?)\s+','',L);sl,ss=teile(L)[0]
        if any('NA28' in x for x in ss):continue
        na=[t for t,q in teile(Re) if any('NA28' in x for x in q)]
        if not na:Z['ohne NA28']+=1;fehl.append((f,c,v,l));continue
        sl=re.sub(r'[⸀⸁⸂⸃]\d*\s?','',sl);n=re.sub(r'[⸀⸁⸂⸃]\d*\s?','',na[0]);g,h=glatt(sl),glatt(n)
        art='zusatz' if n[0]=='+' else 'fehlt' if n[0] in '–-' else 'folge' if sorted(g.split())==sorted(h.split()) and g!=h else 'schreibung' if g.replace(' ','')==h.replace(' ','') else 'zusatz' if not Counter(g.split())-Counter(h.split()) else 'fehlt' if not Counter(h.split())-Counter(g.split()) else 'wort'
        if f' {g} ' not in f' {glatt(T.get((c,v),""))} ':fehl.append((f,c,v,l,T.get((c,v))))
        p=O[c,v][nr]
        if glatt(T[c,v][p[0]:p[1]])!=g:fehl.append(('Ort',f,c,v,T[c,v][p[0]:p[1]],sl))
        Z[art]+=1;R.append([b,c,v,sl,n,art,*p])
KL=set('ο η το οι αι τα του της των τω τη τοις ταις τον την τους τας και δε γαρ ουν τε εν μεν αν οτι ως'.split())
def klein(r):
    g,h=Counter(glatt(r[3]).split()),Counter(glatt(r[4]).split())
    return r[5] in('folge','schreibung') or set((h if r[4][0]=='+' else g if r[4][0] in '–-' else (g-h)+(h-g)))<=KL
print('nur Artikel, Bindewort, Wortstellung, Schreibung:',sum(map(klein,R)));print(len(R),dict(Z));print('nicht im Text der Seite:',len(fehl))
for x in fehl:print(x)
Path(__file__).with_name('na28.json').write_text('[\n'+',\n'.join(json.dumps(r,ensure_ascii=False,separators=(',',':')) for r in R)+'\n]\n')
