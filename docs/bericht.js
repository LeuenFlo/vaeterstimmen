// Bericht zu einem Vers als PDF, entsteht ganz im Browser. Wird erst beim Klick geladen, PDFKit (MIT) liegt in pdf/.
const mm=2.8346,INK='#10201f',DIM='#4c605f',HELL='#d3dfde',GOLD='#8a5d00',MARK='#fde9b5',BLAU='#2b6d9c';
const zahl=(n,a,z)=>n+' '+(n==1?a:z),jh=a=>a.y?Math.ceil(a.y/100):99;
let teile;
const laden=ROOT=>teile??=Promise.all([new Promise((ok,nein)=>{const s=document.createElement('script');s.src=new URL('pdf/pdfkit.js',ROOT);s.onload=ok;s.onerror=nein;document.head.append(s)}),...['gentium','marcellus','instrument-400','instrument-600'].map(n=>fetch(new URL(`pdf/${n}.woff`,ROOT)).then(r=>{if(!r.ok)throw Error(r.status);return r.arrayBuffer()}))]).catch(e=>{teile=null;throw e});
// Sätze. Abkürzungen, Stellenangaben und offene Zitate trennen nicht.
const seg=new Intl.Segmenter('de',{granularity:'sentence'});
function saetze(t){
  const R=[];for(const q of seg.segment(t)){const l=R.at(-1),n=c=>l.t.split(c).length;
    if(l&&(l.t.length<450&&(n('„')>n('“')||n('‚')>n('‘'))||/(?:(?:^|[\s(„])(?:vgl|Vgl|Hebr|Kor|Röm|Mt|Lk|Joh|Mk|Tim|Petr|Ps|Jes|Kap|bzw|usw|hl|St|Nr|V|[a-zA-Z])|\d)\.\s*$/.test(l.t)||/^[IVXLC]+\.\s*$/.test(l.t)||/^[a-zäöü)“»,;–]/.test(q.segment))){l.t+=q.segment;l.z+=q.segment.length}else R.push({t:q.segment,a:q.index,z:q.index+q.segment.length})}
  return R;
}
// Ausschnitt eines Kapitels: markierte Stellen mit um Sätzen davor und danach. Ergebnis: Absätze aus [Text, markiert]
function ausschnitt(T,M,um){
  const S=[];T.forEach((t,p)=>{if(t.startsWith('# '))S.push({p,h:1});else saetze(t).forEach(s=>S.push({p,...s}))});
  const nimm=new Set;S.forEach((s,i)=>{if(s.h||!M.some(([p,a,z])=>p==s.p&&a<s.z&&z>s.a))return;nimm.add(i);for(const d of[-1,1])for(let k=1;k<=um;k++){const j=i+d*k;if(!S[j]||S[j].h)break;nimm.add(j)}});
  const G=[];for(const i of[...nimm].sort((a,b)=>a-b)){const l=G.at(-1);if(l&&l[1]==i-1)l[1]=i;else G.push([i,i])}
  return G.flatMap(([v,b])=>{
    const P=[];for(let i=v;i<=b;i++){const s=S[i],l=P.at(-1);if(l?.p==s.p)l.z=s.z;else P.push({p:s.p,a:s.a,z:s.z})}
    const A=P.map(({p,a,z})=>{const t=T[p],r=[];let q=a;for(const[,x,y]of M.filter(m=>m[0]==p).sort((m,n)=>m[1]-n[1])){const c=Math.max(x,q);let d=Math.min(y,z);while(d>c&&/\s/.test(t[d-1]))d--;if(d<=c)continue;r.push([t.slice(q,c),0],[t.slice(c,d),1]);q=d}r.push([t.slice(q,z).trimEnd(),0]);return r.filter(x=>x[0])});
    if(S.slice(0,v).some(s=>!s.h))A[0].unshift(['… ',0]);if(S.slice(b+1).some(s=>!s.h))A.at(-1).push(['\u00a0…',0]);return A});
}
const glatt=x=>x.replace(/[^\p{L}\d]/gu,'');
function kapitelname(o){let k=(o.k||'').replace(/^\? – /,''),i=k.lastIndexOf(' – Kapitel');if(i>0&&glatt(o.w).startsWith(glatt(k.slice(0,i))))k=k.slice(i+3);return glatt(k)==glatt(o.w)?'':k}

