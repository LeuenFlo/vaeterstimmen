'use strict';
// Väterstimmen. Jede Adresse ist eine fertige HTML-Seite. Dieses Skript ergänzt Stimmen, Suche, Merkliste und weiche Seitenwechsel.
{
const ROOT=new URL('.',document.currentScript.src),$=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)],html=document.documentElement;
const E=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const lag=(k,v)=>{try{if(v===undefined)return JSON.parse(localStorage.getItem('vs.'+k));localStorage.setItem('vs.'+k,JSON.stringify(v))}catch{return null}};
const puffer={},hol=u=>puffer[u]??=fetch(new URL(u,ROOT)).then(r=>{if(!r.ok)throw Error(r.status);return r.json()}).catch(e=>{delete puffer[u];throw e});
const seiten=new Map,holSeite=u=>{if(!seiten.has(u))seiten.set(u,fetch(u,{cache:'no-cache'}).then(r=>{if(!r.ok)throw Error(r.status);return r.text()}).catch(e=>{seiten.delete(u);throw e}));return seiten.get(u)};
const zahl=(n,a,b)=>n.toLocaleString('de-CH')+'\u00a0'+(n==1?a:b),eng=matchMedia('(max-width:859px)'),breit=matchMedia('(min-width:1000px)'),ruhig=matchMedia('(prefers-reduced-motion:reduce)');
const st=n=>n<1?0:n<3?1:n<6?2:n<10?3:n<16?4:n<26?5:6,sp=l=>l=='g'||l=='l'?l:'o',um=a=>a.y?'†\u00a0um\u00a0'+a.y:'',ueber=a=>[E(a.d),um(a)].filter(Boolean).join(', ');
let B,A,an={},ort=null,lauf=0,merk=lag('merk')||[];
const opt=Object.assign({g:false,t:'',gr:'',u:''},lag('opt')||{});
const grund=Promise.all([hol('buecher.json'),hol('autoren.json'),hol('kapitel.json')]).then(([b,a,s])=>{B=b;A=a;A.forEach((x,i)=>an[x.s]=i);return s});
const kurz=(b,c,v)=>`${B[b].k} ${c}${v?','+v:''}`,url=(b,c,v,q='')=>new URL(`${B[b].s}/${c}/${q}${v?'#'+v:''}`,ROOT).href;
// Adressen der ersten Fassung (#roem-8-28) weiter annehmen
const alt=h=>{const m=(h||'').match(/^#([1-3]?[a-z]+)-(\d+)(?:-(\d+))?$/);if(m)return new URL(`${m[1]}/${m[2]}/${m[3]?'#'+m[3]:''}`,ROOT).href;const s=(h||'').match(/^#stimme-(.+)$/);if(s)return new URL(`autor/${s[1]}/`,ROOT).href;const p={'#stimmen':'autoren/','#merkliste':'merkliste/','#suche':'suche/','#ueber':'hinweise/','#start':''}[h];return p===undefined?null:new URL(p,ROOT).href};
const melde=t=>{$('#melde').textContent=t};

/* Feste Teile: Gehe-zu-Dialog, Meldungen */
document.body.insertAdjacentHTML('beforeend',`<div id="melde" class="sr" role="status"></div><div id="buehne" aria-hidden="true" inert></div>
<dialog id="geh" aria-label="Stelle, Wort oder Vater suchen"><form method="dialog"><label class="sr" for="q">Stelle, Wort oder Vater</label><input id="q" type="search" placeholder="Röm 8,28, Weinstock, Augustinus …" autocomplete="off" spellcheck="false" enterkeyhint="go"><button value="zu" aria-label="Schließen" type="button" data-x="zu">Schließen</button></form><div id="vor"></div></dialog>`);
const GR=[17,19,21,23,26,30],grad=()=>GR.indexOf(parseInt(opt.gr)||(eng.matches?19:21)),STD='menge',UE={'':'Menge-Bibel 1939',elberfelder:'Elberfelder Bibel 1905',leonberger:'Leonberger Bibel 2017',zuercher:'Zürcher Bibel 1931',luther:'Lutherbibel 1912',vulgata:'Vulgata Clementina 1592'},SPL={vulgata:'la'};
if(!(opt.u in UE))opt.u=''; // auch wer Menge schon gewählt hatte
delete opt.n;
const wende=()=>{html.classList.toggle('gk',opt.g);html.classList.toggle('ueb',!!opt.u);opt.t?html.dataset.theme=opt.t:delete html.dataset.theme;opt.gr?html.style.setProperty('--gr',opt.gr):html.style.removeProperty('--gr');lag('opt',opt);einst()};
/* Einstellungen: eine eigene Seite, jede Änderung gilt sofort */
function einst(){
  if(!$('#gz'))return;const i=grad();$('#gz').textContent=GR[i]+'';$('[data-d="-1"]').disabled=i==0;$('[data-d="1"]').disabled=i==GR.length-1;$('#og').checked=opt.g;$$('[name=ot]').forEach(r=>r.checked=r.value==opt.t);const w=opt.u||STD;$$('[name=ou]').forEach(r=>r.checked=r.value==w);$$('.prob [data-u]').forEach(q=>q.classList.toggle('an',q.dataset.u==w));
}
// Gewählte Übersetzung in den Lesetext setzen. Ohne Verbindung bleibt die Standardübersetzung stehen.
async function uebers(o){
  if(o.u===opt.u)return;const u=opt.u,F=$('.fl');let U=null;if(u)try{U=(await hol(`u/${u}/${B[o.b].s}.json`))[o.c-1]}catch{melde('Die gewählte Übersetzung ließ sich nicht laden.')}
  if(ort!=o)return;o.u=u;
  if(U)o.T.forEach(x=>{const e=vEl(x.v),t=U[x.v-1]||'',n=document.createElement(t?'span':'em');if(t)n.className='t';x.t=n.textContent=t||'In dieser Ausgabe steht dieser Vers nicht für sich.';e.querySelector('.t,em').replaceWith(n);e.classList.toggle('w',dicht(x))});
  F.dataset.u=u;F.lang=U&&SPL[u]||'de';o.ausg=U?u:'';const q=$('.ueq a');if(q)q.textContent=UE[o.ausg];
}
wende();
const mz=()=>$$('.mz').forEach(e=>{e.textContent=merk.length;e.hidden=!merk.length});

/* Seitenwechsel */
$$('head link').forEach(l=>l.href=l.href); // Adressen festhalten, bevor sich die Seitenadresse ändert
const lagen=new Map;history.scrollRestoration='manual';
const ziel=u=>{u=new URL(u,location);return u.origin==ROOT.origin&&u.pathname.startsWith(ROOT.pathname)&&!/\.\w+$/.test(u.pathname)?u:null};
const ohne=u=>u.origin+u.pathname;let steht=new URL(location);
// Lage: Pixel und dazu der oberste sichtbare Vers, damit die Stelle auch nach einem Wechsel der Übersetzung stimmt
const merkLage=()=>{const k=kopfH(),e=ort&&!ort.v&&$$('.v').find(x=>x.getBoundingClientRect().bottom>k+8);lagen.set(steht.href,{y:scrollY,v:scrollY>0&&e?+e.dataset.v:0,d:e?e.getBoundingClientRect().top:0})};
const zurLage=u=>{const l=lagen.get(u.href),e=l?.v&&vEl(l.v);scrollTo(0,e?scrollY+e.getBoundingClientRect().top-l.d:l?.y||0)};
async function gehe(u,art='push',stein){
  u=new URL(u);const my=++lauf;filmZu();merkLage();
  if(ohne(u)==ohne(steht)){if(art=='ersetze')history.replaceState(history.state,'',u);else if(art!='pop')history.pushState({z:[...(history.state?.z||[]),steht.href]},'',u);const q=u.search!=steht.search;steht=u;zaehle();return zustand(q)}
  html.classList.add('laedt');let t;const kb=opt.u&&(u.pathname.slice(ROOT.pathname.length).match(/^([^/]+)\/\d+\/$/)||[])[1];try{[t]=await Promise.all([holSeite(ohne(u)),kb&&hol(`u/${opt.u}/${kb}.json`).catch(()=>{})])}catch{html.classList.remove('laedt');if(my==lauf)location.href=u;return}
  if(my!=lauf)return;html.classList.remove('laedt');
  const doc=new DOMParser().parseFromString(t,'text/html');
  // Neue Fassung der Webseite: einmal ganz laden, damit Programm und Seiten zusammenpassen
  const fas=d=>d.querySelector('script[src*="app.js?"]')?.getAttribute('src').split('?')[1];if(fas(doc)!=fas(document)){location.href=u;return}
  const tausch=async()=>{if(art!='pop')history.pushState(null,'',u);steht=u;document.title=doc.title;$('#ort').innerHTML=doc.querySelector('#ort').innerHTML;$('.re nav').innerHTML=doc.querySelector('.re nav').innerHTML;$('#inhalt').replaceWith(document.adoptNode(doc.querySelector('#inhalt')));$('#home').setAttribute('href',ROOT.href);const za=$('#aa');za.setAttribute('href',new URL('einstellungen/',ROOT).href);doc.querySelector('#aa[aria-current]')?za.setAttribute('aria-current','page'):za.removeAttribute('aria-current');mz();aufbau();if(ort&&ort.u!==opt.u)await uebers(ort);if(my!=lauf)return;art=='pop'?zurLage(u):scrollTo(0,0);zaehle();zustand(true)};
  if(document.startViewTransition&&!ruhig.matches){if(!doc.querySelector('.blatt1'))stein=null;if(stein)stein.style.viewTransitionName='blatt';html.classList.toggle('auf',!!stein);const vt=document.startViewTransition(tausch);vt.finished.finally(()=>{if(stein)stein.style.viewTransitionName='';if(my==lauf)html.classList.remove('auf')});vt.ready.catch(()=>{})}else await tausch();
  if(art!='pop'){$('#inhalt').focus({preventScroll:true});melde(document.title.replace(/ – Väterstimmen$/,''))}
}
let kam=false,hart=false;addEventListener('popstate',e=>{hart=!!e.hasUAVisualTransition;gehe(location.href,'pop')});
// Tiefe einer Adresse auf derselben Seite: Text, Vers, Stimme oder Vater, Werk, Kapitel
const tiefe=u=>{const q=u.searchParams;return +u.hash.slice(1)>0?q.has('lies')?2:1:q.has('kap')?2:q.has('werk')?1:0};
// Nach oben: liegt das Ziel im Verlauf, dorthin zurück, sonst Adresse ersetzen
const hoch=u=>{u=new URL(u,steht);const z=history.state?.z||[],i=z.lastIndexOf(u.href);i<0?gehe(u,'ersetze'):history.go(i-z.length)};
document.addEventListener('click',e=>{
  const a=e.target.closest('a[href]');if(!a||a.dataset.x||e.defaultPrevented||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||e.button||a.target||a.classList.contains('sprung'))return;
  if(getSelection().type=='Range'&&a.classList.contains('v'))return e.preventDefault();
  const u=ziel(a.href);if(!u)return;e.preventDefault();$('#geh').close();
  if($('#gz')&&a.matches('.zu,.zur')&&kam)return history.back();if(u.pathname.endsWith('/einstellungen/'))kam=!$('#gz')||kam;
  const kap=/^[^/]+\/\d+\/$/.test(u.pathname.slice(ROOT.pathname.length));if(kap&&!u.search&&steht.search.includes('autor=')&&(a.closest('#ort,.weiter,.nb')))u.search=steht.search;
  if(ohne(u)==ohne(steht)){const n=tiefe(u),j=tiefe(steht);return n<j?hoch(u):gehe(u,n>j||!n&&a.dataset.zu===undefined?'push':'ersetze')}
  gehe(u,'push',a.closest('.regal,.raster,.spalten')?a:null);
});
const vorab=e=>{const a=e.target.closest?.('a[href]');if(!a||navigator.connection?.saveData)return;const u=ziel(a.href);if(u&&ohne(u)!=ohne(steht))holSeite(ohne(u)).catch(()=>{})};
document.addEventListener('pointerdown',vorab,{passive:true});let warte;document.addEventListener('pointerover',e=>{clearTimeout(warte);if(e.pointerType=='mouse')warte=setTimeout(()=>vorab(e),90)},{passive:true});

/* Kapitel: Lesetext und Versüberblick */
// Steine der Startseite so groß wie möglich, ohne dass man scrollen muss
function aufbau(){
  landen();const l=$('.lesen');ort=null;buch=null;html.classList.remove('vers-auf','werk-auf');
  if(l)ort={b:+l.dataset.b,c:+l.dataset.c,v:0,autor:null,T:$$('.v').map(e=>({v:+e.dataset.v,a:+e.dataset.a,t:e.querySelector('.t')?.textContent||e.querySelector('em').textContent,g:e.querySelector('.gk')?.textContent||'',n:e.querySelector('.gk')?.dataset.n}))};
}
const datei=o=>`v/${B[o.b].s}-${o.c}.json`,vEl=v=>$(`.v[data-v="${v}"]`),kopfH=()=>$('#kopf').offsetHeight;
const verse=()=>ort.autor===null||!ort.D?null:new Set(ort.D.filter(o=>o.a===ort.autor).flatMap(o=>o.v.map(x=>x[0])));
// Kommentarstelle: Das Werk behandelt dieses Buch. Rückgriff: Der Vers kommt in einem anderen Werk vor.
const ausleger=v=>new Set(ort.D.filter(o=>o.g&&o.v.some(x=>x[0]==v)).map(o=>o.a));
const zahlen=L=>{const K=L.flatMap(q=>q.K),a=K.filter(k=>k.o.g).length;return[a,K.length-a]}; // Kommentarstellen und Rückgriffe
const art2=(a,b)=>[a&&zahl(a,'Kommentarstelle','Kommentarstellen'),b&&zahl(b,'Rückgriff','Rückgriffe')].filter(Boolean);
// Autoren eines Verses: zuerst die Ausleger, dann nach Todesjahr. Die Punkte am Rand stehen in derselben Reihenfolge.
const zeitlich=(p,q)=>p==q?0:(A[p].y||9999)-(A[q].y||9999)||(A[p].n<A[q].n?-1:1);
const autoren=(v,G=ausleger(v))=>[...new Set(ort.D.filter(o=>o.v.some(x=>x[0]==v)).map(o=>o.a))].sort((p,q)=>G.has(q)-G.has(p)||zeitlich(p,q));
async function zustand(neu){
  await grund;const art=$('#inhalt').dataset.art;
  if(art=='merkliste')return liste();if(art=='suche')return suche();
  if(art=='einstellungen')return einst();if(art=='start')return;
  if($('#werk'))return werk();
  if(!ort)return;await uebers(ort);if(!ort)return;const o=ort,href=steht.href,gilt=()=>ort==o&&steht.href==href,par=new URLSearchParams(steht.search),s=par.get('autor'),au=s in an?an[s]:null,li=(par.get('lies')||'').match(/^(.+)\.(\d+)$/),h=+steht.hash.slice(1)||0,v=o.T.some(x=>x.v==h)?h:0;
  const lade=()=>hol(datei(o)).then(D=>{o.D=D}),oh=hart;hart=false;
  // Beim Antippen kurz auf die Stimmen warten, damit Vers und Punkte zusammen losgehen
  if(v&&!o.D){await Promise.race([lade().catch(()=>{}),new Promise(f=>setTimeout(f,neu?0:350))]);if(!gilt())return}
  const vor=o.v,wechsel=vor!=v,gleich=o.autor===au,la=v&&li&&li[1]in an?an[li[1]]:null,ln=li?li[2]-1:0,bild=!neu&&!oh&&!vor!=!v&&la===null?knips(!!vor,vor||v):landen();
  if(v&&!vor){o.lage=neu?null:scrollY;o.start=v}
  o.v=v;o.autor=au;if(wechsel||!gleich){o.jh=0;o.x={}}
  const war=o.la??null;o.la=la;o.ln=ln
  lag('ort',{h:url(o.b,o.c,v),n:kurz(o.b,o.c,v)});document.title=(v?kurz(o.b,o.c,v):`${B[o.b].n} ${o.c} mit den Kirchenvätern`)+' – Väterstimmen';
  html.classList.toggle('vers-auf',!!v);const vc=$('.vc'),ka=$('.ka1');vc.hidden=!v;vc.textContent=v?'V.\u00a0'+v:'';ka.href=url(o.b,o.c,0,au!==null?'?autor='+s:'');ka.classList.toggle('da',!v);kopfzeile(ortName(o.b,o.c,v),v&&(la===null?ka.href:vurl(v)));if(!v)$('.vp').innerHTML='';
  if(v){html.classList.add('kennt');lag('kennt',1);wechsel||!gleich?vers():stimme();if(wechsel&&la===null)scrollTo(0,0);else if(war!==null&&la===null&&!breit.matches)scrollTo(0,lagen.get(steht.href)||0)}
  else{zeichne();$('#stim').innerHTML='';if(vor){const z=o.start==vor&&gleich?o.lage:null;scrollTo(0,z??scrollY+vEl(vor).getBoundingClientRect().top-kopfH()-60)}}
  if(bild)fliegen(bild,vor||v);
  if(wechsel&&!neu)(v?$('#stim h1'):vEl(vor)).focus({preventScroll:true});else if(!neu&&v&&la!==war)(la===null||breit.matches?$(`#stim [data-r="${la===null?war:la+(o.ln?'-'+o.ln:'')}"]`):$('.les h2'))?.focus({preventScroll:true});
  if(wechsel&&v&&la===null)melde(`${kurz(o.b,o.c,v)}, ${zahl(o.T.find(x=>x.v==v).a,'Stimme','Stimmen')}`);
  if(!v&&au===null){if(!o.D&&!navigator.connection?.saveData)(window.requestIdleCallback||setTimeout)(()=>{if(ort==o)lade().catch(()=>{})},{timeout:2000});return}
  if(o.D)return;
  try{await lade()}catch{if(gilt()&&v)$('#stim .sc').innerHTML='<p class="leer">Die Stimmen ließen sich nicht laden. Prüfe die Verbindung.</p><button class="mehr" data-x="nochmal">Nochmals laden</button>';return}
  if(gilt()){landen();v?vers():zeichne()}
}
// Handy: im Kopf stehen nur ein Pfeil zurück und die Stelle
const ortName=(b,c,v)=>{const x=B[b],n=x.n.length>12?x.k:x.n;return n+(x.c.length>1?` ${c}`+(v?','+v:''):v?' '+(x.n.length>12?`${c},`:'')+v:'')};
function kopfzeile(t,u){const z=$('.zur');if(!z)return;z.dataset.h??=z.getAttribute('href');$('.tit').textContent=t;u?z.href=u:z.setAttribute('href',z.dataset.h)}
function zeichne(){
  const o=ort,n=$('#nur'),h=verse();n.hidden=o.autor===null;$('#text').classList.toggle('gefiltert',!n.hidden);$$('.dt .an').forEach(e=>e.classList.remove('an'));if(n.hidden)return;
  const m=A[o.autor];n.innerHTML=`<span>Nur <a href="${new URL(`autor/${m.s}/`,ROOT)}">${E(m.n)}</a>${h?', '+zahl(h.size,'Vers','Verse'):''}</span><a href="${url(o.b,o.c)}" data-zu>Alle zeigen</a>`;
  h?.forEach(v=>vEl(v)?.querySelectorAll('.dt i')[autoren(v).indexOf(o.autor)]?.classList.add('an'));
}

/* Übergang: Der Vers gleitet an seinen Platz, jeder Punkt wandert in sein Jahrhundert. Zurück wird nur weich überblendet. */
let laeufe=[],ziele=[],uhr=0;const buehne=$('#buehne');
const landen=()=>{clearTimeout(uhr);laeufe.forEach(a=>a.cancel());laeufe=[];ziele.forEach(e=>e.style.visibility='');ziele=[];buehne.replaceChildren()};
const lauf1=(e,k,o)=>laeufe.push(e.animate(k,{fill:'both',easing:'ease-out',...o}));
const teile=(ov,v)=>{const w=ov?$('#stim'):vEl(v);return{text:w.querySelector(ov?'.vt':'.t'),punkte:[...w.querySelectorAll(ov?'.jp i':'.dt i')].map((e,x)=>[ov?+e.dataset.i:x,e])}};
const sicht=e=>{const r=e.getBoundingClientRect();return r.height&&r.bottom>0&&r.top<innerHeight?r:null};
function messen(t){
  const worte=[],g=document.createRange(),n=t.text.firstChild;
  for(const m of n.data.matchAll(/\S+/g)){g.setStart(n,m.index);g.setEnd(n,m.index+m[0].length);const c=g.getClientRects()[0];if(c)worte.push({t:m[0],x:c.x,y:c.y,h:c.height})}
  return{worte,punkte:new Map(t.punkte.map(([i,e])=>[i,e.getBoundingClientRect()]))};
}
// Sichtbare Teile der alten Ansicht als Bild behalten
function knips(ov,v){
  landen();if(ruhig.matches||!document.body.animate)return null;const t=teile(ov,v);if(!t.text)return null;
  const bild=document.createElement('div');bild.className=ov?$('#stim').className.replace('vers','')+' bild':'lesen'+($('#text').classList.contains('gefiltert')?' gefiltert':'');
  for(const e of $$(ov?breit.matches?'#stim .ba,#stim .rt':'#stim .bk,#stim .vs,#stim .kn,#stim .jr,#stim .bar,#stim .les':'#text>h1,#text>.hin,#text>.nur:not([hidden]),.v,#kap,.weiter')){
    const r=sicht(e);if(!r)continue;const k=e.cloneNode(true);if(!ov&&e.dataset.v==v)k.querySelectorAll('.t,.dt').forEach(x=>x.style.visibility='hidden');
    for(const x of[k,...k.querySelectorAll('[id],[data-v]')]){x.removeAttribute('id');x.removeAttribute('data-v')}
    Object.assign(k.style,{position:'absolute',margin:0,left:r.x+'px',top:r.y+'px',width:r.width+'px',maxWidth:'none'});if(ov&&breit.matches){k.style.height=r.height+'px';k.dataset.y=e.querySelector('.bs,.sc').scrollTop}bild.append(k)}
  return{m:messen(t),bild};
}
function fliegen(f,v){
  const ov=!!ort.v;buehne.replaceChildren(f.bild);f.bild.querySelectorAll('[data-y]').forEach(k=>k.querySelector('.bs,.sc').scrollTop=k.dataset.y);
  if(!ov){lauf1(f.bild,[{opacity:1},{opacity:0}],{duration:160});
    for(const e of $$('#text>*:not(.fl),.v')){if(!sicht(e))continue;const da=+e.dataset.v==v;lauf1(e,[{opacity:0},{opacity:1}],da?{duration:200,delay:60}:{duration:340,delay:130})}
    const p={backgroundColor:'var(--pan)',boxShadow:'0 0 0 8px var(--pan)'};lauf1(vEl(v),[p,{...p,offset:.45},{backgroundColor:'transparent',boxShadow:'0 0 0 8px transparent'}],{duration:1100,easing:'ease-in-out'});
    uhr=setTimeout(landen,1150);return}
  const t=teile(true,v),n=messen(t),a=f.m.worte,z=n.worte,ease='cubic-bezier(.45,.05,.15,1)',zeile=(L,i)=>new Set(L.slice(0,i+1).map(w=>Math.round(w.y/6))).size;
  lauf1(f.bild,[{opacity:1},{opacity:0}],{duration:160});
  const flug=(e,p,q,delay,duration)=>{e.style.left=q.x+'px';e.style.top=q.y+'px';buehne.append(e);lauf1(e,[{transform:`translate(${p.x-q.x}px,${p.y-q.y}px) scale(${(p.height||p.h)/(q.height||q.h)})`},{transform:'none'}],{duration,delay,easing:ease})};
  if(a.length==z.length&&z.length){const c=getComputedStyle(t.text);
    z.forEach((w,i)=>{const e=document.createElement('b');e.textContent=w.t;e.style.cssText=`font:${c.font};line-height:${w.h}px`;flug(e,a[i],w,0,400);if(zeile(a,i)!=zeile(z,i))lauf1(e,[{opacity:1},{opacity:0,offset:.35},{opacity:0,offset:.6},{opacity:1}],{duration:400,easing:'linear'})});ziele.push(t.text)}
  t.punkte.forEach(([i,e],x)=>{const p=f.m.punkte.get(i),q=n.punkte.get(i);if(!p?.height||!q.height)return;const u=document.createElement('u');u.style.cssText=`width:${q.width}px;height:${q.height}px;background:${getComputedStyle(e).backgroundColor};box-shadow:${getComputedStyle(e).boxShadow}`;flug(u,p,q,50+150*x/t.punkte.length,430);ziele.push(e)});
  ziele.forEach(e=>e.style.visibility='hidden');
  for(const e of $$('#stim .bk,#stim .kn,#stim .jr,#stim h1,#stim .anz,#stim .sc'))lauf1(e,[{opacity:0},{opacity:1}],{duration:260,delay:e.matches('.sc,.anz')?240:90});
  uhr=setTimeout(landen,650);
}
for(const e of['wheel','touchmove'])addEventListener(e,()=>{if(laeufe.length&&ort?.v)landen()},{passive:true});

/* Stellen */
let reg={},rn=0;
const zitat=x=>{const[,t,s,a,z]=x,p=a-s,q=z-s;return `<p>${s?'… ':''}${E(t.slice(0,p))}<mark>${E(t.slice(p,q))}</mark>${E(t.slice(q))}${x[5]&&!/[.!?“"]$/.test(t)?' …':''}</p>`.replaceAll('\n\n',' ')};
const titel=o=>E(o.w)+(o.k&&o.k!=o.w?(/^\d/.test(o.k)?', ':'. ')+E(o.k):'');
function ein(m,wo=true){
  const n=++rn,{o,x}=m,da=merk.some(k=>k.id==m.id);reg[n]=m;
  return `<div class="st" data-r="${n}"><p class="kl"><a class="wo" href="${E(m.h[0]=='#'?alt(m.h):m.h)}">${E(m.n)}</a></p><div class="z">${zitat(x)}</div><p class="kl">${titel(o)}</p><div class="tu">${m.h.includes('lies=')?`<a href="${E(m.h)}">Im Zusammenhang</a>`:''}<button data-x="merk" aria-pressed="${da}">${da?'Gemerkt':'Merken'}</button><button data-x="kopie">Kopieren</button></div></div>`;
}
// Eine Stelle für Merkliste und Kopie: Satz mit etwas Umgebung. x = [Vers, Text, Beginn, Markierung von, bis, gekürzt, Rang]
function stueck(o,b,c,v,t,a,z,h,rang=0,s0=0){
  let p=Math.max(0,a-220),q=Math.min(t.length,z+320);if(p)p=t.indexOf(' ',p)+1;if(p>a)p=a;if(q<t.length)q=Math.max(z,t.lastIndexOf(' ',q));
  return{id:`${B[b].s}-${c}-${v}|${o.u.split('#')[1]||o.i}|${o.p}`,h,n:kurz(b,c,v),a:A[o.a].n,l:A[o.a].l,o:{w:o.w,k:o.k||'',u:o.u},x:[v,t.slice(p,q),s0+p,s0+a,s0+z,+(q<t.length),rang]};
}
const datum=a=>a.y?Math.ceil(a.y/100):99;
const jt=j=>j==99?'Ohne Datum':j+'. Jahrhundert',hatUm=a=>[E(a.d),um(a)].filter(Boolean).join(', ');
// Ganzes Kapitel eines Vaters: Absätze, Überschriften beginnen mit „# “
async function kapitel(i){const P=await grund;let l=0,h=P.length-1;while(l<h){const m=l+h+1>>1;P[m]<=i?l=m:h=m-1}return(await hol(`k/${l}.json`))[i-P[l]]}
function absaetze(T,M,p0){
  return T.map((t,i)=>{if(t.startsWith('# '))return`<h4>${E(t.slice(2))}</h4>`;let r='',p=0;
    for(const[a,z]of(M?.get(i)||[]).sort((p,q)=>p[0]-q[0])){if(z<=p)continue;r+=E(t.slice(p,Math.max(a,p)))+`<mark>${E(t.slice(Math.max(a,p),z))}</mark>`;p=z}
    return`<p${M?.has(i)?` class="da"${i==p0?' id="hier"':''}`:''}>${r+E(t.slice(p))}</p>`}).join('');
}
const wartet='<div class="skel" aria-hidden="true"><i></i><i></i></div>',fehlt='<p class="leer">Der Text ließ sich nicht laden. Prüfe die Verbindung.</p><button class="mehr" data-x="nochmal">Nochmals laden</button>';
// Alle Stellen eines Autors zu einem Vers, je Kapitel eine, wichtigste zuerst
function stellen(D,v,a){
  const m=new Map;for(const o of D)if(a===undefined||o.a===a)for(const x of o.v)if(x[0]==v){let f=m.get(o.a);if(!f)m.set(o.a,f=new Map);const k=f.get(o.i);if(!k)f.set(o.i,{o,x,alle:[[o,x]]});else{k.alle.push([o,x]);if(x[3]>k.x[3]){k.o=o;k.x=x}}}
  return new Map([...m].map(([a,f])=>[a,[...f.values()].sort((p,q)=>q.x[3]-p.x[3])]));
}
const vurl=(v,a=null,n=0)=>{const q=new URLSearchParams;if(ort.autor!==null)q.set('autor',A[ort.autor].s);if(a!==null)q.set('lies',A[a].s+'.'+(n+1));return url(ort.b,ort.c,v,q.size?'?'+q:'')};
// Griechisch im geöffneten Vers: Wo NA28 anders liest, ist das Wort gepunktet unterstrichen und zeigt ein Schild
const griech=x=>{let i=0,h='';for(const[a,b,t]of JSON.parse(x.n||'[]')){h+=E(x.g.slice(i,a))+`<span class="lw" role="button" tabindex="0" data-t="${E(t)}" aria-description="${t?'NA28: '+E(t):'fehlt in NA28'}">${E(x.g.slice(a,b))}</span>`;i=b}return h+E(x.g.slice(i))};
let schildZeit,maus=false;
const schildZu=()=>{clearTimeout(schildZeit);$('#lw')?.remove();$('.lw.an')?.classList.remove('an')};
const schild=w=>{
  clearTimeout(schildZeit);if(w.classList.contains('an'))return;schildZu();const p=w.parentNode,t=w.dataset.t;w.classList.add('an');
  p.insertAdjacentHTML('beforeend',`<span id="lw" lang="de" aria-hidden="true">${t?`NA28 <span${t[0]=='V'?'':' lang="grc"'}>${E(t)}</span>`:'fehlt in NA28'}</span>`);
  const s=$('#lw'),k=p.getBoundingClientRect(),R=[...w.getClientRects()],r=R[0],u=R.at(-1);
  s.style.left=Math.max(0,Math.min(r.left-k.left+r.width/2-s.offsetWidth/2,k.width-s.offsetWidth))+'px';
  s.style.top=(r.top-s.offsetHeight<kopfH()?u.bottom-k.top+5:r.top-k.top-s.offsetHeight-3)+'px';
};
document.addEventListener('pointerdown',e=>{maus=e.pointerType=='mouse'},{passive:true});
document.addEventListener('pointerover',e=>{if(e.pointerType!='mouse')return;const w=e.target.closest?.('.lw');if(w)schild(w);else if(e.target.closest?.('#lw'))clearTimeout(schildZeit);else if($('#lw')){clearTimeout(schildZeit);schildZeit=setTimeout(schildZu,140)}},{passive:true});
document.addEventListener('click',e=>{const w=e.target.closest('.lw');if(w)w.classList.contains('an')&&!maus?schildZu():schild(w);else if(!e.target.closest('#lw'))schildZu()});
document.addEventListener('focusin',e=>{if(e.target.matches('.lw:focus-visible'))schild(e.target)});
document.addEventListener('focusout',e=>{if(e.target.matches('.lw'))schildZu()});
document.addEventListener('keydown',e=>{const w=$('#lw');if(w&&e.key=='Escape'){e.stopImmediatePropagation();e.preventDefault();schildZu()}else if(e.target.matches?.('.lw')&&(e.key=='Enter'||e.key==' ')){e.preventDefault();w?schildZu():schild(e.target)}},true);
// Bericht als PDF: Der neue Tab muss sofort beim Klick aufgehen, sonst sperrt ihn der Browser. Gebaut wird hier, bericht.js lädt erst jetzt.
async function pdf(b){
  if(b.disabled||!ort?.D||!ort.v)return;const o=ort,v=o.v,x=o.T.find(x=>x.v==v),w=open('','_blank'),nur=!!b.dataset.g,name=`${B[o.b].n} ${o.c},${v}`;b.disabled=true;
  if(w){w.document.title=name;w.document.body.innerHTML='<p style="font:20px Georgia,serif;text-align:center;margin-top:38vh">Bericht wird erstellt …</p>'}
  try{
    const M=stellen(o.D,v),L=[...M].sort(([p],[q])=>zeitlich(p,q)).flatMap(([a,K])=>K.map((k,i)=>({o:k.o,x:k.alle.map(([s,x])=>[s.p,x[1],x[2]]),u:url(o.b,o.c,v,`?lies=${A[a].s}.${i+1}`)})).sort((p,q)=>p.o.n-q.o.n||p.o.j-q.o.j)).filter(e=>!nur||e.o.g);
    const{bericht}=await import(new URL('bericht.js',ROOT)),{blob}=await bericht({ROOT,buch:B[o.b].n,c:o.c,v,text:x.t,griechisch:x.g,ausgabe:UE[o.ausg||'']+(o.ausg=='leonberger'?', CC BY-NC-ND':''),A,L,adresse:url(o.b,o.c,v),kapitel});
    // Mit Service Worker bekommt das PDF eine richtige Adresse und damit beim Speichern einen Namen
    let u=URL.createObjectURL(blob);const datei=name.replace(/ä/g,'ae').replace(/ö/g,'oe').replace(/ü/g,'ue').replace(/[^\w]+/g,'-')+(nur?'-Kommentarstellen':'')+'.pdf';
    if(navigator.serviceWorker?.controller)try{const c=await caches.open('bericht'),z=new URL('bericht/'+datei,ROOT).href;for(const k of(await c.keys()).slice(0,-4))await c.delete(k);await c.put(z,new Response(blob,{headers:{'Content-Type':'application/pdf','Content-Length':blob.size,'Content-Disposition':`inline; filename="${datei}"`}}));u=z}catch{}
    if(w&&!w.closed)w.location.replace(u);else if(!w){const a=document.createElement('a');a.href=u;a.download=datei;a.click()}
  }catch(e){console.error(e);w?.close();melde('Der Bericht ließ sich nicht erstellen. Prüfe die Verbindung.');b.textContent='Nochmals versuchen'}
  b.disabled=false;
}
function vers(){
  const o=ort,x=o.T.find(x=>x.v==o.v),m=o.D?stellen(o.D,o.v):new Map;reg={};
  o.alleL=o.D?autoren(o.v).map((a,i)=>{const K=m.get(a);return{a,i,K,g:K.some(k=>k.o.g)}}):[];
  o.nur=o.autor!==null&&m.has(o.autor);o.L=o.nur?o.alleL.filter(q=>q.a===o.autor):o.alleL;
  const h=o.nur?verse():null,nb=d=>{for(let v=o.v+d;v>0&&v<=o.T.length;v+=d)if(!h||h.has(v))return v;return 0},pf=(d,t,l)=>{const v=nb(d);return v?`<a class="pf" data-zu href="${vurl(v)}" aria-label="${l}: ${kurz(o.b,o.c,v)}">${t}</a>`:`<span class="pf aus">${t}</span>`},n=o.alleL.length,J=[1,2,3,4,5,6,7,8,99].filter(j=>j>1&&j<99||o.alleL.some(q=>datum(A[q.a])==j)),zu=j=>o.L.filter(q=>datum(A[q.a])==j);
  if(o.nur&&!o.jh)o.jh=datum(A[o.autor]);
  const reihen=J.map(j=>{const L=zu(j);return `<section class="jr" data-j="${j}"><button class="jk" data-x="jh" data-j="${j}" aria-expanded="false" ${L.length?'':'disabled'} aria-label="${[jt(j),zahl(L.length,'Stimme','Stimmen'),...art2(...zahlen(L))].join(', ')}"><span>${jt(j)}</span><span class="jp">${L.map(q=>`<i${q.g?'':' class="w"'} data-i="${q.i}" data-a="${q.a}"></i>`).join('')}</span></button><div class="baum"></div></section>`}).join(''),[nA,nB]=zahlen(o.alleL);
  $('.vp').innerHTML=pf(-1,'‹','Voriger Vers')+pf(1,'›','Nächster Vers');
  $('#stim').innerHTML=`<aside class="ba"><div class="bk"><a href="${url(o.b,o.c,0,o.autor!==null?'?autor='+A[o.autor].s:'')}">‹ ${E(B[o.b].n)} ${o.c}</a><span>${pf(-1,'‹','Voriger Vers')}${pf(1,'›','Nächster Vers')}</span></div>${o.nur&&n>1?`<div class="kn"><a data-zu href="${url(o.b,o.c,o.v)}">Alle ${n} Stimmen zeigen</a></div>`:''}<nav class="bs jre" aria-label="Stimmen nach Jahrhundert">${reihen}</nav></aside>
<section class="rt"><div class="vs"><div class="vo"><h1 tabindex="-1">${E(B[o.b].n)} ${o.c},${o.v}</h1><button class="ruhe" data-x="ruhe"></button></div><p class="vt${dicht(x)?' w':''}"${SPL[o.u]?` lang="${SPL[o.u]}"`:''}>${E(x.t)}</p>${x.g?`<p class="gk" lang="grc">${griech(x)}</p>`:B[o.b].s=='joh'&&(o.c==7&&o.v==53||o.c==8&&o.v<12)?`<p class="gk">${'Der SBLGNT hat Johannes 7,53–8,11 nicht im Haupttext, weil der Abschnitt in den ältesten Handschriften fehlt.'}</p>`:''}<p class="kl que"><a href="${new URL('einstellungen/',ROOT).href}"><span class="sr">Übersetzung ändern: </span>${UE[o.ausg||'']}${x.g?'<span class="gq"> · Griechisch: SBLGNT</span>':''}</a></p><p class="kl anz">${x.a?o.D?o.nur?`Nur ${E(A[o.autor].n)}`:`<span>${zahl(n,'Stimme','Stimmen')}</span>${nA?`<span><i></i>${art2(nA,0)}</span>`:''}${nB?`<span><i class="w"></i>${art2(0,nB)}</span>`:''}`:'':'Zu diesem Vers gibt es in der Sammlung keine Stimme.'}</p>${n&&'Segmenter'in Intl?`<div class="ber"><p class="kl" id="bt">Bericht als PDF öffnen</p><div role="group" aria-labelledby="bt">${nA&&nB?`<button data-x="pdf" data-g="1">${art2(nA,0)}</button>`:''}<button data-x="pdf">${nA&&nB?'Alle '+(nA+nB)+' Stellen':art2(nA,nB)[0]}</button></div></div>`:''}</div><div class="bar"></div><div class="sc"></div></section>`;
  stimme();
}
// Ein Vater mit seinen Stellen einer Art. K: [Stelle, Nummer in der Adresse]. Wer beides hat, steht zweimal.
function feld(q,K,g){
  const o=ort,m=A[q.a],ein=K.length==1,da=o.la===q.a,x=K.findIndex(([,i])=>da&&i==o.ln),r=i=>q.a+(i?'-'+i:''),s='m'+q.a+'-'+g,N=o.x[s]||x>7?K.length:Math.min(K.length,K.length>9?8:9);
  return `<a class="f" data-r="${ein||g?r(K[0][1]):q.a+'-w'}" href="${vurl(o.v,q.a,K[0][1])}"${ein&&!x?' aria-current="true"':''}><span class="jahr">${m.y||'–'}</span><span class="mi"><b>${E(m.n)}${!g&&q.g?'<span class="wei1">, weitere Stellen</span>':''}</b>${ein?`<span class="un">${E(K[0][0].o.w)}</span>`:''}</span></a>`+(ein?'':`<div class="ks">${K.slice(0,N).map(([k,i])=>`<a class="k" data-r="${q.a}-${i}" href="${vurl(o.v,q.a,i)}"${da&&i==o.ln?' aria-current="true"':''}><b>${E(k.o.w)}</b>${k.o.k&&k.o.k!=k.o.w?`<span class="un">${E(k.o.k)}</span>`:''}</a>`).join('')}${N<K.length?`<button class="k" data-x="mehrk" data-a="${s}">Alle ${K.length} Stellen zeigen</button>`:''}</div>`);
}
// Links: Ein Jahrhundert ist offen und zeigt seine Väter mit allen Werken, die anderen sind schmale Zeilen
function baum(){
  const o=ort,akt=document.activeElement?.dataset?.r;$('#stim .jre').classList.toggle('auf',!!o.jh);
  for(const S of $$('#stim .jr')){const j=+S.dataset.j,auf=o.jh==j;S.classList.toggle('offen',auf);S.querySelector('.jk').ariaExpanded=auf;let h='';
    if(auf){const R=o.L.filter(q=>datum(A[q.a])==j).sort((p,q)=>zeitlich(p.a,q.a)),teil=g=>R.map(q=>[q,q.K.flatMap((k,i)=>!k.o.g==!g?[[k,i]]:[])]).filter(([,K])=>K.length),G=teil(1),W=teil(0),nW=W.reduce((s,[,K])=>s+K.length,0),zu=G.length&&!o.x.w;
      h=G.map(([q,K])=>feld(q,K,1)).join('');
      if(W.length&&(G.length||!o.nur))h+=G.length?`<button class="bez" data-x="bez" data-r="bez" aria-expanded="${!zu}"><i aria-hidden="true">${zu?'+':'–'}</i>${art2(0,nW)}</button>`:`<p class="bez">${art2(0,nW)}</p>`;
      if(!zu)h+=W.map(([q,K])=>feld(q,K,0)).join('')}
    S.querySelector('.baum').innerHTML=h}
  if(akt)$(`#stim .jre [data-r="${akt}"]`)?.focus({preventScroll:true});
  $$('#stim .jp i').forEach(i=>{i.classList.toggle('an',+i.dataset.a===o.la);i.classList.toggle('fremd',o.la!==null&&+i.dataset.a!==o.la)});
}
// Teile gleiten von ihrer alten an ihre neue Stelle
function gleiten(L,tun,dauer=320){
  if(ruhig.matches||!document.body.animate)return tun();const a=L.map(e=>e.getBoundingClientRect());tun();
  L.forEach((e,i)=>{const p=a[i],q=e.getBoundingClientRect();if(!p.height||!q.height||p.x==q.x&&p.y==q.y)return;const t=e.matches('.jr')?1:parseFloat(e.dataset.fs)/parseFloat(getComputedStyle(e).fontSize)||1;
    e.animate([{transform:`translate(${p.x-q.x}px,${p.y-q.y}px) scale(${t})`,transformOrigin:'0 0',opacity:t==1||e.matches('h1')?1:.25},{transform:'none',transformOrigin:'0 0',opacity:1}],{duration:dauer,easing:'cubic-bezier(.4,.05,.15,1)'})});
}
function jahrhundert(j){
  const o=ort;landen();gleiten($$('#stim .jr'),()=>{o.jh=o.jh==j?0:j;o.x.w=0;baum();if(breit.matches&&o.jh){const b=$('#stim .jre'),z=$('#stim .offen').offsetTop-b.offsetTop;if(z<b.scrollTop)b.scrollTop=z}});
  if(!ruhig.matches)$('#stim .offen .baum')?.animate([{opacity:0},{opacity:1}],{duration:260,delay:90,fill:'backwards'});if(o.jh)melde(jt(j)+' offen');
}
const zuB=b=>(/^(apg|offb)$/.test(B[b].s)?'zur ':'zu ')+B[b].n;
const roll=()=>breit.matches?$('.vers .sc'):null;
// Die Stelle mit dem Vers ins obere Drittel holen und den Eintrag im Baum sichtbar machen
function zurStelle(){
  const m=$('#hier mark')||$('#hier'),r=roll(),y=e=>e.getBoundingClientRect().top;if(!m)return;
  if(r){r.scrollTop+=y(m)-y(r)-r.clientHeight*.24;if(r.scrollTop<130)r.scrollTop=0}else{const z=scrollY+y(m)-innerHeight*.34;scrollTo(0,z<130?0:z)}
}
function imBaum(){const b=$('.vers .bs'),z=b?.querySelector('[aria-current=true]');if(!z||!breit.matches)return;const o=z.getBoundingClientRect().top-b.getBoundingClientRect().top;if(o<10||o>b.clientHeight-60)b.scrollTop+=o-b.clientHeight/3}
async function stimme(){
  const o=ort,S=$('#stim'),e=S.querySelector('.sc'),f=o.la===null?null:o.L.find(q=>q.a===o.la)||o.alleL.find(q=>q.a===o.la);if(o.D&&!f)o.la=null;if(f&&!f.K[o.ln])o.ln=0;
  if(f){const j=datum(A[f.a]);if(!f.K[o.ln].o.g)o.x.w=1;else if(o.jh!=j)o.x.w=0;o.jh=j}
  const liest=o.la!==null,ruhe=!!lag('ruhe'),V=[...S.querySelectorAll('.vs h1,.vs .vt')],tun=()=>{S.className='vers'+(liest?' liest':' frei')+(liest&&ruhe?' solo':'')};S.querySelector('.ruhe').textContent=ruhe?'Baum zeigen':'Nur Text';
  // Der Vers steht in der Mitte und rückt nach oben, sobald eine Stimme offen ist
  if(breit.matches&&/liest|frei/.test(S.className)&&S.classList.contains('liest')!=liest){V.forEach(e=>e.dataset.fs=getComputedStyle(e).fontSize);gleiten(V,()=>{tun();if(!liest)e.innerHTML=''},380);if(liest&&!ruhig.matches)e.animate([{opacity:0},{opacity:1}],{duration:260,delay:230,fill:'backwards'})}else tun();baum();
  if(!f){S.querySelector('.bar').innerHTML='';e.innerHTML='';return}
  const m=A[f.a],K=f.K[o.ln],k=K.o,F=o.L.flatMap(q=>q.K.map((k,n)=>[q.a,n,k.o.g?0:1])).sort((p,q)=>datum(A[p[0]])-datum(A[q[0]])||p[2]-q[2]||zeitlich(p[0],q[0])||p[1]-q[1]),i=F.findIndex(([a,n])=>a==f.a&&n==o.ln),nb=d=>F.length>1?F[(i+d+F.length)%F.length]:null,p=nb(-1),q=nb(1),h=vurl(o.v,f.a,o.ln),pf=(x,t,l)=>x?`<a class="pf" data-zu href="${vurl(o.v,...x)}" aria-label="${l}: ${E(A[x[0]].n)}">${t}</a>`:'';
  S.querySelector('.bar').innerHTML=`<a href="${vurl(o.v)}">‹ ${o.c},${o.v}</a><span><b>${E(m.n)}</b><small>${E(k.w)}</small></span><span>${pf(p,'‹','Vorige Stelle')}${pf(q,'›','Nächste Stelle')}</span>`;
  const kopf=`<article class="les"><h2 tabindex="-1"><a href="${new URL(`autor/${m.s}/`,ROOT)}">${E(m.n)}</a></h2><p class="kl">${hatUm(m)}</p><p class="kl">${k.g?'Kommentarstelle '+zuB(o.b):'Rückgriff in einem anderen Werk'}</p><p class="wt">${E(k.w)}</p>${k.k?`<h3>${E(k.k)}</h3>`:''}`;
  e.innerHTML=kopf+wartet+'</article>';if(!breit.matches)scrollTo(0,0);else e.scrollTop=0;imBaum();
  let T;const gilt=()=>ort==o&&o.la===f.a&&f.K[o.ln]===K&&e.isConnected;try{T=await kapitel(k.i)}catch{if(gilt())e.innerHTML=kopf+fehlt+'</article>';return}if(!gilt())return;
  const M=new Map;for(const[a,x]of K.alle){if(!M.has(a.p))M.set(a.p,[]);M.get(a.p).push([x[1],x[2]])}
  const s=stueck(k,o.b,o.c,o.v,T[k.p],K.x[1],K.x[2],h,K.x[3]),n=++rn,da=merk.some(k=>k.id==s.id);reg[n]=s;
  e.innerHTML=kopf+`<div class="tx" lang="de">${absaetze(T,M,k.p)}</div><div class="st" data-r="${n}"><div class="tu"><button data-x="merk" aria-pressed="${da}">${da?'Gemerkt':'Merken'}</button><button data-x="kopie">Stelle kopieren</button><a href="${new URL(`autor/${m.s}/?werk=${k.n}&kap=${k.j}`,ROOT)}">Im Werk weiterlesen</a>${o.nur?'':`<a data-zu href="${url(o.b,o.c,0,'?autor='+m.s)}">Im Kapitel nur diese Stimme</a>`}<a href="${E(k.u)}" target="_blank" rel="noopener">Quelle</a></div></div>${p&&F.length>1?`<div class="wei"><a data-zu href="${vurl(o.v,...p)}"><small>Davor</small>${E(A[p[0]].n)}</a><a data-zu href="${vurl(o.v,...q)}"><small>Danach</small>${E(A[q[0]].n)}</a></div>`:''}</article>`;
  zurStelle();if(!ruhig.matches)e.querySelector('.tx').animate([{opacity:0},{opacity:1}],{duration:240,easing:'ease-out'});melde(m.n+', '+k.w);
}

/* Bibliothek: ein Werk mit seinen Kapiteln */
let buch=null;
const ktitel=(t,i)=>{const m=t.match(/^(?:Kapitel|Kap\.)\s*(\d+)\s*[:.–-]?\s*(.*)$/);return m?[m[1],m[2]||'Kapitel '+m[1]]:[i+1,t||'Text']};
async function werk(){
  const S=$('#werk'),s=S.dataset.s,par=new URLSearchParams(steht.search),nr=+par.get('werk')||0,kap=+par.get('kap')||0,href=steht.href,gilt=()=>steht.href==href&&S.isConnected,m=A[an[s]];
  if(!nr){html.classList.remove('werk-auf');S.innerHTML='';buch=null;kopfzeile(m.n);document.title=m.n+' – Väterstimmen';scrollTo(0,lagen.get(href)?.y||0);return}
  html.classList.add('werk-auf');let W;try{W=await hol(`a/${s}.json`)}catch{if(gilt())S.innerHTML=fehlt;return}if(!gilt())return;
  const w=W[nr-1];if(!w)return gehe(ohne(steht),'ersetze');const N=w[3].length,k=Math.min(N,kap||1),u=(k,n=nr)=>new URL(`autor/${s}/?werk=${n}${k?'&kap='+k:''}`,ROOT).href,liest=!!kap||N==1;
  if(buch!=nr){buch=nr;S.innerHTML=`<aside class="ba"><div class="bk"><a href="${new URL(`autor/${s}/`,ROOT)}">‹ ${E(m.n)}</a></div><div class="wk"><h1 tabindex="-1">${E(w[1])}</h1><p class="kl">${hatUm(m)}</p></div><nav class="bs baum" aria-label="Kapitel">${w[3].map((t,i)=>{const[z,q]=ktitel(t,i);return`<a class="f" data-k="${i+1}" href="${u(i+1)}"><span class="jahr">${z}</span><span class="mi">${E(q)}</span></a>`}).join('')}</nav></aside><section class="rt"><div class="bar"></div><div class="sc"></div></section>`}
  const war=S.classList.contains('liest');S.className='vers buch'+(liest?' liest':'')+(liest&&lag('ruhe')?' solo':'');S.querySelectorAll('.f').forEach(e=>+e.dataset.k==k&&(liest||breit.matches)?e.setAttribute('aria-current','true'):e.removeAttribute('aria-current'));imBaum();document.title=`${w[1]} – ${m.n}`;
  const e=S.querySelector('.sc'),pf=(k,t,l)=>k>0&&k<=N?`<a class="pf" data-zu href="${u(k)}" aria-label="${l}">${t}</a>`:`<span class="pf aus">${t}</span>`,[z,q]=ktitel(w[3][k-1],k-1);
  S.querySelector('.bar').innerHTML=`<a href="${N>1?u(0):new URL(`autor/${s}/`,ROOT)}">‹ ${N>1?'Kapitel':'Werke'}</a><span><b>${E(m.n)}</b><small>${E(w[1])}</small></span><span>${pf(k-1,'‹','Voriges Kapitel')}${pf(k+1,'›','Nächstes Kapitel')}</span>`;
  const lies=liest&&(N==1||!breit.matches);kopfzeile(lies?w[1]:m.n,lies&&N>1?u(0):new URL(`autor/${s}/`,ROOT).href);
  if(!liest&&!breit.matches){e.innerHTML='';scrollTo(0,lagen.get(href)?.y||0);return}
  const kopf=`<article class="les"><div class="vo"><p class="wt">${E(w[1])}${N>1?`, Kapitel ${z}`:''}</p><button class="ruhe" data-x="ruhe">${lag('ruhe')?'Kapitel zeigen':'Nur Text'}</button></div><h2 tabindex="-1">${E(q=='Text'?w[1]:q)}</h2>`;e.innerHTML=kopf+wartet+'</article>';breit.matches?e.scrollTop=0:scrollTo(0,0);
  let T;try{T=await kapitel(w[2]+k-1)}catch{if(gilt())e.innerHTML=kopf+fehlt+'</article>';return}if(!gilt())return;
  const nn=(k,l)=>{const[z,t]=ktitel(w[3][k-1],k-1);return`<a data-zu href="${u(k)}"><small>${l} ${z}</small>${E(t)}</a>`};
  e.innerHTML=kopf+`<div class="tx ganz">${absaetze(T)}</div><p class="kl qu">Übersetzung: <a class="link" href="${E(w[4])}" target="_blank" rel="noopener">Die ersten Christen</a>, CC BY-NC-SA 4.0</p>${N>1?`<div class="wei">${k>1?nn(k-1,'Kapitel'):'<span></span>'}${k<N?nn(k+1,'Kapitel'):''}</div>`:''}</article>`;
  if(!ruhig.matches)e.querySelector('.tx').animate([{opacity:0},{opacity:1}],{duration:240,easing:'ease-out'});if(war)e.querySelector('h2').focus({preventScroll:true});melde(w[1]+(N>1?', Kapitel '+z:''));
}
const dicht=x=>x.a>18&&x.a>x.t.length/4;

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
  if(!q){v.innerHTML=`<p class="bsp">Zum Beispiel ${['Röm 8,28','Weinstock','Augustinus'].map(t=>`<button data-x="bsp">${t}</button>`).join('')}</p>`+(ort?wahl(ort.b):'')+`<h2>Bücher</h2><div class="bue">${B.map((b,i)=>`<button data-x="buch" data-i="${i}">${E(b.n)}</button>`).join('')}</div>`;return}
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
  const au=A.filter(a=>glatt(a.n).includes(glatt(q))).slice(0,9),ak=au.length?`<h2>Väter</h2><div class="az">${au.map(a=>`<a href="../autor/${a.s}/"><b><i class="pt ${sp(a.l)}"></i>${E(a.n)}</b><span>${ueber(a)}</span></a>`).join('')}</div>`:'';
  e.innerHTML=ak+'<div class="skel"><i></i><i></i><i></i></div>';let T;try{T=await Promise.all(B.map(b=>hol(`b/${b.s}.json`)));if(opt.u){const U=await Promise.all(B.map(b=>hol(`u/${opt.u}/${b.s}.json`)));T=T.map((L,b)=>L.map(x=>({...x,t:U[b][x.c-1][x.v-1]||''})))}}catch{if(my==lauf)e.innerHTML=ak+'<p>Der Bibeltext ließ sich nicht laden. Prüfe die Verbindung.</p>';return}if(my!=lauf)return;
  const R=[];T.forEach((L,b)=>L.forEach(x=>{const i=x.t.toLowerCase().indexOf(lo);if(i>=0||x.g.toLowerCase().includes(lo))R.push([b,x,i])}));const bu=ort?ort.b:R[0]?R[0][0]:0;
  const zeile=([b,x,i])=>`<a class="top weit" href="${url(b,x.c,x.v)}"><span class="n${st(x.a)}">${kurz(b,x.c,x.v)}</span><span>${i<0?E(x.t):E(x.t.slice(0,i))+'<mark>'+E(x.t.slice(i,i+q.length))+'</mark>'+E(x.t.slice(i+q.length))}</span></a>`;
  e.innerHTML=ak+`<h2>${zahl(R.length,'Vers','Verse')} im Neuen Testament</h2>${R.slice(0,60).map(zeile).join('')}${R.length>60?`<button class="mehr" data-x="mehr">Alle ${R.length} zeigen</button><div class="rest" hidden>${R.slice(60).map(zeile).join('')}</div>`:''}<h2>Bei den Vätern</h2><form id="vf"><label for="sb">Stimmen zu</label><select id="sb">${B.map((b,i)=>`<option value="${i}"${i==bu?' selected':''}>${E(b.n)}</option>`).join('')}</select><button>Durchsuchen</button></form><div id="ve"></div>`;melde(zahl(R.length,'Vers','Verse')+' gefunden');
}
async function vsuche(){
  const my=lauf,b=+$('#sb').value,lo=wort.toLowerCase(),e=$('#ve'),n=B[b].c.length,R=[],da=new Set;let f=0;const zeig=()=>{if(my==lauf)e.innerHTML=`<p class="kl"><progress max="${n}" value="${f}" aria-label="Fortschritt"></progress> ${f} von ${n} Kapiteln</p>`};zeig();
  try{for(let i=0;i<n;i+=4)await Promise.all([0,1,2,3].filter(j=>i+j<n).map(async j=>{const c=i+j+1,[D,X]=await Promise.all(['v','w'].map(d=>hol(`${d}/${B[b].s}-${c}.json`)));D.forEach((o,i)=>{const[s0,t]=X[i],p=t.toLowerCase().indexOf(lo),k=o.i+'|'+o.p;if(p<0||da.has(k))return;da.add(k);R.push([c,o,o.v.reduce((p,q)=>q[3]>p[3]?q:p),t,p,s0,D])});f++;zeig()}))}catch{if(my==lauf)e.innerHTML='<p>Ein Kapitel ließ sich nicht laden. Versuche es noch einmal.</p>';return}
  if(my!=lauf)return;reg={};R.sort((p,q)=>q[2][3]-p[2][3]);
  e.innerHTML=`<p class="kl">${zahl(R.length,'Stelle','Stellen')}${R.length>50?', die 50 wichtigsten stehen hier':''}</p>`+R.slice(0,50).map(([c,o,x,t,p,s0,D])=>`<article class="ka"><h3><a class="wer" href="../autor/${A[o.a].s}/"><i class="pt ${sp(A[o.a].l)}"></i>${E(A[o.a].n)}</a></h3><p class="kl">${ueber(A[o.a])}</p>${ein(stueck(o,b,c,x[0],t,p,p+lo.length,url(b,c,x[0],`?lies=${A[o.a].s}.${1+stellen(D,x[0],o.a).get(o.a).findIndex(k=>k.o.i==o.i)}`),x[3],s0))}</article>`).join('');melde(zahl(R.length,'Stelle','Stellen')+' gefunden');
}
function liste(){reg={};
  $('#erg').innerHTML=merk.length?`<p>${zahl(merk.length,'Stelle','Stellen')}, nur in diesem Browser gespeichert.</p><div class="tu"><button data-x="allekopie">Alle kopieren</button></div>`+merk.map(k=>`<article class="ka"><h3 class="wer"><i class="pt ${sp(k.l)}"></i>${E(k.a)}</h3>${ein(k)}</article>`).join(''):`<p>Noch leer. Tippe bei einer Stelle auf „Merken“, dann findest du sie hier wieder.</p><a class="link" href="${ROOT}">Zu den Büchern</a>`;
}
/* Bedienung */
const zitiere=m=>`${m.x[1]}\n(${m.a}, ${m.o.w}${m.o.k&&m.o.k!=m.o.w?', '+m.o.k:''}, zu ${m.n}. ${m.o.u})`;
const kopie=async(b,t)=>{const o=b.textContent;try{await navigator.clipboard.writeText(t);b.textContent='Kopiert';melde('Kopiert')}catch{b.textContent='Ging nicht'}setTimeout(()=>b.textContent=o,1600)};
document.addEventListener('click',async e=>{
  const b=e.target.closest('[data-x]');if(!b)return;const x=b.dataset.x,s=b.closest('.st'),r=s&&reg[s.dataset.r];if(b.tagName=='A')e.preventDefault();
  if(x=='film')filmAuf(true);if(x=='spiel')spiele();if(x=='filmzu')filmZu();if(x=='gehe')oeffne();if(x=='zu')$('#geh').close();
  if(x=='buch'){$('#vor').innerHTML=wahl(+b.dataset.i)+'<button class="link" data-x="zurueck">Alle Bücher</button>';$('#vor a').focus()}
  if(x=='zurueck'){$('#q').value='';vorschlag();$('#q').focus()}
  if(x=='gr'){const i=grad()+ +b.dataset.d;if(GR[i]){opt.gr=GR[i]+'px';wende()}}
  if(x=='bsp'){$('#q').value=b.textContent;vorschlag();$('#q').focus()}
  if(x=='nochmal')zustand();
  if(x=='jh')jahrhundert(+b.dataset.j)
  if(x=='bez'){ort.x.w=!ort.x.w;baum()}
  if(x=='mehrk'){ort.x[b.dataset.a]=1;baum()}
  if(x=='ruhe'){const n=!lag('ruhe');lag('ruhe',n);b.closest('.vers').classList.toggle('solo',n);b.textContent=n?ort?'Baum zeigen':'Kapitel zeigen':'Nur Text'}
  if(x=='tab'){$$('[data-x=tab]').forEach(t=>{const da=t==b;t.ariaPressed=da;$('#'+t.dataset.t).hidden=!da})}
  if(x=='mehr'){const d=b.nextElementSibling;d.hidden=!d.hidden;b.ariaExpanded=!d.hidden;b.dataset.t??=b.textContent;b.textContent=d.hidden?b.dataset.t:'Weniger zeigen'}
  if(x=='merk'){const da=merk.some(k=>k.id==r.id);merk=da?merk.filter(k=>k.id!=r.id):[...merk,r];lag('merk',merk);b.ariaPressed=!da;b.textContent=da?'Merken':'Gemerkt';melde(da?'Von der Merkliste genommen':'Gemerkt');mz()}
  if(x=='pdf')pdf(b);if(x=='kopie')kopie(b,zitiere(r));if(x=='allekopie')kopie(b,merk.map(zitiere).join('\n\n'));
});
document.addEventListener('change',e=>{const t=e.target;if(t.id=='og'){opt.g=t.checked;wende()}if(t.name=='ot'){opt.t=t.value;wende()}if(t.name=='ou'){opt.u=t.value==STD?'':t.value;wende()}});
// Kontakt: Die Nachricht geht an Formspree. Ohne Skript schickt der Browser das Formular selbst ab.
async function senden(f){
  const s=$('#ks'),b=f.querySelector('button');if(b.disabled)return;if(!f.message.value.trim()){s.textContent='Schreib zuerst eine Nachricht.';return f.message.focus()}
  b.disabled=true;s.textContent='Wird gesendet …';
  try{const a=await fetch(f.action,{method:'POST',body:new FormData(f),headers:{Accept:'application/json'},signal:AbortSignal.timeout(20000)});if(!a.ok)throw a.status;
    const p=document.createElement('p');p.id='ks';p.tabIndex=-1;p.textContent='Danke, deine Nachricht ist angekommen.';f.replaceWith(p);p.focus()}
  catch(x){b.disabled=false;s.textContent=x===422?'Bitte prüfe deine E-Mail-Adresse.':'Das hat nicht geklappt. Dein Text ist noch da, versuche es später noch einmal.'}
}
document.addEventListener('submit',e=>{if(e.target.id=='kf'){e.preventDefault();senden(e.target)}if(e.target.id=='sf'){e.preventDefault();const q=$('#q2').value,a=adresse(q);$('#q2').blur();gehe(a&&a[1]?url(...a):new URL('suche/?q='+encodeURIComponent(q.trim()),ROOT))}if(e.target.id=='vf'){e.preventDefault();vsuche()}});
document.addEventListener('keydown',e=>{
  if(e.target.matches('input:not([type=checkbox]),select,textarea')||e.altKey||$('#geh').open||film?.open)return;
  if(e.key=='/'||(e.metaKey||e.ctrlKey)&&e.key=='k'){e.preventDefault();return oeffne()}if(e.metaKey||e.ctrlKey)return;
  const S=$('.vers-auf #stim,.werk-auf #werk');if(!S)return;const liest=S.classList.contains('liest');
  if(e.key=='ArrowRight'||e.key=='ArrowLeft'){const a=S.querySelectorAll(liest?'.bar .pf':'.bk .pf')[e.key=='ArrowRight'?1:0];if(a?.href){e.preventDefault();a.click()}}
  if(e.key=='Escape')(liest&&S.querySelector('.bar a')||S.querySelector('.bk a')).click();
});
eng.addEventListener('change',wende);breit.addEventListener('change',()=>{if($('.werk-auf')){werk()}});
/* Film: Wer zum ersten Mal auf die Startseite kommt, bekommt ihn vorgeschlagen, danach steht er unten auf der Startseite. Geladen wird er erst beim Abspielen. */
let film=null;
function filmAuf(sofort){
  if(!film){
    document.body.insertAdjacentHTML('beforeend',`<dialog id="film" aria-labelledby="fh"><div class="fo"><h2 id="fh" tabindex="-1" autofocus></h2><button data-x="filmzu">Überspringen</button></div><div class="fb"><video preload="none" tabindex="-1" aria-label="Film: So funktioniert Väterstimmen. Mit Musik, ohne gesprochenen Text."></video></div><div class="fu"><button data-x="spiel"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.500v13L18.500 12z"/></svg><span>Film ansehen<small>51 Sekunden, mit Musik</small></span></button><button data-x="filmzu">Direkt zu den Büchern</button></div></dialog>`);
    film=$('#film');const v=film.querySelector('video');
    film.addEventListener('cancel',e=>{if(e.target==film){e.preventDefault();filmZu()}});
    film.addEventListener('close',()=>{lag('film',1);film.classList.remove('an');v.pause();v.controls=false;v.removeAttribute('src');v.load()});
    v.addEventListener('click',()=>{if(!film.classList.contains('an'))spiele()});
    v.addEventListener('ended',filmZu);
    v.addEventListener('error',()=>{if(!v.getAttribute('src'))return;film.classList.remove('an');v.controls=false;v.removeAttribute('src');v.load();$('#fh').textContent='Der Film ließ sich nicht laden.';melde($('#fh').textContent)});
  }
  if(film.open)return;
  const dunkel=opt.t?opt.t=='dark':matchMedia('(prefers-color-scheme:dark)').matches;
  $('#fh').textContent='Väterstimmen in 51 Sekunden';film.querySelector('video').poster=new URL(`film/bild-${dunkel?'dunkel':'hell'}.webp`,ROOT).href;film.showModal();if(sofort)spiele();
}
// Das Bild wächst zur Bühne. Am Handy läuft der Film im Vollbild.
function spiele(){
  const v=film.querySelector('video'),a=v.getBoundingClientRect(),handy=matchMedia('(pointer:coarse)').matches&&Math.min(screen.width,screen.height)<600;
  lag('film',1);v.src=new URL(`film/film${handy||navigator.connection?.saveData?'-klein':''}.mp4`,ROOT).href;v.controls=true;film.classList.add('an');v.focus({preventScroll:true});
  v.play().catch(()=>{});if(handy)v.requestFullscreen?.().then(()=>screen.orientation?.lock?.('landscape')).catch(()=>{});
  const b=v.getBoundingClientRect();if(!ruhig.matches&&v.animate&&b.width)v.animate([{transform:`translate(${a.x+a.width/2-b.x-b.width/2}px,${a.y+a.height/2-b.y-b.height/2}px) scale(${a.width/b.width})`},{transform:'none'}],{duration:360,easing:'cubic-bezier(.5,.05,.15,1)'});
}
async function filmZu(){
  if(!film?.open)return;const v=film.querySelector('video');v.pause();if(document.fullscreenElement)await document.exitFullscreen().catch(()=>{});else if(v.webkitDisplayingFullscreen)v.webkitExitFullscreen();
  if(!ruhig.matches&&film.animate)await film.animate([{opacity:1},{opacity:0}],{duration:280,easing:'ease-out',fill:'forwards'}).finished.then(a=>{film.close();a.cancel()}).catch(()=>{});film.close();
}
mz();const a0=ohne(steht)==ROOT.href&&alt(location.hash);if(a0)location.replace(a0);else{aufbau();if(ort&&+location.hash.slice(1))html.classList.add('vers-auf');zustand(true);if($('#inhalt').dataset.art=='start'&&!lag('film'))filmAuf()}
if('serviceWorker'in navigator&&(location.protocol=='https:'||location.hostname=='localhost'))addEventListener('load',()=>navigator.serviceWorker.register(new URL('sw.js',ROOT)).catch(()=>{}));

/* Besuche zählen mit GoatCounter, ohne Cookies. Gezählt werden Seite und Vers, nie Suchwörter. Nur auf vaeterstimmen.ch. */
let gezaehlt='';
function zaehle(){
  const g=window.goatcounter,v=+steht.hash.slice(1),p=steht.pathname+(v>0?'#'+v:'');if(!g?.count||p==gezaehlt)return;
  g.count({path:p,title:v>0&&ort?kurz(ort.b,ort.c,v):document.title,...(gezaehlt?{referrer:''}:{})});gezaehlt=p;
}
if(location.hostname=='vaeterstimmen.ch'){
  window.goatcounter={no_onload:true};const s=document.createElement('script');s.async=true;s.dataset.goatcounter='https://vaeterstimmen.goatcounter.com/count';s.src='https://gc.zgo.at/count.js';
  s.onload=()=>{const g=window.goatcounter,d=g.get_data;g.get_data=x=>({...d(x),q:''});zaehle()};document.head.append(s);
}
}
