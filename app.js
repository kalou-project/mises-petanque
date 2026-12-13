
{
const IDS=['A','B','C'];
const COEF=[1,1.4,2,2.8,4,5.6,8,11];
const DEF={teams:64,mise:10,retType:'none',ret:0,ajout:0,arr:1,restWin:true,view:'calc',cur:'T',
  share:{A:60,B:35,C:5},n:null,start:{A:2,B:1,C:0},refund:{A:2,B:2,C:2},coef:{A:COEF.slice(),B:COEF.slice(),C:COEF.slice()},minR:{A:true,B:true,C:true},fmt:'d',miseBy:{d:10,t:15},smallBy:{d:{A:5,B:5,C:5},t:{A:7.5,B:10,C:7.5}},rminBy:{d:{A:{'Gagnants des demi-finales':15},B:{},C:{}},t:{A:{'Gagnants des demi-finales':22.5},B:{},C:{}}},halfN:{A:0,B:2,C:1},trk:{A:{},B:{},C:{}},all:{},asg:{},pick:'A'};
const KEY='petanque-mises-v2';
const clone=o=>JSON.parse(JSON.stringify(o));
let S;
try{S={...clone(DEF),...JSON.parse(localStorage.getItem(KEY)||'{}')}}catch(e){S=clone(DEF)}
if(S.minR&&S.minR.B==='half')S.minR.B=true;
if(!S.rminBy){S.rminBy=clone(DEF.rminBy);if(S.rmin)S.rminBy.d=S.rmin;S.miseBy={d:S.mise||10,t:15}}
if(S.smallBy&&typeof S.smallBy.d!=='object')S.smallBy=clone(DEF.smallBy);
S.retType='none';S.ret=0;S.arr=1;S.restWin=true;
if(!['d','t'].includes(S.fmt))S.fmt='d';S.rmin=S.rminBy[S.fmt];S._f=S.fmt;
if(!S.halfN)S.halfN={A:0,B:2,C:1};delete S.half1;if(S.minR&&S.minR.C===false)S.minR.C=true;
S.share={A:60,B:35,C:5};S.nEdited=false;
if(!['T','A','B','C'].includes(S.cur))S.cur='T';if(!['A','B','C'].includes(S.pick))S.pick='A';if(!S.asg||typeof S.asg!=='object')S.asg={};if(!['calc','trk'].includes(S.view))S.view='calc';
const $=id=>document.getElementById(id);
const eur=v=>new Intl.NumberFormat('fr-FR',{style:'currency',currency:'EUR',minimumFractionDigits:Math.abs(v%1)>0.001?2:0,maximumFractionDigits:2}).format(v);
const num=v=>{const x=parseFloat(String(v).replace(',','.'));return isFinite(x)?x:0};
const fr=v=>String(v).replace('.',',');
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}};
const estN=()=>{const a=Math.round(S.teams/4),c=Math.round(S.teams/4);return{A:a,B:Math.max(0,S.teams-a-c),C:c}};
// Équipes par concours : la répartition de l'onglet Équipes si toutes les équipes y sont placées, sinon l'estimation
const autoN=()=>{const k={A:0,B:0,C:0};let t=0;for(const x in S.asg)if(+x<=S.teams&&k[S.asg[x]]!=null){k[S.asg[x]]++;t++}return S.teams>0&&t===S.teams?k:estN()};
const ord=k=>k===1?'1re':k+'e';
const rname=r=>r<=2?'de la finale':r<=4?'des demi-finales':r<=8?'des quarts':r<=16?'des huitièmes':r<=32?'des seizièmes':r<=64?'des 32es':`du tour à ${r}`;
const COL={A:'#1f3d73',B:'#4a7bb7',C:'#8b6f52'};
let R={};

function phases(id,n){
  const st=S.start[id],L=[{label:`Entrée dans le ${id}`,w:n,tot:st}];
  let rem=n,j=0;
  while(rem>1){j++;L.push({label:rem<=2?'Vainqueur':`Gagnants ${rname(rem)}`,w:Math.floor(rem/2),tot:st+j});rem=Math.ceil(rem/2)}
  return L;
}