/* q: {ROOT, buch, kurz, c, v, text, griechisch, ausgabe, A (Väter), L: [{o, x: [[Absatz, von, bis]], u: Adresse}], kapitel(i)} */
export async function bericht(q){
  const[[,gen,mar,s4,s6],T]=await Promise.all([laden(q.ROOT),Promise.all(q.L.map(e=>q.kapitel(e.o.i)))]),um=q.L.length>30?1:2,name=`${q.buch} ${q.c},${q.v}`;
  const L=q.L.map((e,i)=>({...e,a:q.A[e.o.a],P:ausschnitt(T[i],e.x,um)}));
  const doc=new PDFDocument({size:'A4',margin:0,bufferPages:true,autoFirstPage:false,lang:'de',info:{Title:`${name} – Väterstimmen`,Author:'Väterstimmen',Subject:'Kirchenväter zu '+name}}),teil=[],fertig=new Promise(ok=>doc.on('end',ok));doc.on('data',d=>teil.push(d));
  for(const[n,f]of Object.entries({gen,mar,s4,s6}))doc.registerFont(n,f);
  const X=20*mm,B=170*mm,O=20*mm,U=841.89-24*mm,XR=X+46*mm,BR=B-46*mm;let y=0;
  const seite=()=>{doc.addPage();y=O};
  // Zeichen, die den Schriften fehlen
  const da={};const sauber=(t,f)=>{doc.font(f);const F=doc._font.font;return t.replace(/\u200b/g,'').replace(/[\n\r]+/g,' ').replace(/[\u0590-\u05ff][\u0590-\u05ff\s]*/g,'[hebräisch] ').replace(/[^\x20-\x7e]/gu,z=>{const k=f+z;return da[k]??=F.hasGlyphForCodePoint(z.codePointAt(0))?z:{'⟨':'‹','⟩':'›','〈':'‹','〉':'›','〈':'‹','〉':'›','∗':'*','†':'+','※':'*','‟':'“'}[z]??z.normalize('NFD').replace(/\p{M}/gu,'')})};
  const mass={},br=(t,f,g)=>{const k=f+g+t;if(k in mass)return mass[k];doc.font(f).fontSize(g);return mass[k]=doc.widthOfString(t)};
  // Umbruch: Stücke [Text, markiert] zu Zeilen, jede Zeile eine Liste [Text, markiert, Breite]
  function zeilen(R,f,g,b){
    const W=[];let neu=true;for(const[t0,m]of R)for(const t of sauber(t0,f).split(/( +)/)){if(!t)continue;if(t[0]==' '){neu=true;continue}if(neu)W.push([]);neu=false;W.at(-1).push([t,m])}
    const Z=[],lz=br(' ',f,g);let z=[],w=0;for(const x of W){const wb=x.reduce((s,[t])=>s+br(t,f,g),0);if(z.length&&w+lz+wb>b){Z.push(z);z=[];w=0}w+=(z.length?lz:0)+wb;z.push(x)}if(z.length)Z.push(z);
    return Z.map(z=>{const r=[];z.forEach((x,i)=>x.forEach(([t,m],j)=>{const l=r.at(-1),lücke=i&&!j?' ':'';if(l&&l[1]==m)l[0]+=lücke+t;else{if(l&&lücke)m?l[0]+=' ':t=' '+t;r.push([t,m])}}));return r.map(([t,m])=>[t,m,br(t,f,g)])});
  }
  const schreib=(t,x,y,f,g,farbe)=>doc.font(f).fontSize(g).fillColor(farbe).text(t,x,y,{lineBreak:false});
  // Zeilen als Bausteine: {h Höhe, z(y) zeichnet, k: klebt am nächsten}
  const block=(R,f,g,lh,farbe,x,b,mehr={})=>{const n=typeof R=='string'?[[R,0]]:R,h=g*lh;return zeilen(n,f,g,b).map(z=>({h,...mehr,z(y){let q=x;const d=(h-br0(f,g))/2;for(const[t,m,w]of z){if(m)doc.rect(q,y+.4,w,h-.8).fill(MARK);schreib(t,q,y+d,f,g,m?INK:farbe);q+=w}mehr.link&&doc.link(x,y,q-x,h,mehr.link)}}))};
  const hoehe={},br0=(f,g)=>hoehe[f+g]??=(doc.font(f).fontSize(g),doc.currentLineHeight());
  const luft=(h,k)=>({h,k,luft:1,z(){}}),strich=(y,x,b,c=INK,d=.7)=>doc.moveTo(x,y).lineTo(x+b,y).lineWidth(d).strokeColor(c).stroke(),setz=(Z)=>{for(const z of Z){if(y+z.h>U)seite();z.z(y);y+=z.h}},summe=Z=>Z.reduce((s,z)=>s+z.h,0);

  // Titel
  seite();const k=16;[['#173f86',0,0],['#e3a81f',1,0],['#5b9fb0',0,1],['#a3cdce',1,1]].forEach(([c,a,b])=>doc.rect(X+a*k*.52,y+b*k*.52,k*.46,k*.46).fill(c));schreib('Väterstimmen',X+k+7,y+(k-br0('mar',12))/2,'mar',12,INK);doc.link(X,y,95,k,q.adresse);y+=k+17*mm;
  setz([...block(name,'mar',40,1.05,INK,X,B),luft(6*mm),...block(q.text,'gen',16,1.45,INK,X,B),...(q.griechisch?[luft(4*mm),...block(q.griechisch,'gen',11.5,1.5,DIM,X,B)]:[]),luft(3*mm),...block(q.ausgabe+(q.griechisch?' · Griechisch: SBLGNT':''),'s4',8,1.4,DIM,X,B),luft(10*mm)]);
  const V=[...new Map(L.map(e=>[e.o.a,e.a]))],G=L.filter(e=>e.o.g),W=L.filter(e=>!e.o.g),ga=new Set(G.map(e=>e.o.a)),J=[2,3,4,5,6,7,8,...V.some(([,a])=>!a.y)?[99]:[]],jb=B/J.length,pro=Math.max(1,Math.floor((jb-5*mm)/(3.6*mm))+1),N=J.map(j=>V.filter(([,a])=>jh(a)==j).sort((p,q)=>ga.has(q[0])-ga.has(p[0]))),rz=Math.max(1,...N.map(n=>Math.ceil(n.length/pro))),jhh=(rz*3.6+9)*mm;
  strich(y,X,B);N.forEach((n,i)=>{const x=X+i*jb+(i?3*mm:0),R=Math.ceil(n.length/pro);if(i)doc.moveTo(X+i*jb,y).lineTo(X+i*jb,y+jhh).lineWidth(.7).strokeColor(INK).stroke();
    n.forEach(([a],m)=>{const s=2.6*mm,px=x+m%pro*3.6*mm,py=y+jhh-(6.6+3.6*(R-1-(m/pro|0)))*mm-s;ga.has(a)?doc.rect(px,py,s,s).fill(BLAU):doc.rect(px+.5,py+.5,s-1,s-1).lineWidth(1).strokeColor(BLAU).stroke()});schreib(J[i]==99?'Ohne Datum':J[i]+'. Jh.',x,y+jhh-5.6*mm,'s4',8,DIM)});y+=jhh;strich(y,X,B);
  const an=[G.length&&zahl(G.length,'Kommentarstelle','Kommentarstellen'),W.length&&zahl(W.length,'Rückgriff','Rückgriffe')].filter(Boolean);
  setz([luft(3*mm),...block([zahl(V.length,'Stimme','Stimmen'),...an].join(' · '),'s4',8,1.4,DIM,X,B)]);

  // Stellen. Passt eine nicht mehr auf die Seite, darf sie nur bei genug Platz umbrechen. Der Name steht dann noch einmal da.
  const KOPF=5*mm,FUSS=7*mm;
  const rand=(e,erste,ys)=>{const Z=[...block(String(e.a.y||'–'),'s6',9,1.3,GOLD,X,38*mm),...block(e.a.n,'mar',13,1.2,INK,X,38*mm),...erste&&e.a.d?[luft(1.2*mm),...block(e.a.d,'s4',8,1.4,DIM,X,38*mm)]:[]];let r=ys;for(const z of Z){z.z(r);r+=z.h}return r-ys};
  for(const[K,titel]of[[G,'Kommentarstellen'],[W,'Rückgriffe']]){if(!K.length)continue;
    const ast=doc.outline.addItem(`${titel} (${K.length})`);let vor=null,mitTitel=true;
    for(const e of K){
      const erste=vor!==e.o.a,kn=kapitelname(e.o),R=[...block(e.o.w,'mar',12.5,1.25,INK,XR,BR,{k:1,link:e.u}),...kn?[luft(1*mm,1),...block(kn,'s4',8.4,1.42,DIM,XR,BR,{k:1})]:[],luft(2.4*mm,1)];
      e.P.forEach((p,i)=>{if(i)R.push(luft(1.6*mm));const Z=block(p,'gen',10.8,1.52,DIM,XR,BR);Z.forEach((z,j)=>{z.k=Z.length>3?j<2||j==Z.length-2:j<Z.length-1});R.push(...Z)});
      const h=KOPF+Math.max(summe(R),22*mm)+FUSS-4*mm,tk=mitTitel?25*mm:0;
      if(y+tk+h>U&&(U-y-tk<75*mm&&h<U-O||U-y-tk<45*mm))seite();
      if(mitTitel){if(y>O+1)y+=11*mm;schreib(titel,X,y,'mar',17,INK);const z=String(K.length);schreib(z,X+B-br(z,'mar',17),y,'mar',17,INK);y+=11*mm;mitTitel=false}
      if(erste)ast.addItem(e.a.n);
      strich(y,X,B,erste?INK:HELL,erste?.7:.55);y+=KOPF;let ende=y+rand(e,erste,y);
      for(let i=0;i<R.length;i++){let n=R[i].h;for(let j=i;R[j]?.k&&R[j+1];j++)n+=R[j+1].h;if(y+n>U&&y>O+KOPF+1){seite();ende=y+rand(e,false,y);if(R[i].luft)continue}R[i].z(y);y+=R[i].h}
      y=Math.max(y,ende)+FUSS;vor=e.o.a;
    }
  }
  // Fuss
  const F=[`Markiert ist die Stelle zum Vers, davor und danach ${um==1?'steht je etwa ein Satz':'stehen je etwa zwei Sätze'}. „…“ heißt: Der Text geht weiter. Ein Klick auf den Werktitel öffnet das ganze Kapitel.${W.length?' Rückgriff: Der Vater zieht den Vers in einem anderen Werk heran.':''} Die Bezüge wurden automatisch übernommen und nicht einzeln geprüft. Die Jahreszahl ist das Todesjahr, bei Werken ohne Verfasser die Entstehungszeit.${V.some(([,a])=>!a.y)?' „–“ heißt: ohne Datum.':''}`,
    'Übersetzungen der Vätertexte: Die ersten Christen (erste-christen.de), CC BY-NC-SA 4.0, hier in Auszügen und mit Markierungen. Auch die Auszüge stehen unter dieser Lizenz und dürfen nicht kommerziell genutzt werden. Prüfe wichtige Zitate an einer gedruckten Ausgabe.'].flatMap((t,i)=>[luft((i?1.5:4)*mm),...block(t,'s4',8,1.5,DIM,X,B,i?{link:'https://creativecommons.org/licenses/by-nc-sa/4.0/deed.de'}:{})]);
  if(y+summe(F)>U)seite();strich(y,X,B);setz(F);
  const n=doc.bufferedPageRange().count;for(let i=0;i<n;i++){doc.switchToPage(i);schreib(`Väterstimmen · ${name}`,X,841.89-15*mm,'s4',8,DIM);const t=`${i+1} / ${n}`;schreib(t,X+B-br(t,'s4',8),841.89-15*mm,'s4',8,DIM)}
  doc.end();await fertig;return{blob:new Blob(teil,{type:'application/pdf'}),seiten:n};
}
