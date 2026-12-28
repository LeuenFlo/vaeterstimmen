'use strict';
// Väterstimmen. Jede Adresse ist eine fertige HTML-Seite. Dieses Skript ergänzt Stimmen, Suche, Merkliste und weiche Seitenwechsel.
{
const ROOT=new URL('.',document.currentScript.src),$=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)],html=document.documentElement;
const E=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const lag=(k,v)=>{try{if(v===undefined)return JSON.parse(localStorage.getItem('vs.'+k));localStorage.setItem('vs.'+k,JSON.stringify(v))}catch{return null}};
const puffer={},hol=u=>puffer[u]??=fetch(new URL(u,ROOT)).then(r=>{if(!r.ok)throw Error(r.status);return r.json()}).catch(e=>{delete puffer[u];throw e});
const seiten=new Map,holSeite=u=>{if(!seiten.has(u))seiten.set(u,fetch(u).then(r=>{if(!r.ok)throw Error(r.status);return r.text()}).catch(e=>{seiten.delete(u);throw e}));return seiten.get(u)};
const zahl=(n,a,b)=>n.toLocaleString('de-CH')+'\u00a0'+(n==1?a:b),eng=matchMedia('(max-width:859px)'),ruhig=matchMedia('(prefers-reduced-motion:reduce)');
const st=n=>n<1?0:n<3?1:n<6?2:n<10?3:n<16?4:n<26?5:6,sp=l=>l=='g'||l=='l'?l:'o',um=a=>a.y?'†\u00a0um\u00a0'+a.y:'',ueber=a=>[E(a.d),um(a)].filter(Boolean).join(', ');
let B,A,an={},ort=null,lauf=0,merk=lag('merk')||[],hoch=.56;
const opt=Object.assign({f:'alle',o:'viel',g:false,z:false,t:'',gr:''},lag('opt')||{});
const grund=Promise.all([hol('buecher.json'),hol('autoren.json'),hol('pakete.json')]).then(([b,a,s])=>{B=b;A=a;A.forEach((x,i)=>an[x.s]=i);return s});
const kurz=(b,c,v)=>`${B[b].k} ${c}${v?','+v:''}`,url=(b,c,v,q='')=>new URL(`${B[b].s}/${c}/${q}${v?'#'+v:''}`,ROOT).href;
// Adressen der ersten Fassung (#roem-8-28) weiter annehmen
const alt=h=>{const m=(h||'').match(/^#([1-3]?[a-z]+)-(\d+)(?:-(\d+))?$/);if(m)return new URL(`${m[1]}/${m[2]}/${m[3]?'#'+m[3]:''}`,ROOT).href;const s=(h||'').match(/^#stimme-(.+)$/);if(s)return new URL(`autor/${s[1]}/`,ROOT).href;const p={'#stimmen':'autoren/','#merkliste':'merkliste/','#suche':'suche/','#ueber':'hinweise/','#start':''}[h];return p===undefined?null:new URL(p,ROOT).href};
const melde=t=>{$('#melde').textContent=t};

/* Feste Teile: Gehe-zu-Dialog, Darstellung, Meldungen */
document.body.insertAdjacentHTML('beforeend',`<div id="melde" class="sr" role="status"></div>
<dialog id="geh" aria-label="Stelle, Wort oder Autor suchen"><form method="dialog"><label class="sr" for="q">Stelle, Wort oder Autor</label><input id="q" type="search" placeholder="Röm 8,28 oder Weinstock …" autocomplete="off" spellcheck="false" enterkeyhint="go"><button value="zu" aria-label="Schließen" type="button" data-x="zu">Schließen</button></form><div id="vor"></div></dialog>
<div id="dar" popover><fieldset><legend>Schriftgröße</legend><div class="gr"><button data-x="gr" data-d="-1" aria-label="Kleiner">A</button><output id="gz"></output><button data-x="gr" data-d="1" aria-label="Größer">A</button></div></fieldset>
<label class="ja"><input type="checkbox" id="og"><span>Griechischer Text</span></label><label class="ja"><input type="checkbox" id="oz"><span>Jeder Vers auf eigener Zeile</span></label>
<fieldset><legend>Farben</legend><div class="wahl">${[['','System'],['light','Hell'],['dark','Dunkel']].map(([w,t])=>`<label><input type="radio" name="ot" value="${w}"><span>${t}</span></label>`).join('')}</div></fieldset><button class="link" data-x="druck">Kapitel drucken</button></div>`);
const GR=[17,19,21,23,26,30],wende=()=>{html.classList.toggle('gk',opt.g);html.classList.toggle('zeilen',opt.z);opt.t?html.dataset.theme=opt.t:delete html.dataset.theme;opt.gr?html.style.setProperty('--gr',opt.gr):html.style.removeProperty('--gr');const i=GR.indexOf(parseInt(opt.gr)||(eng.matches?19:21));$('#gz').textContent=GR[i]+'';$('[data-d="-1"]').disabled=i==0;$('[data-d="1"]').disabled=i==GR.length-1;$('#og').checked=opt.g;$('#oz').checked=opt.z;$$('[name=ot]').forEach(r=>r.checked=r.value==opt.t);lag('opt',opt)};
wende();
const mz=()=>$$('.mz').forEach(e=>{e.textContent=merk.length;e.hidden=!merk.length});

/* Seitenwechsel */
$$('head link').forEach(l=>l.href=l.href); // Adressen festhalten, bevor sich die Seitenadresse ändert
const lagen=new Map;history.scrollRestoration='manual';
const ziel=u=>{u=new URL(u,location);return u.origin==ROOT.origin&&u.pathname.startsWith(ROOT.pathname)&&!/\.\w+$/.test(u.pathname)?u:null};
const ohne=u=>u.origin+u.pathname;let steht=new URL(location);
async function gehe(u,art='push',stein){
  u=new URL(u);const my=++lauf;lagen.set(steht.href,scrollY);
  if(ohne(u)==ohne(steht)){if(art!='pop')history[art=='ersetze'?'replaceState':'pushState'](null,'',u);const q=u.search!=steht.search;steht=u;return zustand(q)}
  html.classList.add('laedt');let t;try{t=await holSeite(ohne(u))}catch{html.classList.remove('laedt');if(my==lauf)location.href=u;return}
  if(my!=lauf)return;html.classList.remove('laedt');
  const doc=new DOMParser().parseFromString(t,'text/html');
  const tausch=()=>{if(art!='pop')history.pushState(null,'',u);steht=u;document.title=doc.title;$('#ort').innerHTML=doc.querySelector('#ort').innerHTML;$('.re nav').innerHTML=doc.querySelector('.re nav').innerHTML;$('#inhalt').replaceWith(document.adoptNode(doc.querySelector('#inhalt')));$('#home').setAttribute('href',ROOT.href);mz();aufbau();scrollTo(0,art=='pop'?lagen.get(u.href)||0:0);zustand(true)};
  if(document.startViewTransition&&!ruhig.matches){if(stein)stein.style.viewTransitionName='stein';const vt=document.startViewTransition(tausch);vt.finished.finally(()=>stein&&(stein.style.viewTransitionName=''));vt.ready.catch(()=>{})}else tausch();
  if(art!='pop'){$('#inhalt').focus({preventScroll:true});melde(document.title.replace(/ – Väterstimmen$/,''))}
}
addEventListener('popstate',()=>gehe(location.href,'pop'));
document.addEventListener('click',e=>{
  const a=e.target.closest('a[href]');if(!a||e.defaultPrevented||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||e.button||a.target||a.classList.contains('sprung'))return;
  if(getSelection().type=='Range'&&a.classList.contains('v'))return e.preventDefault();
  const u=ziel(a.href);if(!u)return;e.preventDefault();$('#geh').close();
  const kap=/^[^/]+\/\d+\/$/.test(u.pathname.slice(ROOT.pathname.length));if(kap&&!u.search&&steht.search.includes('autor=')&&(a.closest('#ort')||a.closest('.weiter')))u.search=steht.search;
  const vv=u.hash&&ohne(u)==ohne(steht)&&steht.hash;gehe(u,vv||a.dataset.zu!==undefined?'ersetze':'push',a.closest('.mos')?a:null);
});
const vorab=e=>{const a=e.target.closest?.('a[href]');if(!a||navigator.connection?.saveData)return;const u=ziel(a.href);if(u&&ohne(u)!=ohne(steht))holSeite(ohne(u)).catch(()=>{})};
document.addEventListener('pointerdown',vorab,{passive:true});let warte;document.addEventListener('pointerover',e=>{clearTimeout(warte);if(e.pointerType=='mouse')warte=setTimeout(()=>vorab(e),90)},{passive:true});

/* Kapitel */
function aufbau(){
  const l=$('.lesen');ort=null;html.classList.remove('blatt-zu');
  if(l)ort={b:+l.dataset.b,c:+l.dataset.c,v:0,autor:null,jh:0,T:$$('.v').map(e=>({v:+e.dataset.v,a:+e.dataset.a,t:e.querySelector('.t')?.textContent||e.querySelector('em').textContent,g:e.querySelector('.gk')?.textContent||''}))};
}
const drin=o=>ort.autor===null||o.a===ort.autor;
async function zustand(neu){
  await grund;const art=$('#inhalt').dataset.art;
  if(art=='merkliste')return liste();if(art=='suche')return suche();
  if(art=='start'){const l=lag('ort'),w=$('#wl');if(l&&w){const h=l.h[0]=='#'?alt(l.h):l.h;if(h){w.href=h;w.textContent='Weiterlesen bei '+l.n;w.hidden=false}}return}
  if(!ort)return;const o=ort,s=new URLSearchParams(steht.search).get('autor');o.autor=s in an?an[s]:null;
  const v=+steht.hash.slice(1)||0,vor=o.v;o.v=o.T.some(x=>x.v==v)?v:0;if(o.v!=vor)o.jh=0;
  lag('ort',{h:url(o.b,o.c,o.v),n:kurz(o.b,o.c,o.v)});document.title=(o.v?kurz(o.b,o.c,o.v):`${B[o.b].n} ${o.c} mit den Kirchenvätern`)+' – Väterstimmen';
  const auf=o.v||o.autor!==null;$('#kap').hidden=!!auf;$('#stim').hidden=!auf;const war=html.classList.contains('blatt-zu')&&vor;html.classList.toggle('blatt-zu',!!o.v);if(o.v&&!war)setzHoch(.56);
  zeichne();
  if(!auf){const w=()=>{if(ort==o)hol(datei(o)).catch(()=>{})};if(!navigator.connection?.saveData)(window.requestIdleCallback||setTimeout)(w,{timeout:3000});return}
  if(!o.D)$('#stim').innerHTML=kopfzeile(o.v?kurz(o.b,o.c,o.v):E(A[o.autor].n))+versText()+'<div class="skel" aria-hidden="true"><i></i><i></i><i></i><i></i></div>';
  try{o.D=await hol(datei(o))}catch{if(ort==o)$('#stim').innerHTML=kopfzeile('Keine Verbindung')+'<p class="leer">Die Stimmen ließen sich nicht laden.</p><button class="mehr" data-x="nochmal">Nochmals laden</button>';return}
  if(ort!=o||(+steht.hash.slice(1)||0)!=v)return;zeichne();o.v?vers():folge();blattHoch();
}
const datei=o=>`d/${B[o.b].s}-${o.c}.json`,blattHoch=()=>{$('#seite').scrollTop=0;$('#stim').scrollTop=0};
const verse=()=>ort.autor===null||!ort.D?null:new Set(ort.D.filter(drin).flatMap(o=>o.v.map(x=>x[0])));
function zeichne(){
  const h=verse();for(const e of $$('.v')){const s=+e.dataset.v==ort.v;e.classList.toggle('sel',s);s?e.setAttribute('aria-current','true'):e.removeAttribute('aria-current');e.classList.toggle('off',!!h&&!h.has(+e.dataset.v))}
  const n=$('#nur');n.hidden=ort.autor===null;if(ort.autor!==null)n.innerHTML=`<span>Nur ${E(A[ort.autor].n)}</span><a href="${url(ort.b,ort.c,ort.v)}">Alle zeigen</a>`;
  if(ort.v){const e=$('.v.sel'),r=e.getBoundingClientRect(),u=eng.matches?innerHeight*(1-hoch)-12:innerHeight-24;if(r.top<72||r.bottom>u){const z=scrollY+r.top-(eng.matches?76:Math.max(90,(innerHeight-r.height)/2-60));scrollTo({top:z,behavior:ruhig.matches?'auto':'smooth'})}}
}
const kopfzeile=(t,x='')=>`<div class="griff" data-griff><button data-x="gross" aria-label="Stimmen größer oder kleiner zeigen"></button></div><div class="leiste"><h2>${t}</h2>${x}<a class="zu" data-zu href="${url(ort.b,ort.c,0,ort.v&&ort.autor!==null?'?autor='+A[ort.autor].s:'')}" aria-label="Schließen, zurück zum Kapitel">×</a></div>`;
const versText=()=>{const x=ort.v&&ort.T.find(x=>x.v==ort.v);return x?`<p class="vt">${E(x.t)}</p>${x.g?`<p class="gk1 gk" lang="grc">${E(x.g)}</p>`:''}`:''};
/* Stellen */
let reg={},rn=0;
const mid=(o,x,b,c)=>`${B[b].s}-${c}-${x[0]}|${o.a}|${x[1].slice(0,40)}`;
const zitat=x=>{const[,t,s,a,z]=x,p=a-s,q=z-s;return `<p>${s?'… ':''}${E(t.slice(0,p))}<mark>${E(t.slice(p,q))}</mark>${E(t.slice(q))}${x[5]&&!/[.!?“"]$/.test(t)?' …':''}</p>`.replaceAll('\n\n',' ')};
const lang=(t,x)=>{let r='',p=0;for(const q of t.split('\n\n')){const a=Math.min(Math.max(x[3]-p,0),q.length),z=Math.min(Math.max(x[4]-p,0),q.length);r+=`<p>${E(q.slice(0,a))}${z>a?`<mark>${E(q.slice(a,z))}</mark>`:''}${E(q.slice(z))}</p>`;p+=q.length+2}return r};
const titel=o=>E(o.w)+(o.k&&o.k!=o.w?(/^\d/.test(o.k)?', ':'. ')+E(o.k):'');
function ein(o,x,b,c,wo,m){
  const n=++rn,id=m?m.id:mid(o,x,b,c),da=merk.some(k=>k.id==id);reg[n]={o,x,id,m:m||{id,h:url(b,c,x[0]),n:kurz(b,c,x[0]),a:A[o.a].n,l:A[o.a].l,o:{w:o.w,k:o.k,u:o.u,p:o.p},x}};const r=reg[n].m;
  return `<div class="st" data-r="${n}">${wo?`<p class="kl"><a class="wo" href="${E(r.h[0]=='#'?alt(r.h):r.h)}">${E(r.n)}</a></p>`:''}<div class="z">${zitat(x)}</div><p class="kl">${titel(o)}</p><div class="tu">${x[5]&&o.p!=null?'<button data-x="lang" aria-expanded="false">Im Zusammenhang</button>':''}<button data-x="merk" aria-pressed="${da}">${da?'Gemerkt':'Merken'}</button><button data-x="kopie">Kopieren</button>${/^https:\/\//.test(o.u)?`<a href="${E(o.u)}" target="_blank" rel="noopener">Ganzes Werk</a>`:''}</div></div>`;
}
const datum=a=>a.y?Math.ceil(a.y/100):99;
function vers(halt){
  const o=ort,y=$('#seite').scrollTop,nf={alle:new Set,k:new Set,g:new Set,l:new Set,o:new Set},by=new Map,J={};reg={};
  const ok=q=>opt.f=='alle'||(opt.f=='k'?q.g:sp(A[q.a].l)==opt.f);
  for(const q of o.D){if(!drin(q))continue;for(const x of q.v){if(x[0]!=o.v)continue;const s=sp(A[q.a].l);nf.alle.add(q.a);nf[s].add(q.a);if(q.g)nf.k.add(q.a);if(!ok(q))continue;const j=datum(A[q.a]);(J[j]??=new Set).add(q.a);if(o.jh&&o.jh!=j)continue;by.has(q.a)?by.get(q.a).push([q,x]):by.set(q.a,[[q,x]])}}
  const G=[...by].map(([a,L])=>[a,L.sort((p,q)=>q[1][6]-p[1][6])]);
  G.sort(opt.o=='alt'?(p,q)=>(A[p[0]].y||9999)-(A[q[0]].y||9999):(p,q)=>q[1][0][1][6]-p[1][0][1][6]);
  const F=[['alle','Alle'],['k','Ausleger'],['g','<i class="pt g"></i>Griechisch'],['l','<i class="pt l"></i>Latein'],['o','<i class="pt"></i>Weitere']].filter(([k])=>k=='alle'||nf[k].size||k==opt.f);
  const h=verse(),nb=d=>{for(let v=o.v+d;v>0&&v<=o.T.length;v+=d)if(!h||h.has(v))return v;return 0},pf=(d,t,l)=>{const v=nb(d);return v?`<a class="pf" data-zu href="#${v}" aria-label="${l}: ${kurz(o.b,o.c,v)}">${t}</a>`:`<span class="pf aus">${t}</span>`};
  // Zeitleiste: jeder Stein ein Autor, jede Säule ein Jahrhundert
  const zeit=o.autor===null&&nf.alle.size>2?`<div class="zeit" role="group" aria-label="Nach Jahrhundert filtern">${[1,2,3,4,5,6,7,8,99].filter(j=>j<99?j>1||J[1]:J[99]).map(j=>{const L=[...(J[j]||[])].sort((p,q)=>A[p].l<A[q].l?-1:1);return `<button data-x="jh" data-j="${j}" aria-pressed="${o.jh==j}" ${L.length?'':'disabled'} aria-label="${j==99?'Ohne Datum':j+'. Jahrhundert'}, ${zahl(L.length,'Autor','Autoren')}"><span>${L.map(a=>`<i class="${sp(A[a].l)}"></i>`).join('')}</span>${j==99?'?':j+'.'}</button>`}).join('')}</div><div class="kl zl"><span>${o.jh?`${o.jh==99?'Ohne Datum':o.jh+'. Jahrhundert'} <button class="link" data-x="jh" data-j="0">Alle Jahrhunderte</button>`:'Jahrhunderte. Jeder Stein ist ein Autor.'}</span><label class="sr" for="ord">Reihenfolge</label><select id="ord"><option value="viel">Wichtigste zuerst</option><option value="alt"${opt.o=='alt'?' selected':''}>Älteste zuerst</option></select></div>`:'';
  $('#stim').innerHTML=kopfzeile(kurz(o.b,o.c,o.v),pf(-1,'‹','Voriger Vers')+pf(1,'›','Nächster Vers'))+versText()+(o.autor===null?zeit+(nf.alle.size?`<div class="fil">${F.map(([k,t])=>`<button data-x="fil" data-f="${k}" aria-pressed="${opt.f==k}">${t} <small>${nf[k].size}</small></button>`).join('')}</div>`:''):`<div class="nur"><span>Nur ${E(A[o.autor].n)}</span><a data-zu href="${url(o.b,o.c,o.v)}">Alle zeigen</a></div>`)+
  (G.length?G.map(([a,L])=>karte(a,L)).join(''):nf.alle.size?'<p class="leer">Mit diesem Filter gibt es hier keine Stimme.</p><button class="mehr" data-x="fil" data-f="alle">Alle Stimmen zeigen</button>':`<p class="leer">${o.autor===null?'Zu diesem Vers gibt es in der Sammlung keine Stimme.':'Diese Stimme führt den Vers nicht an.'}</p>`);
  if(halt)$('#seite').scrollTop=y;else melde(`${kurz(o.b,o.c,o.v)}, ${zahl(nf.alle.size,'Autor','Autoren')}`);
}
function karte(a,L,wo){const m=A[a],{b,c,v,autor}=ort,s=L.map(([o,x])=>ein(o,x,b,c,wo));
  return `<article class="ka">${autor===null?`<h3><a class="wer" href="${url(b,c,v,'?autor='+m.s)}"><i class="pt ${sp(m.l)}"></i>${E(m.n)}</a></h3><p class="kl">${ueber(m)}${L.some(l=>l[0].g)?'. <strong>Ausleger</strong>':''}</p>`:''}${s[0]}${s.length>1?`<button class="mehr" data-x="mehr" aria-expanded="false">${zahl(s.length-1,'weitere Stelle','weitere Stellen')}</button><div class="rest" hidden>${s.slice(1).join('')}</div>`:''}</article>`}
function folge(){const o=ort,m=A[o.autor],L=o.D.filter(drin).flatMap(q=>q.v.map(x=>[q,x])).sort((p,q)=>p[1][0]-q[1][0]);reg={};
  $('#stim').innerHTML=kopfzeile(E(m.n))+`<p class="kl">${ueber(m)}. <a class="link" href="${new URL(`autor/${m.s}/`,ROOT)}">Alle Kapitel dieser Stimme</a></p>`+(L.length?L.map(l=>karte(o.autor,[l],true)).join(''):'<p class="leer">In diesem Kapitel kommt diese Stimme nicht vor.</p>')}

/* Blatt am Handy: ziehen oder tippen */
const setzHoch=h=>{hoch=h;html.style.setProperty('--hoch',h)};
let zug=null;document.addEventListener('pointerdown',e=>{if(eng.matches&&e.target.closest('[data-griff],.leiste')&&!e.target.closest('a')){zug={y:e.clientY,h:hoch,t:Date.now(),w:0,id:e.pointerId}}});
document.addEventListener('pointermove',e=>{if(!zug||e.pointerId!=zug.id)return;const d=zug.y-e.clientY;if(Math.abs(d)>6)zug.w=1;if(zug.w){html.classList.add('zieht');setzHoch(Math.min(.94,Math.max(.1,zug.h+d/innerHeight)))}});
const los=()=>{if(!zug)return;const z=zug;zug=null;html.classList.remove('zieht');if(!z.w)return;const d=hoch-z.h;if(hoch<.32||d<-.12&&z.h<.7&&Date.now()-z.t<260){gehe(url(ort.b,ort.c,0,steht.search),'ersetze');setTimeout(()=>setzHoch(.56),260)}else setzHoch(hoch>.72?.94:.56);zugEnde=Date.now()};let zugEnde=0;
document.addEventListener('pointerup',los);document.addEventListener('pointercancel',los);

/* Gehe zu */
const BA={matth:'mt',mark:'mk',luk:'lk',lukas:'lk',johannes:'joh',jn:'joh',apostelgeschichte:'apg',rom:'roem',roemer:'roem',hebraeer:'hebr',heb:'hebr',off:'offb',offenbarung:'offb'},glatt=s=>s.toLowerCase().replaceAll('ö','oe').replaceAll('ä','ae').replaceAll('ü','ue');
function adresse(q){
  const m=glatt(q).match(/^\s*([1-3]?)\.?\s*([a-z]+)\.?\s*(\d+)?(?:\s*[,.:\s]\s*(\d+))?\s*$/);if(!m)return null;
  const w=m[1]+m[2],k=BA[w]||w,nm=b=>glatt(b.n).replace(/\.\s*/,'');let i=B.findIndex(b=>b.s==k);
  if(i<0&&m[2].length>1)i=B.findIndex(b=>nm(b).startsWith(w));if(i<0)return null;
  let c=+m[3]||0,v=+m[4]||0;if(B[i].c.length==1&&c>1&&!v){v=c;c=1}return c<=B[i].c.length?[i,c,v<=(B[i].c[(c||1)-1][0])?v:0]:null;
}
const wahl=i=>`<h2>${E(B[i].n)}</h2><div class="kaps">${B[i].c.map((_,j)=>`<a href="${url(i,j+1)}">${j+1}</a>`).join('')}</div>`;
async function vorschlag(){
  await grund;const q=$('#q').value.trim(),v=$('#vor');
  if(!q){v.innerHTML=(ort?wahl(ort.b):'')+`<h2>Bücher</h2><div class="bue">${B.map((b,i)=>`<button data-x="buch" data-i="${i}">${E(b.n)}</button>`).join('')}</div>`;return}
  const a=adresse(q),au=A.filter(x=>glatt(x.n).includes(glatt(q))).slice(0,5),s=q.length>2&&!(a&&a[1]);
  v.innerHTML=(a?a[1]?`<a class="vz" href="${url(...a)}"><b>${E(B[a[0]].n)} ${a[1]}${a[2]?','+a[2]:''}</b><span>Öffnen</span></a>`:wahl(a[0]):'')+au.map(x=>`<a class="vz" href="${new URL(`autor/${x.s}/`,ROOT)}"><b><i class="pt ${sp(x.l)}"></i>${E(x.n)}</b><span>${um(x)||'Werk'}</span></a>`).join('')+(s?`<a class="vz" href="${new URL('suche/?q='+encodeURIComponent(q),ROOT)}"><b>„${E(q)}“ suchen</b><span>Im Text und bei den Vätern</span></a>`:'')||'<p class="kl">Dazu gibt es keinen Vorschlag. Versuche eine Stelle wie Joh 1,14.</p>';
}
const oeffne=()=>{$('#q').value='';vorschlag();$('#geh').showModal();$('#q').focus()};
$('#q').addEventListener('input',vorschlag);
$('#geh form').addEventListener('submit',e=>{e.preventDefault();$('#vor a')?.click()});
$('#geh').addEventListener('click',e=>{if(e.target==e.currentTarget)e.currentTarget.close()});
$('#geh').addEventListener('keydown',e=>{if(e.key!='ArrowDown'&&e.key!='ArrowUp')return;const L=[$('#q'),...$$('#vor a,#vor button')],i=L.indexOf(document.activeElement);e.preventDefault();L[Math.min(L.length-1,Math.max(0,i+(e.key=='ArrowDown'?1:-1)))]?.focus()});

/* Suche und Merkliste */
let wort='';
async function suche(){
  const my=lauf,q=(new URLSearchParams(steht.search).get('q')||'').trim(),lo=q.toLowerCase(),e=$('#erg');wort=q;$('#q2').value=q;
  if(q.length<3){e.innerHTML='<p>Gib mindestens drei Buchstaben ein, zum Beispiel Weinstock.</p>';return}
  const au=A.filter(a=>glatt(a.n).includes(glatt(q))).slice(0,9),ak=au.length?`<h2>Autoren</h2><div class="az">${au.map(a=>`<a href="../autor/${a.s}/"><b><i class="pt ${sp(a.l)}"></i>${E(a.n)}</b><span>${ueber(a)}</span></a>`).join('')}</div>`:'';
  e.innerHTML=ak+'<div class="skel"><i></i><i></i><i></i></div>';let T;try{T=await Promise.all(B.map(b=>hol(`b/${b.s}.json`)))}catch{if(my==lauf)e.innerHTML=ak+'<p>Der Bibeltext ließ sich nicht laden. Prüfe die Verbindung.</p>';return}if(my!=lauf)return;
  const R=[];T.forEach((L,b)=>L.forEach(x=>{const i=x.t.toLowerCase().indexOf(lo);if(i>=0||x.g.toLowerCase().includes(lo))R.push([b,x,i])}));const bu=ort?ort.b:R[0]?R[0][0]:0;
  const zeile=([b,x,i])=>`<a class="top weit" href="${url(b,x.c,x.v)}"><span class="n${st(x.a)}">${kurz(b,x.c,x.v)}</span><span>${i<0?E(x.t):E(x.t.slice(0,i))+'<mark>'+E(x.t.slice(i,i+q.length))+'</mark>'+E(x.t.slice(i+q.length))}</span></a>`;
  e.innerHTML=ak+`<h2>${zahl(R.length,'Vers','Verse')} im Neuen Testament</h2>${R.slice(0,60).map(zeile).join('')}${R.length>60?`<button class="mehr" data-x="mehr">Alle ${R.length} zeigen</button><div class="rest" hidden>${R.slice(60).map(zeile).join('')}</div>`:''}<h2>Bei den Vätern</h2><form id="vf"><label for="sb">Stimmen zu</label><select id="sb">${B.map((b,i)=>`<option value="${i}"${i==bu?' selected':''}>${E(b.n)}</option>`).join('')}</select><button>Durchsuchen</button></form><div id="ve"></div>`;melde(zahl(R.length,'Vers','Verse')+' gefunden');
}
async function vsuche(){
  const my=lauf,b=+$('#sb').value,lo=wort.toLowerCase(),e=$('#ve'),n=B[b].c.length,R=[],da=new Set;let f=0;const zeig=()=>{if(my==lauf)e.innerHTML=`<p class="kl"><progress max="${n}" value="${f}" aria-label="Fortschritt"></progress> ${f} von ${n} Kapiteln</p>`};zeig();
  try{for(let i=0;i<n;i+=4)await Promise.all([0,1,2,3].filter(j=>i+j<n).map(async j=>{const c=i+j+1,D=await hol(`d/${B[b].s}-${c}.json`);for(const o of D)for(const x of o.v){const p=x[1].toLowerCase().indexOf(lo),k=o.a+x[1].slice(0,60);if(p<0||da.has(k))continue;da.add(k);const y=[...x];y[3]=x[2]+p;y[4]=y[3]+lo.length;R.push([c,o,y])}f++;zeig()}))}catch{if(my==lauf)e.innerHTML='<p>Ein Kapitel ließ sich nicht laden. Versuche es noch einmal.</p>';return}
  if(my!=lauf)return;reg={};R.sort((p,q)=>q[2][6]-p[2][6]);
  e.innerHTML=`<p class="kl">${zahl(R.length,'Stelle','Stellen')}${R.length>50?', die 50 wichtigsten stehen hier':''}</p>`+R.slice(0,50).map(([c,o,x])=>`<article class="ka"><h3><a class="wer" href="../autor/${A[o.a].s}/"><i class="pt ${sp(A[o.a].l)}"></i>${E(A[o.a].n)}</a></h3><p class="kl">${ueber(A[o.a])}</p>${ein(o,x,b,c,true)}</article>`).join('');melde(zahl(R.length,'Stelle','Stellen')+' gefunden');
}
function liste(){reg={};
  $('#erg').innerHTML=merk.length?`<p>${zahl(merk.length,'Stelle','Stellen')}, nur in diesem Browser gespeichert.</p><div class="tu"><button data-x="allekopie">Alle kopieren</button></div>`+merk.map(k=>`<article class="ka"><h3 class="wer"><i class="pt ${sp(k.l)}"></i>${E(k.a)}</h3>${ein(k.o,k.x,0,0,true,k)}</article>`).join(''):`<p>Noch leer. Tippe bei einer Stelle auf „Merken“, dann findest du sie hier wieder.</p><a class="link" href="${ROOT}">Zu den Kapiteln</a>`;
}
/* Bedienung */
const zitiere=m=>`${m.x[1]}\n(${m.a}, ${m.o.w}${m.o.k&&m.o.k!=m.o.w?', '+m.o.k:''}, zu ${m.n}. ${m.o.u})`;
const kopie=async(b,t)=>{const o=b.textContent;try{await navigator.clipboard.writeText(t);b.textContent='Kopiert';melde('Kopiert')}catch{b.textContent='Ging nicht'}setTimeout(()=>b.textContent=o,1600)};
document.addEventListener('click',async e=>{
  const b=e.target.closest('[data-x]');if(!b)return;const x=b.dataset.x,s=b.closest('.st'),r=s&&reg[s.dataset.r];
  if(x=='gehe')oeffne();if(x=='zu')$('#geh').close();
  if(x=='buch'){$('#vor').innerHTML=wahl(+b.dataset.i)+'<button class="link" data-x="zurueck">Alle Bücher</button>';$('#vor a').focus()}
  if(x=='zurueck'){$('#q').value='';vorschlag();$('#q').focus()}
  if(x=='gr'){const i=GR.indexOf(parseInt(opt.gr)||(eng.matches?19:21))+ +b.dataset.d;if(GR[i]){opt.gr=GR[i]+'px';wende()}}
  if(x=='druck'){$('#dar').hidePopover?.();print()}
  if(x=='nochmal')zustand();
  if(x=='gross'&&Date.now()-zugEnde>300)setzHoch(hoch>.7?.56:.94);
  if(x=='fil'){opt.f=b.dataset.f;lag('opt',opt);ort.jh=0;vers(true);$(`[data-x=fil][data-f=${opt.f}]`)?.focus({preventScroll:true})}
  if(x=='jh'){const j=+b.dataset.j;ort.jh=ort.jh==j?0:j;vers(true);$(`[data-x=jh][data-j="${j||4}"]`)?.focus({preventScroll:true})}
  if(x=='mehr'){const d=b.nextElementSibling;d.hidden=!d.hidden;b.ariaExpanded=!d.hidden;b.dataset.t??=b.textContent;b.textContent=d.hidden?b.dataset.t:'Weniger zeigen'}
  if(x=='lang'){r.auf=!r.auf;if(r.auf){b.ariaBusy=true;const P=await grund;let i=P.length-1;while(P[i]>r.o.p)i--;try{const T=await hol(`t/${i}.json`);s.querySelector('.z').innerHTML=lang(T[r.o.p-P[i]],r.x)}catch{r.auf=false;melde('Die lange Fassung ließ sich nicht laden')}b.ariaBusy=false}else s.querySelector('.z').innerHTML=zitat(r.x);b.textContent=r.auf?'Kürzer':'Im Zusammenhang';b.ariaExpanded=r.auf;if(!r.auf)s.scrollIntoView({block:'nearest'})}
  if(x=='merk'){const da=merk.some(k=>k.id==r.id);merk=da?merk.filter(k=>k.id!=r.id):[...merk,r.m];lag('merk',merk);b.ariaPressed=!da;b.textContent=da?'Merken':'Gemerkt';melde(da?'Von der Merkliste genommen':'Gemerkt');mz()}
  if(x=='kopie')kopie(b,zitiere(r.m));if(x=='allekopie')kopie(b,merk.map(zitiere).join('\n\n'));
});
document.addEventListener('change',e=>{const t=e.target;if(t.id=='ord'){opt.o=t.value;lag('opt',opt);vers(true)}if(t.id=='og'){opt.g=t.checked;wende()}if(t.id=='oz'){opt.z=t.checked;wende()}if(t.name=='ot'){opt.t=t.value;wende()}});
document.addEventListener('submit',e=>{if(e.target.id=='sf'){e.preventDefault();const q=$('#q2').value,a=adresse(q);$('#q2').blur();gehe(a&&a[1]?url(...a):new URL('suche/?q='+encodeURIComponent(q.trim()),ROOT))}if(e.target.id=='vf'){e.preventDefault();vsuche()}});
document.addEventListener('keydown',e=>{
  if(e.target.matches('input,select,textarea')||e.altKey||$('#geh').open)return;
  if(e.key=='/'||(e.metaKey||e.ctrlKey)&&e.key=='k'){e.preventDefault();return oeffne()}if(e.metaKey||e.ctrlKey)return;
  if(ort&&(e.key=='ArrowRight'||e.key=='ArrowLeft')){const h=verse(),d=e.key=='ArrowRight'?1:-1;for(let v=ort.v+d;v>0&&v<=ort.T.length;v+=d)if(!h||h.has(v)){e.preventDefault();const u=new URL(steht);u.hash=v;return gehe(u,ort.v?'ersetze':'push')}}
  if(ort?.v&&e.key=='Escape'&&!$('#dar').matches(':popover-open')){const u=new URL(steht);u.hash='';gehe(u.href.replace(/#$/,''),'ersetze')}
});
eng.addEventListener('change',wende);
mz();const a0=ohne(steht)==ROOT.href&&alt(location.hash);if(a0)location.replace(a0);else{aufbau();if(+location.hash.slice(1))html.classList.add('blatt-zu');zustand(true)}
if('serviceWorker'in navigator&&(location.protocol=='https:'||location.hostname=='localhost'))addEventListener('load',()=>navigator.serviceWorker.register(new URL('sw.js',ROOT)).catch(()=>{}));
}