const sm=id=>S.smallBy[S.fmt][id]??S.mise/2;
const first=id=>S.halfN[id]>=1?sm(id):S.mise;
function syncFmt(){
  if(S._f===S.fmt)return;S._f=S.fmt;
  S.mise=S.miseBy[S.fmt];S.rmin=S.rminBy[S.fmt];
  const mi=document.getElementById('mise');if(mi)mi.value=fr(S.mise);
}
function calc(){
  syncFmt();S.miseBy[S.fmt]=S.mise;
  S.teams=Math.max(0,Math.round(S.teams));
  S.n=autoN();
  const total=S.teams*S.mise;
  const ret=S.retType==='pct'?total*S.ret/100:S.retType==='eq'?S.teams*S.ret:0;
  const pot=Math.max(0,total-ret+S.ajout);
  const step=S.arr,fl=v=>Math.max(0,Math.floor(v/step+1e-9)*step);
  const warnTop=[];
  const shSum=IDS.reduce((a,i)=>a+S.share[i],0);
  if(Math.abs(shSum-100)>0.01)warnTop.push(`Les parts font ${fr(shSum)} % au lieu de 100 %.`);
  const nSum=IDS.reduce((a,i)=>a+S.n[i],0);
  if(nSum!==S.teams)warnTop.push(`A + B + C = ${nSum} équipes, pour ${S.teams} inscrites.`);
  R={total,ret,pot,warnTop,c:{}};
  const pre={};let refunds=0;
  for(const id of IDS){
    const n=S.n[id],P=phases(id,n);
    const paid=P.map((p,i)=>({...p,i,amt:0})).filter(p=>p.tot>=S.refund[id]&&p.w>0);
    pre[id]={n,P,paid};if(paid[0])refunds+=paid[0].w*first(id);
  }
  const extra=pot-refunds,short=extra<0;
  if(short)warnTop.push(`La somme à distribuer (${eur(pot)}) ne suffit pas à rendre toutes les mises (${eur(refunds)}).`);
  R.refunds=refunds;R.extra=Math.max(0,extra);
  let avail=Math.max(0,extra),missing=0;
  for(const id of IDS){
    const q=pre[id],rs=q.paid.slice(1),mode=S.minR[id],m=S.mise;
    const cost=v=>rs.reduce((a,p,i)=>a+p.w*v[i],0);
    q.mins=rs.map(()=>0);q.ok=true;q.got=0;
    if(short||!rs.length)continue;
    const ov=S.rmin[id]||{},app=v=>v.map((x,i)=>ov[rs[i].label]!=null?ov[rs[i].label]:x);
    let cands=[rs.map((_,i)=>mode?(i+1<S.halfN[id]?sm(id):m):0)];
    if(mode==='half')for(let k=1;k<=rs.length;k++)cands.push(rs.map((_,i)=>i<k?sm(id):m));
    cands=cands.map(v=>{let lo=first(id);return app(v).map(x=>lo=Math.max(lo,x))});
    const fit=cands.find(v=>cost(v)<=avail+1e-9);
    if(fit){q.mins=fit;q.got=cost(fit);avail-=q.got}
    else{q.ok=false;q.got=avail;q.lack=cost(cands[cands.length-1])-avail;missing+=q.lack;avail=0}
  }
  if(missing>0)warnTop.push(`Il manque ${eur(missing)} pour respecter les remises minimum (le A est servi en premier, puis le B). Ajoutez cette somme dans « Ajout de l'organisateur » ou baissez le minimum d'un concours.`);
  const budget={};
  for(const id of IDS){const q=pre[id],ref=q.paid[0]?q.paid[0].w*first(id):0;budget[id]=short?(refunds?pot*ref/refunds:0):ref+q.got+avail*S.share[id]/100}
  // remplissage : remise = min(plafond, max(mini, u × coef)), u choisi pour dépenser le budget
  const solve=(id,cp,caps)=>{
    const {n,P,mins,ok,lack}=pre[id],warn=[];
    const paid=pre[id].paid.map(p=>({...p}));
    if(!ok)warn.push(`Il manque ${eur(lack)} pour donner les remises minimum du ${id}.`);
    let left=cp;
    if(paid.length){
      const f=paid[0];
      if(!short){f.amt=first(id);f.refund=!(S.halfN[id]>=1)}else f.amt=fl(cp/f.w);
      left=cp-f.w*f.amt;
      const rs=paid.slice(1),ws=rs.reduce((x,p)=>x+p.w,0);
      let lo=f.amt;const mn=rs.map((p,k)=>lo=Math.max(lo,mins[k]));
      const cf=rs.map((p,k)=>S.coef[id][k]??1);
      const cap=rs.map((p,k)=>{let c=caps&&caps[p.label];c=c==null?Infinity:c;if(S.minR[id]&&k+1<S.halfN[id])c=Math.min(c,sm(id));return Math.max(c,mn[k])});
      rs.forEach((p,k)=>{p.coef=cf[k];p.k=k});
      if(!ok){rs.forEach(p=>p.amt=ws?fl(left/ws):0)}
      else{
        const at=u=>rs.map((p,k)=>Math.min(cap[k],Math.max(mn[k],u*cf[k])));
        const tot=u=>at(u).reduce((a,v,k)=>a+rs[k].w*v,0);
        let u0=0,u1=1e5;
        if(tot(u1)<=left)u0=u1;else for(let i=0;i<60;i++){const m=(u0+u1)/2;if(tot(m)<=left)u0=m;else u1=m}
        const v=at(u0);rs.forEach((p,k)=>p.amt=Math.max(Math.min(mn[k],v[k]),fl(v[k]+1e-6)));
      }
    }else if(n>0)warn.push(`Aucun tour payé : la mise est rendue trop tard pour ${n} équipes.`);
    let dist=paid.reduce((a,p)=>a+p.w*p.amt,0),rest=Math.round((cp-dist)*100)/100;
    const last=paid[paid.length-1];
    if(S.restWin&&ok&&last&&last.w===1&&rest>0){
      const c=caps&&caps[last.label]!=null?caps[last.label]:Infinity;
      const add=Math.max(0,Math.min(fl(rest),fl(c-last.amt)));last.amt+=add;dist+=add;rest=Math.round((rest-add)*100)/100}
    const win=paid.reduce((a,p)=>a+p.amt,0);
    return {n,cp,P,paid,dist,rest,win,warn,mins};
  };
  const capOf=c=>Object.fromEntries(c.paid.map(p=>[p.label,p.amt]));
  // A d'abord, puis B plafonné par A, puis C plafonné par B ; ce qui ne peut pas être donné revient au A
  let back=0,cA,cB,cC;
  for(let it=0;it<5;it++){
    cA=solve('A',budget.A+back);cB=solve('B',budget.B,capOf(cA));cC=solve('C',budget.C,capOf(cB));
    const nb=(short||!pre.B.ok||!pre.C.ok)?0:Math.floor((cB.rest+cC.rest)/S.arr)*S.arr;
    if(nb<=back+1e-9)break;back=nb;
  }
  if(back>0){cB.cp-=Math.min(cB.rest,back);cB.rest=Math.max(0,Math.round((cB.rest-back)*100)/100);const r2=Math.max(0,back-(budget.B-cB.cp));cC.cp-=r2;cC.rest=Math.max(0,Math.round((cC.rest-r2)*100)/100)}
  R.c={A:cA,B:cB,C:cC};
  render();save();
}

