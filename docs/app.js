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
let B,A,an={},ort=null,lauf=0,merk=lag('merk')||[];
const opt=Object.assign({g:false,n:false,t:'',gr:''},lag('opt')||{});
const grund=Promise.all([hol('buecher.json'),hol('autoren.json'),hol('pakete.json')]).then(([b,a,s])=>{B=b;A=a;A.forEach((x,i)=>an[x.s]=i);return s});
const kurz=(b,c,v)=>`${B[b].k} ${c}${v?','+v:''}`,url=(b,c,v,q='')=>new URL(`${B[b].s}/${c}/${q}${v?'#'+v:''}`,ROOT).href;
// Adressen der ersten Fassung (#roem-8-28) weiter annehmen
const alt=h=>{const m=(h||'').match(/^#([1-3]?[a-z]+)-(\d+)(?:-(\d+))?$/);if(m)return new URL(`${m[1]}/${m[2]}/${m[3]?'#'+m[3]:''}`,ROOT).href;const s=(h||'').match(/^#stimme-(.+)$/);if(s)return new URL(`autor/${s[1]}/`,ROOT).href;const p={'#stimmen':'autoren/','#merkliste':'merkliste/','#suche':'suche/','#ueber':'hinweise/','#start':''}[h];return p===undefined?null:new URL(p,ROOT).href};
const melde=t=>{$('#melde').textContent=t};

/* Feste Teile: Gehe-zu-Dialog, Darstellung, Meldungen */
document.body.insertAdjacentHTML('beforeend',`<div id="melde" class="sr" role="status"></div><div id="buehne" aria-hidden="true" inert></div>
<dialog id="geh" aria-label="Stelle, Wort oder Vater suchen"><form method="dialog"><label class="sr" for="q">Stelle, Wort oder Vater</label><input id="q" type="search" placeholder="Röm 8,28 oder Weinstock …" autocomplete="off" spellcheck="false" enterkeyhint="go"><button value="zu" aria-label="Schließen" type="button" data-x="zu">Schließen</button></form><div id="vor"></div></dialog>
<div id="dar" popover><fieldset><legend>Schriftgröße</legend><div class="gr"><button data-x="gr" data-d="-1" aria-label="Kleiner">A</button><output id="gz"></output><button data-x="gr" data-d="1" aria-label="Größer">A</button></div></fieldset>
<label class="ja"><input type="checkbox" id="og"><span>Griechischer Text</span></label><label class="ja"><input type="checkbox" id="oz"><span>Versnummern</span></label>
<fieldset><legend>Farben</legend><div class="wahl">${[['','System'],['light','Hell'],['dark','Dunkel']].map(([w,t])=>`<label><input type="radio" name="ot" value="${w}"><span>${t}</span></label>`).join('')}</div></fieldset><button class="link" data-x="druck">Kapitel drucken</button></div>`);
const GR=[17,19,21,23,26,30],wende=()=>{html.classList.toggle('gk',opt.g);html.classList.toggle('nn',opt.n);opt.t?html.dataset.theme=opt.t:delete html.dataset.theme;opt.gr?html.style.setProperty('--gr',opt.gr):html.style.removeProperty('--gr');const i=GR.indexOf(parseInt(opt.gr)||(eng.matches?19:21));$('#gz').textContent=GR[i]+'';$('[data-d="-1"]').disabled=i==0;$('[data-d="1"]').disabled=i==GR.length-1;$('#og').checked=opt.g;$('#oz').checked=opt.n;$$('[name=ot]').forEach(r=>r.checked=r.value==opt.t);lag('opt',opt)};
wende();
const mz=()=>$$('.mz').forEach(e=>{e.textContent=merk.length;e.hidden=!merk.length});

/* Seitenwechsel */
$$('head link').forEach(l=>l.href=l.href); // Adressen festhalten, bevor sich die Seitenadresse ändert
const lagen=new Map;history.scrollRestoration='manual';
const ziel=u=>{u=new URL(u,location);return u.origin==ROOT.origin&&u.pathname.startsWith(ROOT.pathname)&&!/\.\w+$/.test(u.pathname)?u:null};
const ohne=u=>u.origin+u.pathname;let steht=new URL(location);
async function gehe(u,art='push',stein){
  u=new URL(u);const my=++lauf;lagen.set(steht.href,scrollY);
  if(ohne(u)==ohne(steht)){if(art=='ersetze')history.replaceState(u.hash?history.state:null,'',u);else if(art!='pop')history.pushState(u.hash&&ort&&!ort.v?{t:1}:null,'',u);const q=u.search!=steht.search;steht=u;return zustand(q)}
  html.classList.add('laedt');let t;try{t=await holSeite(ohne(u))}catch{html.classList.remove('laedt');if(my==lauf)location.href=u;return}
  if(my!=lauf)return;html.classList.remove('laedt');
  const doc=new DOMParser().parseFromString(t,'text/html');
  const tausch=()=>{if(art!='pop')history.pushState(null,'',u);steht=u;document.title=doc.title;$('#ort').innerHTML=doc.querySelector('#ort').innerHTML;$('.re nav').innerHTML=doc.querySelector('.re nav').innerHTML;$('#inhalt').replaceWith(document.adoptNode(doc.querySelector('#inhalt')));$('#home').setAttribute('href',ROOT.href);mz();aufbau();scrollTo(0,art=='pop'?lagen.get(u.href)||0:0);zustand(true)};
  if(document.startViewTransition&&!ruhig.matches){if(stein)stein.style.viewTransitionName='stein';const vt=document.startViewTransition(tausch);vt.finished.finally(()=>stein&&(stein.style.viewTransitionName=''));vt.ready.catch(()=>{})}else tausch();
  if(art!='pop'){$('#inhalt').focus({preventScroll:true});melde(document.title.replace(/ – Väterstimmen$/,''))}
}
let hart=false;addEventListener('popstate',e=>{hart=!!e.hasUAVisualTransition;gehe(location.href,'pop')});
// Vom Versüberblick zurück zum Text: denselben Weg zurück, sonst Adresse ersetzen
const schliess=()=>{if(history.state?.t)return history.back();const u=new URL(steht);u.hash='';gehe(u.href.replace(/#$/,''),'ersetze')};
document.addEventListener('click',e=>{
  const a=e.target.closest('a[href]');if(!a||e.defaultPrevented||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||e.button||a.target||a.classList.contains('sprung'))return;
  if(getSelection().type=='Range'&&a.classList.contains('v'))return e.preventDefault();
  const u=ziel(a.href);if(!u)return;e.preventDefault();$('#geh').close();if(a.dataset.zu=='text')return schliess();
  const kap=/^[^/]+\/\d+\/$/.test(u.pathname.slice(ROOT.pathname.length));if(kap&&!u.search&&steht.search.includes('autor=')&&(a.closest('#ort')||a.closest('.weiter')))u.search=steht.search;
  const vv=u.hash&&ohne(u)==ohne(steht)&&steht.hash;gehe(u,vv||a.dataset.zu!==undefined?'ersetze':'push',a.closest('.mos')?a:null);
});
const vorab=e=>{const a=e.target.closest?.('a[href]');if(!a||navigator.connection?.saveData)return;const u=ziel(a.href);if(u&&ohne(u)!=ohne(steht))holSeite(ohne(u)).catch(()=>{})};
document.addEventListener('pointerdown',vorab,{passive:true});let warte;document.addEventListener('pointerover',e=>{clearTimeout(warte);if(e.pointerType=='mouse')warte=setTimeout(()=>vorab(e),90)},{passive:true});

/* Kapitel: Lesetext und Versüberblick */
function aufbau(){
  landen();const l=$('.lesen');ort=null;html.classList.remove('vers-auf');
  if(l)ort={b:+l.dataset.b,c:+l.dataset.c,v:0,autor:null,T:$$('.v').map(e=>({v:+e.dataset.v,a:+e.dataset.a,t:e.querySelector('.t')?.textContent||e.querySelector('em').textContent,g:e.querySelector('.gk')?.textContent||''}))};
}
const datei=o=>`d/${B[o.b].s}-${o.c}.json`,vEl=v=>$(`.v[data-v="${v}"]`),kopfH=()=>$('#kopf').offsetHeight;
const verse=()=>ort.autor===null||!ort.D?null:new Set(ort.D.filter(o=>o.a===ort.autor).flatMap(o=>o.v.map(x=>x[0])));
// Autoren eines Verses nach Todesjahr. Die Punkte am Rand stehen in derselben Reihenfolge.
const autoren=v=>[...new Set(ort.D.filter(o=>o.v.some(x=>x[0]==v)).map(o=>o.a))].sort((p,q)=>(A[p].y||9999)-(A[q].y||9999)||(A[p].n<A[q].n?-1:1));
async function zustand(neu){
  await grund;const art=$('#inhalt').dataset.art;
  if(art=='merkliste')return liste();if(art=='suche')return suche();
  if(art=='start'){const l=lag('ort'),w=$('#wl');if(l&&w){const h=l.h[0]=='#'?alt(l.h):l.h;if(h){w.href=h;w.textContent='Weiterlesen bei '+l.n;w.hidden=false}}return}
  if(!ort)return;const o=ort,href=steht.href,gilt=()=>ort==o&&steht.href==href,s=new URLSearchParams(steht.search).get('autor'),au=s in an?an[s]:null,h=+steht.hash.slice(1)||0,v=o.T.some(x=>x.v==h)?h:0;
  const lade=()=>hol(datei(o)).then(D=>{o.D=D}),oh=hart;hart=false;
  // Beim Antippen kurz auf die Stimmen warten, damit Vers und Punkte zusammen losgehen
  if(v&&!o.D){await Promise.race([lade().catch(()=>{}),new Promise(f=>setTimeout(f,neu?0:350))]);if(!gilt())return}
  const vor=o.v,wechsel=vor!=v,gleich=o.autor===au,bild=!neu&&!oh&&!vor!=!v?knips(!!vor,vor||v):landen();
  if(v&&!vor){o.lage=neu?null:scrollY;o.start=v}
  o.v=v;o.autor=au;if(wechsel||!gleich){o.jh=0;o.k=false;o.x={};o.alle=null}
  lag('ort',{h:url(o.b,o.c,v),n:kurz(o.b,o.c,v)});document.title=(v?kurz(o.b,o.c,v):`${B[o.b].n} ${o.c} mit den Kirchenvätern`)+' – Väterstimmen';
  html.classList.toggle('vers-auf',!!v);
  if(v){html.classList.add('kennt');lag('kennt',1);vers();if(wechsel)scrollTo(0,0)}
  else{zeichne();$('#stim').innerHTML='';if(vor){const z=o.start==vor&&gleich?o.lage:null;scrollTo(0,z??scrollY+vEl(vor).getBoundingClientRect().top-kopfH()-60)}}
  if(bild)fliegen(bild,vor||v);
  if(wechsel&&!neu)(v?$('#stim h1'):vEl(vor)).focus({preventScroll:true});
  if(wechsel&&v)melde(`${kurz(o.b,o.c,v)}, ${zahl(o.T.find(x=>x.v==v).a,'Stimme','Stimmen')}`);
  if(!v&&au===null){if(!o.D&&!navigator.connection?.saveData)(window.requestIdleCallback||setTimeout)(()=>{if(ort==o)lade().catch(()=>{})},{timeout:2000});return}
  if(o.D)return;
  try{await lade()}catch{if(gilt()&&v)$('#stim .re2').innerHTML='<p class="leer">Die Stimmen ließen sich nicht laden. Prüfe die Verbindung.</p><button class="mehr" data-x="nochmal">Nochmals laden</button>';return}
  if(gilt()){landen();v?vers():zeichne()}
}
function zeichne(){
  const o=ort,n=$('#nur'),h=verse();n.hidden=o.autor===null;$('#text').classList.toggle('gefiltert',!n.hidden);$$('.dt .an').forEach(e=>e.classList.remove('an'));if(n.hidden)return;
  const m=A[o.autor];n.innerHTML=`<span>Nur <a href="${new URL(`autor/${m.s}/`,ROOT)}">${E(m.n)}</a>${h?', '+zahl(h.size,'Vers','Verse'):''}</span><a href="${url(o.b,o.c)}" data-zu>Alle zeigen</a>`;
  h?.forEach(v=>vEl(v)?.querySelectorAll('.dt i')[autoren(v).indexOf(o.autor)]?.classList.add('an'));
}

/* Übergang: Der Vers gleitet an seinen Platz, jeder Punkt wandert in sein Jahrhundert. Zurück wird nur weich überblendet. */
let laeufe=[],ziele=[],uhr=0;const buehne=$('#buehne');
const landen=()=>{clearTimeout(uhr);laeufe.forEach(a=>a.cancel());laeufe=[];ziele.forEach(e=>e.style.visibility='');ziele=[];buehne.replaceChildren()};
const lauf1=(e,k,o)=>laeufe.push(e.animate(k,{fill:'both',easing:'ease-out',...o}));
const teile=(ov,v)=>{const w=ov?$('#stim'):vEl(v);return{text:w.querySelector(ov?'.vt':'.t'),punkte:[...w.querySelectorAll(ov?'.zeit i':'.dt i')].map((e,x)=>[ov?+e.dataset.i:x,e])}};
const sicht=e=>{const r=e.getBoundingClientRect();return r.height&&r.bottom>0&&r.top<innerHeight?r:null};
function messen(t){
  const worte=[],g=document.createRange(),n=t.text.firstChild;
  for(const m of n.data.matchAll(/\S+/g)){g.setStart(n,m.index);g.setEnd(n,m.index+m[0].length);const c=g.getClientRects()[0];if(c)worte.push({t:m[0],x:c.x,y:c.y,h:c.height})}
  return{worte,punkte:new Map(t.punkte.map(([i,e])=>[i,e.getBoundingClientRect()]))};
}
// Sichtbare Teile der alten Ansicht als Bild behalten
function knips(ov,v){
  landen();if(ruhig.matches||!document.body.animate)return null;const t=teile(ov,v);if(!t.text)return null;
  const bild=document.createElement('div');bild.className=ov?'':'lesen'+($('#text').classList.contains('gefiltert')?' gefiltert':'');
  for(const e of $$(ov?'#stim .kopf,#stim .li,#stim .auf,#stim .ka':'#text>h1,#text>.hin,#text>.nur:not([hidden]),.v,#kap,.weiter')){
    const r=sicht(e);if(!r)continue;const k=e.cloneNode(true);if(!ov&&e.dataset.v==v)k.querySelectorAll('.t,.dt').forEach(x=>x.style.visibility='hidden');
    for(const x of[k,...k.querySelectorAll('[id],[data-v]')]){x.removeAttribute('id');x.removeAttribute('data-v')}
    Object.assign(k.style,{position:'absolute',margin:0,left:r.x+'px',top:r.y+'px',width:r.width+'px',maxWidth:'none'});bild.append(k)}
  return{m:messen(t),bild};
}
function fliegen(f,v){
  const ov=!!ort.v;buehne.replaceChildren(f.bild);
  if(!ov){lauf1(f.bild,[{opacity:1},{opacity:0}],{duration:160});
    for(const e of $$('#text>*:not(.fl),.v')){if(!sicht(e))continue;const da=+e.dataset.v==v;lauf1(e,[{opacity:0},{opacity:1}],da?{duration:200,delay:60}:{duration:340,delay:130})}
    const p={backgroundColor:'var(--pan)',boxShadow:'0 0 0 8px var(--pan)'};lauf1(vEl(v),[p,{...p,offset:.45},{backgroundColor:'transparent',boxShadow:'0 0 0 8px transparent'}],{duration:1100,easing:'ease-in-out'});
    uhr=setTimeout(landen,1150);return}
  const t=teile(true,v),n=messen(t),a=f.m.worte,z=n.worte,ease='cubic-bezier(.45,.05,.15,1)',zeile=(L,i)=>new Set(L.slice(0,i+1).map(w=>Math.round(w.y/6))).size;
  lauf1(f.bild,[{opacity:1},{opacity:0}],{duration:160});
  const flug=(e,p,q,delay,duration)=>{e.style.left=q.x+'px';e.style.top=q.y+'px';buehne.append(e);lauf1(e,[{transform:`translate(${p.x-q.x}px,${p.y-q.y}px) scale(${(p.height||p.h)/(q.height||q.h)})`},{transform:'none'}],{duration,delay,easing:ease})};
  if(a.length==z.length&&z.length){const c=getComputedStyle(t.text);
    z.forEach((w,i)=>{const e=document.createElement('b');e.textContent=w.t;e.style.cssText=`font:${c.font};line-height:${w.h}px`;flug(e,a[i],w,0,400);if(zeile(a,i)!=zeile(z,i))lauf1(e,[{opacity:1},{opacity:0,offset:.35},{opacity:0,offset:.6},{opacity:1}],{duration:400,easing:'linear'})});ziele.push(t.text)}
  t.punkte.forEach(([i,e],x)=>{const p=f.m.punkte.get(i),q=n.punkte.get(i);if(!p?.height||!q.height)return;const u=document.createElement('u');u.style.cssText=`width:${q.width}px;height:${q.height}px;background:${getComputedStyle(e).backgroundColor}`;flug(u,p,q,50+150*x/t.punkte.length,430);ziele.push(e)});
  ziele.forEach(e=>e.style.visibility='hidden');
  for(const e of $$('#stim .kopf,#stim .li>:not(.vt),#stim .re2'))lauf1(e,[{opacity:0},{opacity:1}],{duration:260,delay:e.className=='re2'?240:90});
  uhr=setTimeout(landen,650);
}
for(const e of['wheel','touchmove'])addEventListener(e,()=>{if(laeufe.length&&ort?.v)landen()},{passive:true});

/* Stellen */
let reg={},rn=0;
const mid=(o,x,b,c)=>`${B[b].s}-${c}-${x[0]}|${o.a}|${x[1].slice(0,40)}`;
const zitat=x=>{const[,t,s,a,z]=x,p=a-s,q=z-s;return `<p>${s?'… ':''}${E(t.slice(0,p))}<mark>${E(t.slice(p,q))}</mark>${E(t.slice(q))}${x[5]&&!/[.!?“"]$/.test(t)?' …':''}</p>`.replaceAll('\n\n',' ')};
const lang=(t,x)=>{let r='',p=0;for(const q of t.split('\n\n')){const a=Math.min(Math.max(x[3]-p,0),q.length),z=Math.min(Math.max(x[4]-p,0),q.length);r+=`<p>${E(q.slice(0,a))}${z>a?`<mark>${E(q.slice(a,z))}</mark>`:''}${E(q.slice(z))}</p>`;p+=q.length+2}return r};
const titel=o=>E(o.w)+(o.k&&o.k!=o.w?(/^\d/.test(o.k)?', ':'. ')+E(o.k):'');
function ein(o,x,b,c,wo,m,vorn='',hinten=''){
  const n=++rn,id=m?m.id:mid(o,x,b,c),da=merk.some(k=>k.id==id);reg[n]={o,x,id,m:m||{id,h:url(b,c,x[0]),n:kurz(b,c,x[0]),a:A[o.a].n,l:A[o.a].l,o:{w:o.w,k:o.k,u:o.u,p:o.p},x}};const r=reg[n].m;
  return `<div class="st" data-r="${n}">${wo?`<p class="kl"><a class="wo" href="${E(r.h[0]=='#'?alt(r.h):r.h)}">${E(r.n)}</a></p>`:''}<div class="z">${zitat(x)}</div><p class="kl">${titel(o)}</p><div class="tu">${vorn}${x[5]&&o.p!=null?'<button data-x="lang" aria-expanded="false">Im Zusammenhang</button>':''}<button data-x="merk" aria-pressed="${da}">${da?'Gemerkt':'Merken'}</button><button data-x="kopie">Kopieren</button>${/^https:\/\//.test(o.u)?`<a href="${E(o.u)}" target="_blank" rel="noopener">Ganzes Werk</a>`:''}${hinten}</div></div>`;
}
const datum=a=>a.y?Math.ceil(a.y/100):99;
// Kurzer Satz für den Überblick: der erste ganze Satz, der nicht nur den Vers zitiert
function satz(x){
  const[,t,s,a,z]=x,q=t.replaceAll('\n\n',' '),d=q.length-t.length,von=Math.max(0,a-s),bis=Math.max(0,z-s),k=q.slice(von,bis)||q,w=d?q:k+q.slice(bis),n=(s,c)=>s.split(c).length-1;
  const S=(w.match(/[^.!?]+[.!?…]+[“‘"]*/g)||[w]).map(e=>e.trim()),zit=e=>{let m=0,i=0;for(const c of e){if('„‚'.includes(c))i++;else if('“‘'.includes(c))i=Math.max(0,i-1);else if(i)m++}return m/Math.max(1,e.length)};
  let o=0,g='';for(const e of S){const b=n(e,'„')-n(e,'“');if(o<=0&&!b&&zit(e)<.4&&e.length>45){g=e;break}o+=b}
  g=(g||S.find(e=>e.length>45)||(w.length>45?w:q)).replace(/\s+/g,' ').replace(/^[ …“‘]+|[ …]+$/g,'');g=g[0].toUpperCase()+g.slice(1);
  return g.length>150?g.slice(0,g.lastIndexOf(' ',145)).replace(/[,;:– -]+$/,'')+' …':/[.!?“‘"]$/.test(g)?g:g+' …';
}
const kurzGenug=L=>L.length==1&&L[0][1][1].length<230,istAuf=(a,L)=>kurzGenug(L)||ort.alle!=!!ort.x[a];
let zeigt=[];
function vers(){
  const o=ort,x=o.T.find(x=>x.v==o.v),by=new Map;reg={};
  for(const q of o.D||[])for(const e of q.v)if(e[0]==o.v)by.has(q.a)?by.get(q.a).push([q,e]):by.set(q.a,[[q,e]]);
  const R=o.D?autoren(o.v):[],nur=o.autor!==null&&by.has(o.autor),aus=a=>by.get(a).some(l=>l[0].g),nk=R.filter(aus).length;
  const M=R.map((a,i)=>[a,i]).filter(([a])=>(!o.k||aus(a))&&(!nur||a===o.autor)),Z=M.filter(([a])=>!o.jh||datum(A[a])==o.jh);
  if(o.alle===null)o.alle=nur||R.length<=3;
  zeigt=Z.map(([a])=>[a,by.get(a).sort((p,q)=>q[1][6]-p[1][6])]);
  const h=nur?verse():null,nb=d=>{for(let v=o.v+d;v>0&&v<=o.T.length;v+=d)if(!h||h.has(v))return v;return 0},pf=(d,t,l)=>{const v=nb(d);return v?`<a class="pf" data-zu href="#${v}" aria-label="${l}: ${kurz(o.b,o.c,v)}">${t}</a>`:`<span class="pf aus">${t}</span>`},jt=j=>j==99?'Ohne Datum':j+'. Jahrhundert';
  const zeit=[1,2,3,4,5,6,7,8,99].filter(j=>j>1&&j<99||R.some(a=>datum(A[a])==j)).map(j=>{const L=M.filter(([a])=>datum(A[a])==j);return `<button data-x="jh" data-j="${j}" aria-pressed="${o.jh==j}" ${L.length?'':'disabled'} aria-label="${jt(j)}, ${zahl(L.length,'Stimme','Stimmen')}"><span>${L.map(([a,i])=>`<i data-i="${i}"${o.autor===null?'':` class="${a===o.autor?'an':'fremd'}"`}></i>`).join('')}</span>${j==99?'?':j+'.'}</button>`}).join('');
  const kann=zeigt.filter(([,L])=>!kurzGenug(L)),auf=kann.every(([a,L])=>istAuf(a,L)),y=scrollY;
  $('#stim').innerHTML=`<div class="kopf"><a data-zu="text" href="${url(o.b,o.c,0,o.autor!==null?'?autor='+A[o.autor].s:'')}">‹ Zurück zum Text</a><span>${pf(-1,'‹','Voriger Vers')}${pf(1,'›','Nächster Vers')}</span></div>
<div class="li"><h1 tabindex="-1">${E(B[o.b].n)} ${o.c},${o.v}</h1><p class="vt${dicht(x)?' w':''}">${E(x.t)}</p>${x.g?`<p class="gk" lang="grc">${E(x.g)}</p>`:''}${R.length?`<div class="zeit" role="group" aria-label="Nach Jahrhundert filtern">${zeit}</div><p class="kl">${nur?'Nur '+E(A[o.autor].n):o.jh?`${jt(o.jh)}: ${Z.length} von ${M.length}`:zahl(M.length,'Stimme','Stimmen')+(M.length>1?', nach Todesjahr. Tippe auf ein Jahrhundert.':'')}</p>${!nur&&nk&&nk<R.length?`<label class="ja"><input type="checkbox" id="nurk"${o.k?' checked':''}><span>Nur Ausleger dieses Buches (${nk})</span></label>`:''}${nur&&R.length>1?`<a class="alle" data-zu href="${url(o.b,o.c,o.v)}">Alle ${R.length} Stimmen zeigen</a>`:''}`:''}</div>
<div class="re2">${o.D?(kann.length>1?`<button class="auf" data-x="auf"><span class="pfeil${auf?' zu':''}">${auf?'Alle zuklappen':'Alle aufklappen'}</span></button>`:'')+(zeigt.map(e=>karte(...e)).join('')||'<p class="leer">Zu diesem Vers gibt es in der Sammlung keine Stimme.</p>'):x.a?'<div class="skel" aria-hidden="true"><i></i><i></i><i></i></div>':''}</div>`;
  if(scrollY!=y)scrollTo(0,y);
}
function karte(a,L){
  const m=A[a],o=ort,auf=istAuf(a,L),fest=kurzGenug(L),s=auf?L.map(([q,x],i)=>ein(q,x,o.b,o.c,false,null,i||fest?'':'<button class="zk" data-x="klapp"><span class="pfeil zu">Zuklappen</span></button>',i?'':`<a data-zu href="${url(o.b,o.c,0,'?autor='+m.s)}">Im Kapitel nur diese Stimme</a>`)):[];
  const kopf=`<span class="jahr">${m.y||'–'}</span><span><span class="wer">${E(m.n)}</span>`;
  return `<article class="ka" data-a="${a}"><h2>${fest?`<span class="zw">${kopf}</span></span>`:`<button class="zw" data-x="klapp" aria-expanded="${auf}">${kopf}${auf?'':`<span class="satz">${E(satz(L[0][1]))}</span><span class="pfeil">Weiterlesen</span>`}</span></button>`}</h2>${auf?`<div class="innen"><p class="kl"><a class="ueber" href="${new URL(`autor/${m.s}/`,ROOT)}">${E(m.d||'Über diese Stimme')}</a>${L.some(l=>l[0].g)?'. <strong>Ausleger</strong>':''}</p>${s[0]}${s.length>1?`<button class="mehr" data-x="mehr" aria-expanded="false">${zahl(s.length-1,'weitere Stelle','weitere Stellen')}</button><div class="rest" hidden>${s.slice(1).join('')}</div>`:''}</div>`:''}</article>`;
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
  const au=A.filter(a=>glatt(a.n).includes(glatt(q))).slice(0,9),ak=au.length?`<h2>Väter</h2><div class="az">${au.map(a=>`<a href="../autor/${a.s}/"><b><i class="pt ${sp(a.l)}"></i>${E(a.n)}</b><span>${ueber(a)}</span></a>`).join('')}</div>`:'';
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
function vaeter(){
  const j=$('[data-x=vjh][aria-pressed=true]')?.dataset.j,viel=$('#vviel').checked,L=$$('.va');let n=0;
  for(const e of L)n+=!(e.hidden=!!j&&e.dataset.j!=j||viel&&e.dataset.z<100);
  $('#vh').textContent=j||viel?`${j?(j==99?'Ohne Datum':j+'. Jahrhundert')+': ':''}${n} von ${L.length} Stimmen`:'Jeder Punkt ist eine Stimme, nach Todesjahr. Tippe auf ein Jahrhundert.';melde(n+' Stimmen');if($('.li').getBoundingClientRect().top<0)scrollTo(0,0);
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
  if(x=='vjh'){b.ariaPressed=b.ariaPressed!='true';$$('[data-x=vjh]').forEach(k=>k!=b&&(k.ariaPressed=false));vaeter()}
  if(x=='jh'){const j=+b.dataset.j;ort.jh=ort.jh==j?0:j;landen();vers();$(`[data-x=jh][data-j="${j}"]`)?.focus({preventScroll:true})}
  if(x=='auf'){const zu=!b.querySelector('.zu');ort.alle=zu;ort.x={};landen();vers();$('[data-x=auf]')?.focus({preventScroll:true})}
  if(x=='klapp'){const k=b.closest('.ka'),a=+k.dataset.a;ort.x[a]=!ort.x[a];k.outerHTML=karte(a,zeigt.find(e=>e[0]==a)[1]);const n=$(`.ka[data-a="${a}"]`),d=n.getBoundingClientRect().top-kopfH();if(d<0)scrollBy(0,d-8);n.querySelector('.zw').focus({preventScroll:true})}
  if(x=='mehr'){const d=b.nextElementSibling;d.hidden=!d.hidden;b.ariaExpanded=!d.hidden;b.dataset.t??=b.textContent;b.textContent=d.hidden?b.dataset.t:'Weniger zeigen'}
  if(x=='lang'){r.auf=!r.auf;if(r.auf){b.ariaBusy=true;const P=await grund;let i=P.length-1;while(P[i]>r.o.p)i--;try{const T=await hol(`t/${i}.json`);s.querySelector('.z').innerHTML=lang(T[r.o.p-P[i]],r.x)}catch{r.auf=false;melde('Die lange Fassung ließ sich nicht laden')}b.ariaBusy=false}else s.querySelector('.z').innerHTML=zitat(r.x);b.textContent=r.auf?'Kürzer':'Im Zusammenhang';b.ariaExpanded=r.auf;if(!r.auf)s.scrollIntoView({block:'nearest'})}
  if(x=='merk'){const da=merk.some(k=>k.id==r.id);merk=da?merk.filter(k=>k.id!=r.id):[...merk,r.m];lag('merk',merk);b.ariaPressed=!da;b.textContent=da?'Merken':'Gemerkt';melde(da?'Von der Merkliste genommen':'Gemerkt');mz()}
  if(x=='kopie')kopie(b,zitiere(r.m));if(x=='allekopie')kopie(b,merk.map(zitiere).join('\n\n'));
});
document.addEventListener('change',e=>{const t=e.target;if(t.id=='vviel')vaeter();if(t.id=='nurk'){ort.k=t.checked;ort.jh=0;vers();$('#nurk')?.focus({preventScroll:true})}if(t.id=='og'){opt.g=t.checked;wende()}if(t.id=='oz'){opt.n=t.checked;wende()}if(t.name=='ot'){opt.t=t.value;wende()}});
document.addEventListener('submit',e=>{if(e.target.id=='sf'){e.preventDefault();const q=$('#q2').value,a=adresse(q);$('#q2').blur();gehe(a&&a[1]?url(...a):new URL('suche/?q='+encodeURIComponent(q.trim()),ROOT))}if(e.target.id=='vf'){e.preventDefault();vsuche()}});
document.addEventListener('keydown',e=>{
  if(e.target.matches('input,select,textarea')||e.altKey||$('#geh').open)return;
  if(e.key=='/'||(e.metaKey||e.ctrlKey)&&e.key=='k'){e.preventDefault();return oeffne()}if(e.metaKey||e.ctrlKey)return;
  if(!ort?.v)return;
  if(e.key=='ArrowRight'||e.key=='ArrowLeft'){const a=$$('#stim .kopf .pf')[e.key=='ArrowRight'?1:0];if(a?.href){e.preventDefault();gehe(a.href,'ersetze')}}
  if(e.key=='Escape'&&!$('#dar').matches(':popover-open'))schliess();
});
eng.addEventListener('change',wende);
mz();const a0=ohne(steht)==ROOT.href&&alt(location.hash);if(a0)location.replace(a0);else{aufbau();if(+location.hash.slice(1))html.classList.add('vers-auf');zustand(true)}
if('serviceWorker'in navigator&&(location.protocol=='https:'||location.hostname=='localhost'))addEventListener('load',()=>navigator.serviceWorker.register(new URL('sw.js',ROOT)).catch(()=>{}));
}
