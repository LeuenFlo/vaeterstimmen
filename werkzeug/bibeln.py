# Setzt die Standardübersetzung (STD, hier Menge 1939) als festen Text in docs/b/ (nach bauen.py ausführen) und legt alle anderen nach docs/u/.
# Baut docs/u/<Übersetzung>/<Buch>.json aus fünf gemeinfreien Bibelausgaben. Aufruf in werkzeug/: python3 bibeln.py
# Quellen (nach werkzeug/quellen/bibeln/ laden):
#   https://raw.githubusercontent.com/scrollmapper/bible_databases/master/formats/json/{GerMenge,GerElb1905,GerZurcher,VulgClementine}.json
#   https://raw.githubusercontent.com/seven1m/open-bibles/master/deu-luther1912.osis.xml
import json,re,os,html,collections
P='quellen/bibeln/'
leo={(i,c['chapter'],v['verse']):v['text'].strip() for i,b in enumerate(json.load(open('leonberger-na28.json'))['books'][39:]) for c in b['chapters'] for v in c['verses']}
N=[b['name'] for b in json.load(open('kjv.json'))['books'][39:66]]
def L(n):
  D={b['name']:b for b in json.load(open(P+n+'.json'))['books']}
  return {(i,c['chapter'],v['verse']):v['text'].strip() for i,b in enumerate(N) for c in D[b]['chapters'] for v in c['verses']}
M,E,Z,V=L('GerMenge'),L('GerElb1905'),L('GerZurcher'),L('VulgClementine')
O='Matt Mark Luke John Acts Rom 1Cor 2Cor Gal Eph Phil Col 1Thess 2Thess 1Tim 2Tim Titus Phlm Heb Jas 1Pet 2Pet 1John 2John 3John Jude Rev'.split()
LU={}
for m in re.finditer(r"<verse[^>]*osisID='([^']+)'[^>]*?(/?)>(.*?)(?=<verse|</chapter|<chapter)",open(P+'deu-luther1912.osis.xml').read(),re.S):
  b,c,v=m[1].split('.')
  if b in O:LU[(O.index(b),int(c),int(v))]=re.sub(r'\s+',' ',html.unescape(re.sub(r'<note.*?</note>|<[^>]+>','',m[3],flags=re.S))).strip()
# Zürcher: Anmerkungen und Parallelstellen am Versende abtrennen, Kapitälchen am Absatzanfang normal schreiben
def zue(k,t):
  m=re.search(r'\s*\((?:\d{1,2}|[a-z])\)\s',t+' ')
  if m:t=t[:m.start()]
  t=re.sub(r'\s*/\s*',' ',t)
  t=re.sub(r'\b[A-ZÄÖÜ]{3,}\b',lambda m:m[0].capitalize() if m.start()<2 else m[0].lower(),t)
  return re.sub(r'^([«"„»(\[]*)([A-ZÄÖÜ]{2,})(?=[\s,])',lambda m:m[1]+m[2][0]+m[2][1:].lower(),t)
Z={k:zue(k,t) for k,t in Z.items()}
# Elberfelder: Verse nach griechischer Zählung setzen, die Vorlage markiert sie mit (G13:12)
E[(7,13,12)]+=' '+E[(7,13,13)].split(') ',1)[1];E[(7,13,13)]=E[(7,13,14)].split(') ',1)[1];E[(7,13,14)]=''
a,b=E[(24,1,14)].split(' (G1:15) ');E[(24,1,14)]=a;E[(24,1,15)]=b
a,b=E[(26,13,1)].split(' (G13:1) ');E[(26,12,18)]=a.replace('(G12:18) ','');E[(26,13,1)]=b
LU[(1,1,13)]=LU[(1,1,13)].replace('40 Tage','vierzig Tage')
# Vulgata: eigene Zählung in einigen Kapiteln, hier auf die heutige gebracht, damit die Väter beim richtigen Vers stehen
def teil(b,c,v,wo):
  t=V[(b,c,v)];j=t.index(wo);return t[:j].strip(),t[j:].strip()