function render(){
  $('pot').textContent=eur(R.pot);
  $('potsub').innerHTML=`à distribuer · ${S.teams} ${S.fmt==='t'?'triplettes':'doublettes'} · mises <b>${eur(R.total)}</b> · mises rendues ${eur(R.refunds)}`;
  $('split').innerHTML=IDS.map(id=>`<div style="flex:${Math.max(R.c[id].cp,1)};background:${COL[id]};color:#fff">${id} ${eur(R.c[id].cp)}</div>`).join('');
  $('warnTop').textContent=R.warnTop.join(' ');
  $('retRow').hidden=S.retType==='none';
  $('retLab').textContent=S.retType==='pct'?'Pourcentage retenu':'Retenue par équipe (€)';
  $('restWin').value=S.restWin?'1':'0';
  document.querySelectorAll('nav button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.view===S.view));
  $('calc').hidden=S.view!=='calc';$('trk').hidden=S.view!=='trk';
  segs();
  if(S.view==='calc')cards();else track();
}

function cards(){
  $('cards').innerHTML=IDS.map(id=>{
    const c=R.c[id],st=S.start[id];
    const opts=[st,st+1,st+2,st+3].filter(v=>v>=1).map(v=>`<option value="${v}"${v===S.refund[id]?' selected':''}>${ord(v)} partie gagnée</option>`).join('');
    const rows=c.P.map((p,i)=>{
      const q=c.paid.find(x=>x.i===i);
      return `<tr class="${q&&q.refund?'refund':''}"><td><b>${p.label}</b><small>${p.tot?ord(p.tot)+' partie gagnée':'0 partie gagnée'}</small></td><td>${p.w}</td>
      <td>${q&&q.k!==undefined?`<input data-cid="${id}" data-k="${q.k}" value="${fr(q.coef)}" inputmode="decimal" aria-label="Coefficient ${p.label}">`:q&&q.refund?'<small>mise</small>':'<small>—</small>'}</td>
      <td>${q&&q.k!==undefined?`<input data-mid="${id}" data-lab="${p.label}" value="${S.rmin[id]&&S.rmin[id][p.label]!=null?fr(S.rmin[id][p.label]):''}" placeholder="${fr(c.mins[q.k])}" inputmode="decimal" aria-label="Remise minimum ${p.label}">`:''}</td>
      <td class="n">${q?`<span class="amt" style="color:${COL[id]}">${eur(q.amt)}</span>`:'<span class="muted">0 €</span>'}</td></tr>`}).join('');
    return `<section><div class="chead" style="background:${COL[id]}"><h2>Concours ${id}<span>${eur(c.cp)}</span></h2>
    <small>${c.n} équipes · le vainqueur touche ${eur(c.win)} au total</small></div>
    <div class="f" style="border-top:0"><label for="rf${id}">Première remise à la</label><select id="rf${id}" data-rf="${id}">${opts}</select></div>
    <div class="f" hidden><label for="sm${id}">Petite remise (€)<small>Montant des premiers tours</small></label><input id="sm${id}" data-sm="${id}" value="${fr(sm(id))}" inputmode="decimal"></div>
    <div class="f" hidden><label for="h1${id}">Tours à ${eur(sm(id))} au début<small>Ensuite au moins ${eur(S.mise)}</small></label><select id="h1${id}" data-h1="${id}">${[0,1,2,3].map(v=>`<option value="${v}"${S.halfN[id]===v?' selected':''}>${v===0?'Aucun':v+' tour'+(v>1?'s':'')}</option>`).join('')}</select></div>
    <div class="f" hidden><label for="mr${id}">Remise mini aux tours suivants</label><select id="mr${id}" data-mr="${id}"><option value="1"${S.minR[id]===true?' selected':''}>${eur(S.mise)} à chaque tour</option><option value="half"${S.minR[id]==='half'?' selected':''}>${eur(S.mise/2)} au début, puis ${eur(S.mise)}</option><option value="0"${S.minR[id]?'':' selected'}>Aucune</option></select></div>
    <table><thead><tr><th>Phase</th><th>Éq.</th><th>Coef.</th><th>Mini €</th><th class="n">Remise</th></tr></thead><tbody>${rows}</tbody></table>
    <div class="tot"><div><span>Distribué</span><b>${eur(c.dist)}</b></div>${c.rest>=0.5?`<div><span>Non distribué</span><b>${eur(c.rest)}</b></div>`:''}<div><span>Vainqueur</span><b>${eur(c.win)}</b></div></div>
    <div class="warn">${c.warn.join(' ')}</div>
    <div class="act"><button class="btn" data-go="${id}" style="background:${COL[id]}">Payer les équipes du ${id}</button></div></section>`}).join('');
}

function cand(id,pi){
  const c=R.c[id],ph=c.paid[pi],key=ph.i;
  if(S.all[id+key])return{list:Array.from({length:S.teams},(_,i)=>i+1),all:true};
  if(pi===0){
    const mine=Object.keys(S.asg).filter(t=>S.asg[t]===id&&+t<=S.teams).map(Number).sort((a,b)=>a-b);
    if(mine.length)return{list:mine,all:false};
    const taken=new Set(Object.keys(S.asg).filter(t=>S.asg[t]).map(Number));
    for(const o of IDS)if(o!==id&&R.c[o].paid[0]){for(const [t,s] of Object.entries(S.trk[o][R.c[o].paid[0].i]||{}))if(s)taken.add(+t)}
    return{list:Array.from({length:S.teams},(_,i)=>i+1).filter(t=>!taken.has(t)),all:false};
  }
  const prev=S.trk[id][c.paid[pi-1].i]||{};
  return{list:Object.keys(prev).filter(t=>prev[t]).map(Number).sort((a,b)=>a-b),all:false};
}

function assign(){
  const cnt={A:0,B:0,C:0};for(const t in S.asg)if(+t<=S.teams&&cnt[S.asg[t]]!=null)cnt[S.asg[t]]++;
  const free=S.teams-cnt.A-cnt.B-cnt.C;
  $('phases').innerHTML=`<h2>Répartir les équipes</h2>
  <p class="note" style="margin-top:0">Après les 2 premières parties : choisissez A, B ou C, puis touchez les numéros des équipes qui vont dans ce concours. Touchez à nouveau pour retirer. Une équipe ne peut être que dans un seul concours.</p>
  <div class="seg big" style="margin:10px 0">${IDS.map(i=>`<button data-pick="${i}" aria-pressed="${S.pick===i}" style="${S.pick===i?`background:${COL[i]}`:''}">Vers le ${i}<small>${cnt[i]} / ${S.n[i]} équipes</small></button>`).join('')}</div>
  <small>${free} équipe${free>1?'s':''} pas encore répartie${free>1?'s':''}</small>
  <div class="grid">${Array.from({length:S.teams},(_,k)=>{const t=k+1,a=S.asg[t];return `<button data-a="${t}" class="${a?'as':''}" style="${a?`background:${COL[a]};border-color:${COL[a]}`:''}" aria-label="Équipe ${t}${a?' en '+a:''}">${t}${a?`<i>${a}</i>`:''}</button>`}).join('')}</div>`;
}

function track(){
  $('trkHead').hidden=S.cur==='T';
  if(S.cur==='T'){assign();return}
  const id=S.cur,c=R.c[id],T=S.trk[id];
  let given=0,due=0;
  $('phases').innerHTML=c.paid.map((p,pi)=>{
    const m=T[p.i]||{},pd=Object.values(m).filter(s=>s>=1).length;
    given+=pd*p.amt;due+=p.w*p.amt;
    const {list,all}=cand(id,pi);
    const g=list.length?list.map(t=>`<button class="s${m[t]?2:0}" data-t="${t}" data-p="${p.i}" aria-label="Équipe ${t}">${t}</button>`).join('')
      :`<p class="note">Marquez d'abord les gagnants de la phase précédente.</p>`;
    return `<div class="ph"><div class="phh"><b>${p.label}</b><small>${ord(p.tot)} partie gagnée</small></div>
    <div class="give" style="background:${COL[id]}">Donner<b>${eur(p.amt)}</b>à chaque équipe${p.refund?' (mise rendue)':''}</div>
    <div class="cnt${pd>=p.w?' full':''}"><b>${pd} / ${p.w}</b><span>${pd>=p.w?'Complet : tour terminé':'équipes payées'}<br>${eur(pd*p.amt)} remis</span></div>
    <div class="grid${pd>=p.w?' full':''}">${g}</div>
    <button class="link" data-all="${id+p.i}">${all?'Ne montrer que les équipes qualifiées':'Afficher toutes les équipes'}</button></div>`}).join('')||'<p class="note">Aucun tour payé dans ce concours.</p>';
  $('trkTot').innerHTML=`<div><span>Remis</span><b>${eur(given)}</b></div><div><span>Reste à remettre</span><b>${eur(Math.max(0,due-given))}</b></div><div><span>Part du ${id}</span><b>${eur(c.cp)}</b></div>`;
  $('trkTitle').innerHTML=`Concours ${id}<span style="color:${COL[id]}">vainqueur ${eur(c.win)}</span>`;
  $('trkProg').style.width=(due?given/due*100:0)+'%';
}

function segs(){
  document.querySelectorAll('[data-seg]').forEach(g=>{
    const key=g.dataset.seg;
    g.querySelectorAll('button').forEach(b=>{
      b.setAttribute('aria-pressed',String(b.dataset.v)===String(S[key]));
      b.onclick=()=>{S[key]=isNaN(b.dataset.v)?b.dataset.v:+b.dataset.v;calc()};
    });
  });
}

function fill(){
  for(const id of ['teams','mise','ret','ajout'])$(id).value=fr(S[id]);
  if(!S.n)S.n=estN();
  for(const i of IDS){$('sh'+i).value=fr(S.share[i]);$('n'+i).value=S.n[i]}
  calc();
}

['teams','mise','ret','ajout'].forEach(id=>$(id).addEventListener('input',e=>{S[id]=num(e.target.value);if(id==='teams'&&!S.nEdited){S.n=estN();for(const i of IDS)$('n'+i).value=S.n[i]}calc()}));
document.querySelectorAll('[data-step]').forEach(b=>b.onclick=()=>{const id=b.dataset.step;S[id]=Math.max(0,num(S[id])+ +b.dataset.d);$(id).value=fr(S[id]);if(id==='teams'&&!S.nEdited){S.n=estN();for(const i of IDS)$('n'+i).value=S.n[i]}calc()});
for(const i of IDS){
  $('sh'+i).addEventListener('input',e=>{S.share[i]=num(e.target.value);calc()});
  $('n'+i).addEventListener('input',e=>{S.n[i]=Math.max(0,Math.round(num(e.target.value)));S.nEdited=true;calc()});
}
$('reest').onclick=()=>{S.nEdited=false;S.n=estN();fill()};
$('restWin').onchange=e=>{S.restWin=e.target.value==='1';calc()};
document.querySelectorAll('nav button').forEach(b=>b.onclick=()=>{S.view=b.dataset.view;calc();try{scrollTo(0,0)}catch(e){}});
$('cards').addEventListener('click',e=>{const b=e.target.closest('[data-go]');if(b){S.view='trk';S.cur=b.dataset.go;calc();try{scrollTo(0,0)}catch(x){}}});
let tt;const toast=m=>{const t=$('toast');t.textContent=m;t.hidden=false;clearTimeout(tt);tt=setTimeout(()=>t.hidden=true,2500)};
$('cards').addEventListener('change',e=>{
  const t=e.target;
  if(t.dataset.mid){const o=S.rmin[t.dataset.mid]=S.rmin[t.dataset.mid]||{};if(t.value.trim()==='')delete o[t.dataset.lab];else o[t.dataset.lab]=Math.max(0,num(t.value));calc()}
  if(t.dataset.sm){S.smallBy[S.fmt][t.dataset.sm]=num(t.value);calc()}
  if(t.dataset.h1){S.halfN[t.dataset.h1]=+t.value;calc()}
  if(t.dataset.mr){S.minR[t.dataset.mr]=t.value==='1'?true:t.value==='half'?'half':false;calc()}
  if(t.dataset.rf){S.refund[t.dataset.rf]=+t.value;calc()}
  if(t.dataset.cid){S.coef[t.dataset.cid][+t.dataset.k]=Math.max(0,num(t.value));calc()}
});
let undoKey=null,undoT;
$('phases').addEventListener('click',e=>{
  const b=e.target.closest('button');if(!b)return;
  if(b.dataset.all){S.all[b.dataset.all]=!S.all[b.dataset.all];calc();return}
  if(b.dataset.pick){S.pick=b.dataset.pick;calc();return}
  if(b.dataset.a){const t=b.dataset.a;if(S.asg[t]===S.pick){delete S.asg[t];toast(`Équipe ${t} retirée du ${S.pick}`)}else{S.asg[t]=S.pick;toast(`Équipe ${t} → concours ${S.pick}`)}calc();return}
  const T=S.trk[S.cur],p=b.dataset.p,t=b.dataset.t;
  T[p]=T[p]||{};const ph=R.c[S.cur].paid.find(x=>x.i==p),key=S.cur+p+'-'+t;
  const nb=Object.values(T[p]).filter(s=>s>=1).length;
  if(!T[p][t]&&nb>=ph.w){toast(`Tour complet : ${ph.w} équipes déjà payées. Pour en changer une, touchez deux fois une équipe payée pour l'annuler.`);return}
  if(!T[p][t]){T[p][t]=2;undoKey=null;toast(`Équipe ${t} gagnante : ${eur(ph.amt)} donnés`)}
  else if(undoKey===key){delete T[p][t];undoKey=null;toast(`Équipe ${t} : paiement annulé`)}
  else{undoKey=key;clearTimeout(undoT);undoT=setTimeout(()=>undoKey=null,4000);toast(`Équipe ${t} déjà payée. Touchez encore pour annuler.`);return}
  calc();
});
let armed=null;
$('clear').onclick=()=>{
  const b=$('clear');
  if(armed){clearTimeout(armed);armed=null;S.trk={A:{},B:{},C:{}};S.all={};S.asg={};b.textContent='Effacer le suivi';calc();return}
  b.textContent='Toucher encore pour tout effacer';armed=setTimeout(()=>{armed=null;b.textContent='Effacer le suivi'},4000);
};
$('copy').onclick=async()=>{
  const L=[`Concours : ${S.teams} ${S.fmt==='t'?'triplettes':'doublettes'}, mise ${eur(S.mise)} par équipe`,`Total des mises : ${eur(R.total)} · Retenue : ${eur(R.ret)}`+(S.ajout?` · Ajout : ${eur(S.ajout)}`:''),`À distribuer : ${eur(R.pot)}`];
  for(const id of IDS){const c=R.c[id];L.push('',`CONCOURS ${id} (${c.n} équipes) : ${eur(c.cp)}`);c.paid.forEach(p=>L.push(`${p.label} (${p.w} éq.) : ${eur(p.amt)}${p.refund?' (mise rendue)':''}`));L.push(`Vainqueur : ${eur(c.win)} au total · Reste : ${eur(c.rest)}`)}
  try{await navigator.clipboard.writeText(L.join('\n'));$('copied').textContent='Résumé copié, vous pouvez le coller dans un SMS.'}
  catch(e){$('copied').textContent='Copie refusée par le navigateur.'}
};
$('bkSave').onclick=async()=>{
  save();const d=new Date(),z=n=>String(n).padStart(2,'0');
  const name=`mises-petanque-${d.getFullYear()}-${z(d.getMonth()+1)}-${z(d.getDate())}-${z(d.getHours())}h${z(d.getMinutes())}.json`;
  const txt=JSON.stringify({app:'mises-petanque',v:1,date:d.toISOString(),data:S});
  const f=new File([txt],name,{type:'application/json'});
  try{if(navigator.canShare&&navigator.canShare({files:[f]})){await navigator.share({files:[f],title:'Sauvegarde mises pétanque'});toast('Sauvegarde prête');return}}
  catch(e){if(e&&e.name==='AbortError')return}
  const a=document.createElement('a');a.href=URL.createObjectURL(f);a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),5000);toast('Sauvegarde téléchargée');
};
$('bkLoad').onclick=()=>{$('bkFile').value='';$('bkFile').click()};
$('bkFile').onchange=async e=>{
  const file=e.target.files[0];if(!file)return;
  let o;try{o=JSON.parse(await file.text())}catch(err){o=null}
  if(!o||o.app!=='mises-petanque'||!o.data||typeof o.data!=='object'||typeof o.data.teams!=='number'){toast('Ce fichier n\'est pas une sauvegarde de l\'app.');return}
  const when=o.date?new Date(o.date).toLocaleString('fr-FR',{dateStyle:'short',timeStyle:'short'}):'?';
  if(!confirm(`Restaurer la sauvegarde du ${when} (${o.data.teams} équipes) ? Les données actuelles de ce téléphone seront remplacées.`))return;
  try{localStorage.setItem(KEY,JSON.stringify(o.data))}catch(err){toast('Restauration impossible.');return}
  location.reload();
};
$('reset').onclick=()=>{const trk=S.trk,all=S.all;S={...clone(DEF),trk,all};fill()};
fill();
}

if('serviceWorker' in navigator){
  const had=!!navigator.serviceWorker.controller;
  navigator.serviceWorker.register('sw.js',{updateViaCache:'none'}).then(r=>{
    r.update().catch(()=>{});
    document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')r.update().catch(()=>{})});
  }).catch(()=>{});
  navigator.serviceWorker.addEventListener('controllerchange',()=>{
    if(!had)return;
    const b=document.createElement('button');
    b.textContent='Nouvelle version disponible : toucher pour mettre à jour';
    b.style.cssText='position:fixed;left:12px;right:12px;bottom:calc(100px + env(safe-area-inset-bottom));z-index:9;min-height:56px;border:0;border-radius:14px;background:#d9822b;color:#fff;font:700 17px system-ui,sans-serif;box-shadow:0 6px 20px rgba(0,0,0,.35)';
    b.onclick=()=>location.reload();
    document.body.appendChild(b);
  });
}
