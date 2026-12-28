'use strict';
// Väterstimmen. Daten: buecher.json, autoren.json, b/<buch>.json (Text), d/<buch>-<kap>.json (Stimmen), t/<n>.json (lange Fassungen)
{
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const E=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const lag=(k,v)=>{try{if(v===undefined)return JSON.parse(localStorage.getItem('vs.'+k));localStorage.setItem('vs.'+k,JSON.stringify(v))}catch{return null}};
const eng=matchMedia('(max-width:819px)'),puffer={};
const hol=u=>puffer[u]??=fetch(u).then(r=>{if(!r.ok)throw Error(r.status);return r.json()}).catch(e=>{delete puffer[u];throw e});
const zahl=(n,a,b)=>n.toLocaleString('de-CH')+' '+(n==1?a:b);
const KSTUFE=[2.5,4.5,7,10.5,13.5,17];
const st=n=>n<1?0:n<3?1:n<6?2:n<10?3:n<16?4:n<26?5:6,kst=n=>{let i=0;while(i<6&&n>=KSTUFE[i])i++;return i};
let B=[],A=[],start=[],K=[],an={},ort=null,autor=null,lauf=0,merk=lag('merk')||[],opt=Object.assign({f:'alle',o:'viel',g:false},lag('opt')||{});
const sp=l=>l=='g'||l=='l'?l:'o',SPR={g:'Griechisch',l:'Lateinisch',s:'Syrisch',k:'Koptisch',a:'Armenisch'};
const um=a=>a.y?'† um '+a.y:'';
const ueber=a=>[E(a.d),um(a)].filter(Boolean).join(', ');
const stelle=(b,c,v)=>`${B[b].k} ${c}${v?','+v:''}`,adr=(b,c,v)=>`#${B[b].s}-${c}${v?'-'+v:''}`;
const seite=(h,t)=>{$('#m').innerHTML=h;document.title=t?t+' – Väterstimmen':'Väterstimmen'};
const fehler=was=>`<p class="leer">${was} ließ sich nicht laden. Prüfe die Verbindung und lade die Seite neu.</p>`;
const such=(id,w='')=>`<form data-such role="search"><label class="sr" for="${id}">Stelle, Wort oder Autor suchen</label><input id="${id}" type="search" value="${E(w)}" placeholder="Stelle, Wort oder Autor" autocomplete="off" enterkeyhint="search"><button>Suchen</button></form>`;
const mosaik=(wert,kl='',ziel='')=>`<div class="mos ${kl}">`+B.map((b,i)=>`<b>${E(b.n)}</b>`+b.c.map((c,j)=>{const w=wert(i,j);return `<a class="n${w[0]}" href="${adr(i,j+1)}" ${ziel} title="${E(b.n)} ${j+1}: ${E(w[1])}" aria-label="${E(b.n)} ${j+1}, ${E(w[1])}">${j+1}</a>`}).join('')).join('')+'</div>';

function startseite(){
  const l=lag('ort');
  seite(`<section class="start"><h1>Väter&shy;stimmen</h1><div><p>Das Neue Testament, Vers für Vers mit den Gedanken der Kirchenväter.</p>${such('q1')}</div></section>`+
  mosaik((i,j)=>{const a=B[i].c[j][1];return[kst(a),'im Schnitt '+String(a).replace('.',',')+' Autoren pro Vers']})+
  `<div class="skala"><span aria-hidden="true">${[0,1,2,3,4,5,6].map(i=>`<i class="n${i}"></i>`).join('')}</span>Jeder Stein ist ein Kapitel. Je kräftiger, desto mehr Stimmen pro Vers. Gold sind die dichtesten.</div>
  <footer>${l?`<a href="${E(l.h)}">Weiterlesen bei ${E(l.n)}</a>`:''}<a href="#stimmen">Alle Autoren</a><a href="#ueber">Quellen und Hinweise</a></footer>`);
}

/* Lesen */
const drin=o=>autor===null||o.a===autor;
async function lesen(b,c,v){
  const my=++lauf,neu=!ort||ort.b!=b||ort.c!=c||!$('#text');
  if(neu){
    ort={b,c,v:0};seite(`<div class="lesen"><section class="sp" id="text" aria-label="Bibeltext"><h2>${E(B[b].n)} ${c}</h2><p class="kl">Wird geladen …</p></section><section class="sp" id="seite" aria-label="Stimmen" tabindex="-1"></section></div>`,`${B[b].n} ${c}`);scrollTo(0,0);
    let T;try{T=await hol(`b/${B[b].s}.json`)}catch{if(my==lauf)$('#text').innerHTML=fehler('Der Bibeltext');return}
    if(my!=lauf)return;ort.T=T.filter(x=>x.c==c);text();
  }
  if(v&&!ort.T.some(x=>x.v==v))v=0;
  ort.v=v||0;lag('ort',{h:adr(b,c,v),n:stelle(b,c,v)});
  document.title=stelle(b,c,v)+' – Väterstimmen';
  const s=$('#seite');s.classList.toggle('auf1',!!v);document.body.classList.toggle('zu',!!v&&eng.matches);
  zeichne();
  if(!s.dataset.da)s.innerHTML='<div class="leiste"><h3>Stimmen</h3></div><p class="kl">Werden geladen …</p>';
  let D;try{D=await hol(`d/${B[b].s}-${c}.json`)}catch{if(my==lauf)s.innerHTML='<div class="leiste"><h3>Stimmen</h3></div>'+fehler('Dieses Kapitel');return}
  if(my!=lauf)return;ort.D=D;s.dataset.da=1;zeichne();
  v?vers():kapitel();s.scrollTop=0;if(v&&eng.matches)s.focus({preventScroll:true});
}
function text(){
  const {b,c,T}=ort,i=K.findIndex(k=>k[0]==b&&k[1]==c),li=(k,t)=>k?`<a href="${adr(...k)}">${t} ${E(B[k[0]].n)} ${k[1]}</a>`:'<span></span>';
  const vers=x=>{let t=E(x.t);if(!t)t='<em>'+(x.g||(B[b].k=='Apg'&&c==19)||(B[b].k=='2Kor'&&c==13)?'In dieser Übersetzung Teil des vorigen Verses.':'Dieser Vers fehlt im griechischen Grundtext dieser Übersetzung.')+'</em>';
    return `<a class="v" href="${adr(b,c,x.v)}" data-v="${x.v}"><sup class="n${st(x.a)}" title="${zahl(x.a,'Autor','Autoren')}">${x.v}</sup>${t}${x.g?`<span class="gk" lang="grc">${E(x.g)}</span>`:''}</a> `};
  $('#text').innerHTML=`<h2>${E(B[b].n)} ${c}</h2><div class="werkz"><button class="tx sw" data-x="gr" aria-pressed="${opt.g}">Griechischer Text</button></div><div class="nur" id="nur" hidden></div><div class="fl${opt.g?' gr':''}">${T.map(vers).join('')}</div><div class="weiter">${li(K[i-1],'‹')}${li(K[i+1],'').replace('</a>',' ›</a>')}</div>`;
}
function zeichne(){
  if(!$('.v'))return;const h=autor===null||!ort.D?null:new Set(ort.D.filter(drin).flatMap(o=>o.v.map(x=>x[0])));
  for(const e of $$('.v')){e.classList.toggle('sel',+e.dataset.v==ort.v);e.classList.toggle('off',!!h&&!h.has(+e.dataset.v))}
  const n=$('#nur');n.hidden=autor===null;if(autor!==null)n.innerHTML=`<span>Nur ${E(A[autor].n)}</span><button class="tx" data-x="alle">Alle zeigen</button>`;
  if(ort.v){const e=$(`.v[data-v="${ort.v}"]`),r=e.getBoundingClientRect();if(r.top<70||r.bottom>innerHeight-20)e.scrollIntoView({block:'center'})}
}
const leiste=(t,x='')=>`<div class="leiste"><h3>${t}</h3>${x}</div>`;
function kapitel(){
  const {b,c,T,D}=ort,s=$('#seite'),z={};
  for(const o of D)if(!A[o.a].x){(z[o.a]??=new Set);o.v.forEach(x=>z[o.a].add(x[0]))}
  const N=Object.entries(z).map(([a,v])=>[+a,v.size]).sort((p,q)=>q[1]-p[1]);
  if(autor!==null){const L=D.filter(drin);s.innerHTML=leiste(E(A[autor].n))+`<p class="kl">${ueber(A[autor])}. <a class="mehr" href="#stimme-${A[autor].s}">Alle Kapitel dieser Stimme</a></p>`+(L.length?karten(L.flatMap(o=>o.v.map(x=>({o,x}))).sort((p,q)=>p.x[0]-q.x[0]).map(l=>[l.o.a,[l]]),true):`<p class="leer">Zu diesem Kapitel gibt es von dieser Stimme keine Stelle.</p><button class="mehr" data-x="alle">Alle Autoren zeigen</button>`);return}
  s.innerHTML=leiste('Tippe auf einen Vers')+(N.length?`<h4 style="margin-top:4px">Am meisten besprochen</h4>`+[...T].sort((p,q)=>q.a-p.a).slice(0,5).filter(x=>x.a).map(x=>`<a class="top" href="${adr(b,c,x.v)}"><span class="n${st(x.a)}">${x.v}</span><span>${E(x.t.length>110?x.t.slice(0,x.t.lastIndexOf(' ',105))+' …':x.t)} <small>${zahl(x.a,'Autor','Autoren')}</small></span></a>`).join('')+`<h4>Wer hier spricht</h4><div class="namen">${N.slice(0,24).map(([a,n])=>`<button data-x="folge" data-a="${a}"><span class="pt ${sp(A[a].l)}"></span>${E(A[a].n)}<small>${zahl(n,'Vers','Verse')}</small></button>`).join('')}</div>`:'<p class="leer">Zu diesem Kapitel gibt es in der Sammlung noch keine Stimme.</p>');
}
/* Stellen */
const reg={};let rn=0;
const mid=(o,x)=>`${B[ort.b].s}-${ort.c}-${x[0]}|${o.a}|${x[1].slice(0,40)}`;
const zitat=x=>{const[,t,s,a,z]=x,p=a-s,q=z-s;return `<p>${s?'… ':''}${E(t.slice(0,p))}<mark>${E(t.slice(p,q))}</mark>${E(t.slice(q))}${x[5]&&!/[.!?“"]$/.test(t)?' …':''}</p>`.replaceAll('\n\n',' ')};
function lang(t,x){let r='',p=0;for(const q of t.split('\n\n')){const a=Math.min(Math.max(x[3]-p,0),q.length),z=Math.min(Math.max(x[4]-p,0),q.length);r+=`<p>${E(q.slice(0,a))}${z>a?`<mark>${E(q.slice(a,z))}</mark>`:''}${E(q.slice(z))}</p>`;p+=q.length+2}return r}
const titel=o=>E(o.w)+(o.k&&o.k!=o.w?(/^\d/.test(o.k)?', ':'. ')+E(o.k):'');
function ein(o,x,wo,m){
  const n=++rn;reg[n]={o,x,m};const id=m?m.id:mid(o,x),da=merk.some(k=>k.id==id);reg[n].id=id;
  return `<div class="st" data-r="${n}">${wo?`<p class="kl"><a href="${E(wo[0])}"><strong>${E(wo[1])}</strong></a></p>`:''}<div class="z">${zitat(x)}</div><p class="kl">${titel(o)}</p><div class="tu">${x[5]&&o.p!=null?'<button data-x="lang" aria-expanded="false">Im Zusammenhang</button>':''}<button data-x="merk" aria-pressed="${da}">${da?'Gemerkt':'Merken'}</button><button data-x="kopie">Kopieren</button>${/^https:\/\//.test(o.u)?`<a href="${E(o.u)}" target="_blank" rel="noopener">Ganzes Werk</a>`:''}</div></div>`;
}
const karten=(G,wo)=>G.map(([a,L])=>{const m=A[a],w=l=>wo?[adr(ort.b,ort.c,l.x[0]),stelle(ort.b,ort.c,l.x[0])]:null;
  return `<article>${autor===null?`<button class="wer" data-x="folge" data-a="${a}" title="Nur diesen Autor zeigen"><span class="pt ${sp(m.l)}"></span>${E(m.n)}</button><p class="kl">${ueber(m)}${L.some(l=>l.o.g)?'. <strong>Legt dieses Buch aus</strong>':''}</p>`:''}${ein(L[0].o,L[0].x,w(L[0]))}${L.length>1?`<button class="mehr" data-x="mehr">${zahl(L.length-1,'weitere Stelle','weitere Stellen')}</button><div class="rest" hidden>${L.slice(1).map(l=>ein(l.o,l.x,w(l))).join('')}</div>`:''}</article>`}).join('');
function nachbar(d){const T=ort.T,h=autor===null?null:new Set(ort.D.filter(drin).flatMap(o=>o.v.map(x=>x[0])));for(let v=ort.v+d;v>0&&v<=T.length;v+=d)if(!h||h.has(v))return v;return 0}
function vers(halt){
  const {b,c,v,T,D}=ort,s=$('#seite'),y=s.scrollTop,x0=T.find(x=>x.v==v),nf={alle:new Set,k:new Set,g:new Set,l:new Set,o:new Set},by=new Map;
  for(const o of D){if(!drin(o))continue;for(const x of o.v){if(x[0]!=v)continue;const q=sp(A[o.a].l);nf.alle.add(o.a);nf[q].add(o.a);if(o.g)nf.k.add(o.a);if(opt.f=='k'&&!o.g||'glo'.includes(opt.f)&&opt.f!=q)continue;by.has(o.a)?by.get(o.a).push({o,x}):by.set(o.a,[{o,x}])}}
  const G=[...by].map(([a,L])=>[a,L.sort((p,q)=>q.x[6]-p.x[6])]);
  G.sort(opt.o=='alt'?(p,q)=>(A[p[0]].y||9999)-(A[q[0]].y||9999):(p,q)=>q[1][0].x[6]-p[1][0].x[6]);
  const F=[['alle','Alle'],['k','Ausleger'],['g','Griechisch'],['l','Latein'],['o','Weitere']].filter(([k])=>k=='alle'||nf[k].size||k==opt.f),p=nachbar(-1),n=nachbar(1);
  const pf=(z,t,l)=>`<a class="tx" ${z?`href="${adr(b,c,z)}"`:'aria-disabled="true"'} aria-label="${l}">${t}</a>`;
  s.innerHTML=`<div class="leiste"><a class="tx auf" href="${adr(b,c)}">Text</a><h3>${stelle(b,c,v)}</h3>${pf(p,'Zurück','Voriger Vers')}${pf(n,'Weiter','Nächster Vers')}</div>${eng.matches?`<p class="vt">${E(x0.t)}</p>`:''}${x0.g&&(opt.g?eng.matches:false)?`<p class="gk1" lang="grc">${E(x0.g)}</p>`:''}`+
  (autor===null?`<div class="fil">${F.map(([k,t])=>`<button data-x="fil" data-f="${k}" aria-pressed="${opt.f==k}">${t} ${nf[k].size}</button>`).join('')}<label class="sr" for="ord">Reihenfolge</label><select id="ord"><option value="viel">Wichtigste zuerst</option><option value="alt"${opt.o=='alt'?' selected':''}>Älteste zuerst</option></select></div>`:`<div class="nur"><span>Nur ${E(A[autor].n)}</span><button class="tx" data-x="alle">Alle zeigen</button></div>`)+
  (G.length?karten(G):nf.alle.size?'<p class="leer">Zu diesem Filter gibt es hier keine Stimme.</p><button class="mehr" data-x="fil" data-f="alle">Alle Stimmen zeigen</button>':`<p class="leer">${autor===null?'Zu diesem Vers gibt es in der Sammlung noch keine Stimme.':'Diese Stimme führt den Vers nicht an.'}</p>`);
  if(halt)s.scrollTop=y;
}

/* Weitere Seiten */
function autoren(){
  const jh=a=>a.y?Math.ceil(a.y/100):99,G={};A.forEach(a=>{if(!a.x)(G[jh(a)]??=[]).push(a)});const N=A.filter(a=>a.x);
  const z=a=>`<a href="#stimme-${a.s}"><b><span class="pt ${sp(a.l)}"></span>${E(a.n)}</b><span>${ueber(a)}. ${zahl(a.z,'Vers','Verse')}</span></a>`;
  seite(`<div class="blatt"><h2>Autoren</h2><p>${A.length-N.length} Stimmen von der Zeit der Apostel bis ins frühe Mittelalter, geordnet nach Todesjahr.</p><p class="kl"><span class="pt g"></span>Griechisch &ensp; <span class="pt l"></span>Latein &ensp; <span class="pt"></span>Syrisch und weitere</p>`+Object.keys(G).map(Number).sort((a,b)=>a-b).map(j=>`<h3>${j==99?'Ohne sicheres Datum':j+'. Jahrhundert'}</h3><div class="az">${G[j].sort((a,b)=>a.y-b.y||b.z-a.z).map(z).join('')}</div>`).join('')+`<h3>Werke ohne Verfassernamen</h3><div class="az">${N.map(a=>`<a href="#stimme-${a.s}"><b><span class="pt"></span>${E(a.n)}</b><span>${zahl(a.z,'Vers','Verse')}</span></a>`).join('')}</div></div>`,'Autoren');
}
function stimme(s){
  const i=an[s];if(i===undefined)return autoren();const a=A[i],m=new Map(a.c),mx=Math.max(...a.c.map(x=>x[1]));let n=0;const off=B.map(b=>{const o=n;n+=b.c.length;return o});
  seite(`<div class="blatt"><h2>${E(a.n)}</h2><p>${ueber(a)}${SPR[a.l]?', '+SPR[a.l]:''}. ${zahl(a.z,'Vers','Verse')} in ${zahl(a.c.length,'Kapitel','Kapiteln')}. Wähle ein Kapitel und lies nur diese Stimme.</p>${mosaik((b,j)=>{const w=m.get(off[b]+j)||0;return[w?Math.max(1,Math.ceil(5*Math.sqrt(w/mx))):0,w?zahl(w,'Vers','Verse'):'keine Stelle']},'klein',`data-x="kap" data-a="${i}"`)}</div>`,a.n);
}
function liste(){
  seite(`<div class="blatt"><h2>Merkliste</h2>${merk.length?`<p>${zahl(merk.length,'Stelle','Stellen')}, nur in diesem Browser gespeichert.</p><div class="tu"><button data-x="allekopie">Alle kopieren</button></div>`+merk.map(k=>`<article><div class="wer"><span class="pt ${sp(k.l)}"></span>${E(k.a)}</div>${ein(k.o,k.x,[k.h,k.n],k)}</article>`).join(''):'<p>Noch leer. Tippe bei einer Stelle auf „Merken“, dann findest du sie hier wieder.</p>'}</div>`,'Merkliste');
}
let wort='',buch=null;
const BA={matth:'mt',mark:'mk',luk:'lk',lukas:'lk',johannes:'joh',jn:'joh',apostelgeschichte:'apg',rom:'roem',roemer:'roem',hebraeer:'hebr',heb:'hebr',off:'offb',offenbarung:'offb'};
function adresse(q){
  const m=q.toLowerCase().replaceAll('ö','oe').replaceAll('ä','ae').match(/^\s*([1-3]?)\.?\s*([a-z]+)\.?\s*(\d+)?(?:\s*[,.:\s]\s*(\d+))?\s*$/);if(!m)return null;
  const w=m[1]+m[2],k=BA[w]||w;let i=B.findIndex(b=>b.s==k);const nm=b=>b.n.toLowerCase().replaceAll('ö','oe').replaceAll('ä','ae').replace(/\.\s*/,'');
  if(i<0&&m[2].length>1&&(m[3]||B.some(b=>nm(b)==w)))i=B.findIndex(b=>nm(b).startsWith(w));if(i<0)return null;
  let c=+m[3]||1,v=+m[4]||0;if(B[i].c.length==1&&m[3]&&!m[4]&&c>1){v=c;c=1}return c<=B[i].c.length?adr(i,c,v):null;
}
async function suche(){
  const my=++lauf,q=wort.trim(),lo=q.toLowerCase(),kopf=`<div class="blatt"><h2>Suche</h2>${such('q2',q)}<div id="erg"></div></div>`;seite(kopf,'Suche');
  if(!q){$('#erg').innerHTML='<p class="kl" style="margin-top:14px">Zum Beispiel: Röm 8,28 oder Weinstock oder Origenes.</p>';if(!eng.matches)$('#q2').focus();return}
  if(q.length<3){$('#erg').innerHTML='<p class="leer">Gib mindestens drei Buchstaben ein.</p>';return}
  const e=$('#erg'),au=A.filter(a=>a.n.toLowerCase().includes(lo)).slice(0,12);
  const ak=au.length?`<h3>Autoren</h3><div class="az">${au.map(a=>`<a href="#stimme-${a.s}"><b>${E(a.n)}</b><span>${ueber(a)}</span></a>`).join('')}</div>`:'';e.innerHTML=ak+'<p class="kl">Bibeltext wird durchsucht …</p>';
  let T;try{T=await Promise.all(B.map(b=>hol(`b/${b.s}.json`)))}catch{if(my==lauf)e.innerHTML=ak+fehler('Der Bibeltext');return}if(my!=lauf)return;
  const R=[];T.forEach((L,b)=>L.forEach(x=>{const i=x.t.toLowerCase().indexOf(lo);if(i>=0||x.g.toLowerCase().includes(lo))R.push([b,x,i])}));
  buch??=ort?ort.b:R[0]?R[0][0]:0;
  e.innerHTML=ak+`<h3>${zahl(R.length,'Vers','Verse')} im Neuen Testament</h3>`+R.slice(0,80).map(([b,x,i])=>`<a class="top" style="grid-template-columns:88px minmax(0,1fr)" href="${adr(b,x.c,x.v)}"><span class="n${st(x.a)}">${stelle(b,x.c,x.v)}</span><span>${i<0?E(x.t):E(x.t.slice(0,i))+'<mark>'+E(x.t.slice(i,i+q.length))+'</mark>'+E(x.t.slice(i+q.length))}</span></a>`).join('')+(R.length>80?'<p class="kl">Die ersten 80 stehen hier.</p>':'')+
  `<h3>Bei den Vätern</h3><div class="tu" style="align-items:center;gap:6px;margin-left:0"><label for="sb">Stimmen zu</label><select id="sb" style="min-height:44px;background:var(--pan);border:0;border-radius:4px;padding:0 8px">${B.map((b,i)=>`<option value="${i}"${i==buch?' selected':''}>${E(b.n)}</option>`).join('')}</select><button data-x="vsuche">Durchsuchen</button></div><div id="ve"></div>`;
}
async function vsuche(){
  const my=++lauf,b=+$('#sb').value,lo=wort.trim().toLowerCase(),e=$('#ve');buch=b;let fertig=0;const n=B[b].c.length,R=[],da=new Set;
  const zeig=()=>{if(my==lauf)e.innerHTML=`<p class="kl">${fertig} von ${n} Kapiteln durchsucht …</p>`};zeig();
  try{for(let i=0;i<n;i+=4)await Promise.all([0,1,2,3].filter(j=>i+j<n).map(async j=>{const c=i+j+1,D=await hol(`d/${B[b].s}-${c}.json`);for(const o of D)for(const x of o.v){const p=x[1].toLowerCase().indexOf(lo),k=o.a+x[1].slice(0,60);if(p<0||da.has(k))continue;da.add(k);const y=[...x];y[3]=x[2]+p;y[4]=x[2]+p+lo.length;R.push([c,o,y])}fertig++;zeig()}))}catch{if(my==lauf)e.innerHTML=fehler('Ein Kapitel');return}
  if(my!=lauf)return;R.sort((p,q)=>q[2][6]-p[2][6]);const alt=ort;
  e.innerHTML=`<p class="kl">${zahl(R.length,'Stelle','Stellen')}${R.length>50?', die 50 wichtigsten stehen hier':''}</p>`+R.slice(0,50).map(([c,o,x])=>{ort={b,c};const m=A[o.a];return `<article><a class="wer" href="#stimme-${m.s}"><span class="pt ${sp(m.l)}"></span>${E(m.n)}</a><p class="kl">${ueber(m)}</p>${ein(o,x,[adr(b,c,x[0]),stelle(b,c,x[0])],{id:mid(o,x),h:adr(b,c,x[0]),n:stelle(b,c,x[0]),a:m.n,l:m.l,o,x})}</article>`}).join('');ort=null;
}
function info(){seite(`<div class="blatt"><h2>Quellen und Hinweise</h2>
<p>Zu jedem Vers stehen hier Auszüge von Kirchenvätern, die ihn auslegen oder anführen. Unterstrichen ist der Satz, in dem der Vers vorkommt. „Ausleger“ sind Werke, die laut Titel dieses biblische Buch erklären. „Wichtigste zuerst“ stellt sie voran, danach Stellen, die den Vers öfter nennen und mehr dazu sagen. Eine Wertung ist das nicht.</p>
<h3>Bibeltext</h3><p>Leonberger Bibel (NA28), © 2017 verlag causa mundi, <a href="https://creativecommons.org/licenses/by-nc-nd/4.0/deed.de" target="_blank" rel="noopener">CC BY-NC-ND 4.0</a>, unverändert. Griechisch: The Greek New Testament: SBL Edition, © 2010 Society of Biblical Literature und Logos Bible Software, <a href="https://creativecommons.org/licenses/by/4.0/deed.de" target="_blank" rel="noopener">CC BY 4.0</a>, ohne die Zeichen des Apparats. Die beiden Texte gehen auf verschiedene Ausgaben zurück und weichen an einzelnen Stellen voneinander ab.</p>
<h3>Väterstellen</h3><p>Deutsche Übersetzungen von <a href="https://erste-christen.de" target="_blank" rel="noopener">Die ersten Christen</a>, <a href="https://creativecommons.org/licenses/by-nc-sa/4.0/deed.de" target="_blank" rel="noopener">CC BY-NC-SA 4.0</a>, Stand 27. Dezember 2026. Für diese Seite wurden sie nach Versen geordnet und gekürzt. Die Sammlung sagt nicht, wie ihre Übersetzungen entstanden sind. Prüfe wichtige Zitate an einer gedruckten Ausgabe.</p>
<h3>Autoren</h3><p>Namen folgen der Sammlung, auch wo die Echtheit eines Werks umstritten ist. Lebensdaten und Kurzbeschreibungen sind für diese Seite ergänzt, die Jahre gerundet.</p>
<h3>Bedienung</h3><p>Mit den Pfeiltasten links und rechts gehst du von Vers zu Vers. Ein Klick auf einen Autorennamen zeigt nur noch ihn, bis du „Alle zeigen“ wählst. Merkliste und Einstellungen bleiben in deinem Browser.</p><p>Schriften: Marcellus, Instrument Sans, Gentium Book Plus (SIL Open Font License).</p></div>`,'Quellen und Hinweise')}

function weg(){
  const h=decodeURIComponent(location.hash.slice(1)),m=h.match(/^([1-3]?[a-z]+)-(\d+)(?:-(\d+))?$/),b=m?B.findIndex(x=>x.s==m[1]):-1,les=b>=0&&m[2]>0&&m[2]<=B[b].c.length;
  $$('#kopf nav a').forEach(a=>a.classList.toggle('on',a.hash=='#'+h||a.hash=='#stimmen'&&h.startsWith('stimme-')));
  $('#ort').innerHTML='';
  if(les){const c=+m[2],i=K.findIndex(k=>k[0]==b&&k[1]==c),p=(k,t,l)=>k?`<a href="${adr(...k)}" aria-label="${l}">${t}</a>`:'';$('#ort').innerHTML=p(K[i-1],'‹','Voriges Kapitel')+`<a class="hier" href="#start" title="Kapitel wählen">${E(B[b].n)} ${c}</a>`+p(K[i+1],'›','Nächstes Kapitel');return lesen(b,c,+m[3]||0)}
  lauf++;ort=null;document.body.classList.remove('zu');
  if(h=='stimmen')autoren();else if(h.startsWith('stimme-'))stimme(h.slice(7));else if(h=='merkliste')liste();else if(h=='suche')suche();else if(h=='ueber')info();else startseite();
  scrollTo(0,0);
}
const zitiere=r=>`${r.x[1]}\n(${r.m?r.m.a:A[r.o.a].n}, ${r.o.w}${r.o.k&&r.o.k!=r.o.w?', '+r.o.k:''}${r.ref?', zu '+r.ref:''}. ${r.o.u})`;
const kopie=(b,t)=>{const o=b.textContent,d=x=>{b.textContent=x;setTimeout(()=>b.textContent=o,1600)};try{navigator.clipboard.writeText(t).then(()=>d('Kopiert'),()=>d('Ging nicht'))}catch{d('Ging nicht')}};
const mz=()=>$('#mz').textContent=merk.length||'';
document.addEventListener('click',async e=>{
  const b=e.target.closest('[data-x]');if(!b)return;const x=b.dataset.x,s=b.closest('.st'),r=s&&reg[s.dataset.r];if(r)r.ref=r.m?r.m.n:stelle(ort.b,ort.c,r.x[0]);
  if(x=='gr'){opt.g=!opt.g;lag('opt',opt);b.ariaPressed=opt.g;$('.fl').classList.toggle('gr',opt.g);zeichne()}
  if(x=='kap')autor=+b.dataset.a;
  if(x=='folge'){autor=+b.dataset.a;zeichne();ort.v?vers():kapitel();$('#seite').scrollTop=0}
  if(x=='alle'){autor=null;zeichne();if(ort.D)ort.v?vers():kapitel()}
  if(x=='fil'){opt.f=b.dataset.f;lag('opt',opt);vers(true)}
  if(x=='mehr'){const d=b.nextElementSibling;d.hidden=!d.hidden;b.dataset.t??=b.textContent;b.textContent=d.hidden?b.dataset.t:'Weniger zeigen'}
  if(x=='lang'){r.auf=!r.auf;if(r.auf){b.textContent='Lädt …';let i=start.length-1;while(start[i]>r.o.p)i--;try{const P=await hol(`t/${i}.json`);s.querySelector('.z').innerHTML=lang(P[r.o.p-start[i]],r.x)}catch{r.auf=false;b.textContent='Ging nicht, nochmals';return}}else s.querySelector('.z').innerHTML=zitat(r.x);b.textContent=r.auf?'Kürzer':'Im Zusammenhang';b.ariaExpanded=r.auf;if(!r.auf&&s.getBoundingClientRect().top<120)s.scrollIntoView({block:'center'})}
  if(x=='merk'){const da=merk.some(k=>k.id==r.id);merk=da?merk.filter(k=>k.id!=r.id):[...merk,r.m||{id:r.id,h:adr(ort.b,ort.c,r.x[0]),n:r.ref,a:A[r.o.a].n,l:A[r.o.a].l,o:{w:r.o.w,k:r.o.k,u:r.o.u},x:r.x}];lag('merk',merk);b.ariaPressed=!da;b.textContent=da?'Merken':'Gemerkt';mz()}
  if(x=='kopie')kopie(b,zitiere(r));if(x=='allekopie')kopie(b,merk.map(k=>zitiere({m:k,o:k.o,x:k.x,ref:k.n})).join('\n\n'));if(x=='vsuche')vsuche();
});
document.addEventListener('change',e=>{if(e.target.id=='ord'){opt.o=e.target.value;lag('opt',opt);vers(true)}});
document.addEventListener('submit',e=>{const f=e.target.closest('[data-such]');if(!f)return;e.preventDefault();const q=f.querySelector('input').value,a=adresse(q);wort=q;if(a)location.hash=a;else if(location.hash=='#suche')suche();else location.hash='suche'});
document.addEventListener('keydown',e=>{if(!ort?.T||e.target.matches('input,select')||e.metaKey||e.ctrlKey||e.altKey)return;if(e.key=='ArrowRight'||e.key=='ArrowLeft'){if(!ort.D)return;const n=nachbar(e.key=='ArrowRight'?1:-1);if(n){e.preventDefault();location.hash=adr(ort.b,ort.c,n)}}if(e.key=='Escape'&&ort.v)location.hash=adr(ort.b,ort.c)});
addEventListener('hashchange',weg);eng.addEventListener('change',()=>{document.body.classList.toggle('zu',!!ort?.v&&eng.matches);if(ort?.v&&ort.D)vers(true)});
Promise.all([hol('buecher.json'),hol('autoren.json'),hol('pakete.json')]).then(([b,a,s])=>{B=b;A=a;start=s;A.forEach((x,i)=>an[x.s]=i);B.forEach((x,i)=>x.c.forEach((_,j)=>K.push([i,j+1])));mz();weg()}).catch(()=>$('#m').innerHTML=fehler('Die Seite'));
}