def schieb(b,c,von,bis,d):
  L={v:V[(b,c,v)] for v in range(von,bis+1)};[V.pop((b,c,v)) for v in L]
  for v,t in L.items():V[(b,c,v+d)]=t
def trenne(b,c,v,wo,letzter=0):
  a,z=teil(b,c,v,wo)
  if letzter:schieb(b,c,v+1,letzter,1)
  V[(b,c,v)]=a;V[(b,c,v+1)]=z
trenne(0,17,14,'dicens:',26);V[(0,5,4)],V[(0,5,5)]=V[(0,5,5)],V[(0,5,4)]
trenne(1,4,40,'et timuerunt');schieb(1,9,1,49,1);V[(1,9,1)]=V.pop((1,8,39))
V[(3,6,51)]+=' '+V[(3,6,52)];schieb(3,6,53,72,-1);trenne(3,11,56,'Dederant autem')
trenne(4,7,55,'Et ait: Ecce',59);trenne(4,14,6,'et ibi evangelizantes',27)
trenne(7,1,23,'non quia dominamur');trenne(24,1,14,'Pax tibi')
def rein(t):
  t=re.sub(r'\(G\d+:\d+\)\s*','',t);t=t.replace('#','')
  t=re.sub(r'(^|[\s(\[»›-])"',r'\1„',t);t=t.replace('"','“');t=re.sub(r"(^|[\s(\[»„])'(?=\w[^']*'(?!\w))",r'\1‚',t)
  t=re.sub(r"(?<=[\w.!?,;])'(?!\w)",'’',t) if '‚' not in t else re.sub(r"(?<=[\w.!?,;])'(?!\w)",'‘',t);t=t.replace("'",'’')
  t=re.sub(r'\s-\s*$','',t);t=re.sub(r'\s-(?=[\s,;.])',' –',t);t=re.sub(r'^-\s','– ',t);t=re.sub(r'\s-(?=\w)',' – ',t)
  t=re.sub(r'\s+–$','',t);t=re.sub(r'\s+([.,;:!?])',r'\1',t);return re.sub(r'\s+',' ',t).strip()
STD='menge' # dieselbe Angabe steht in docs/app.js und werkzeug/seiten.mjs
out='../docs/u/';B=json.load(open('../docs/buecher.json'))
A={}
for n,D in(('menge',M),('elberfelder',E),('luther',LU),('zuercher',Z),('vulgata',V),('leonberger',leo)):
  if n!=STD:os.makedirs(out+n,exist_ok=True)
  A[n]={k:t if n=='leonberger' else rein(t) for k,t in D.items()};s=0
  for bi,b in enumerate(B):
    L=[[A[n].get((bi,c+1,v+1),'') for v in range(x[0])] for c,x in enumerate(b['c'])]
    zu=[k for k in A[n] if k[0]==bi and A[n][k] and (k[1]>len(b['c']) or k[2]>b['c'][k[1]-1][0])];assert not zu,(n,zu)
    j='[\n'+',\n'.join(json.dumps(x,ensure_ascii=False,separators=(',',':')) for x in L)+'\n]\n';s+=len(j.encode())
    if n!=STD:open(f'{out}{n}/{b["s"]}.json','w').write(j);continue
    # Standard: Text direkt in docs/b/
    f=f'../docs/b/{b["s"]}.json';R=json.load(open(f))
    for x in R:x['t']=L[x['c']-1][x['v']-1]
    open(f,'w').write('[\n'+',\n'.join(json.dumps(x,ensure_ascii=False,separators=(',',':')) for x in R)+'\n]\n')
  fehlt=[k for k in leo if leo[k] and not A[n].get(k)];assert not fehlt,(n,fehlt);print(n,s//1024,'KB')
