'use strict';
const sum=a=>a.reduce((n,c)=>n+(c?c.value:0),0);
function shuffle(a){for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
function deck(){const d=[];for(let v=-2;v<=12;v++)for(let i=0;i<(v===-2?5:v===0?15:10);i++)d.push({id:d.length,value:v,up:false});return d}
function round(totals=[0,0],number=1,starter=null,rev=0,history=[]){const d=shuffle(deck()),grids=[d.splice(0,12),d.splice(0,12)],top=d.pop();top.up=true;return {grids,stock:d,pile:[top],totals:[...totals],number,starter,phase:'setup',turn:null,ender:null,held:null,source:null,rev,history:[...history],last:null,event:'Retourne deux cartes',ready:[false,false]}}
function clearColumns(s,p){const g=s.grids[p];let count=0;for(let col=0;col<4;col++){const ids=[col,col+4,col+8],cards=ids.map(i=>g[i]);if(cards.every(c=>c&&c.up&&c.value===cards[0].value)){for(const i of ids){s.pile.push(g[i]);g[i]=null}count++}}return count}
function score(s){for(let p=0;p<2;p++){for(const c of s.grids[p])if(c)c.up=true;clearColumns(s,p)}const raw=s.grids.map(sum),points=[...raw];if(raw[s.ender]>0&&raw[s.ender]>=raw[1-s.ender])points[s.ender]*=2;s.totals=s.totals.map((v,p)=>v+points[p]);s.last={raw,points,doubled:points[s.ender]!==raw[s.ender]};s.history.push({round:s.number,...s.last});s.phase=s.totals.some(v=>v>=100)?'gameover':'result';s.turn=null;s.event='Manche terminée';s.ready=[false,false]}
function endTurn(s,p){const n=clearColumns(s,p);s.held=null;s.source=null;if(n)s.event=n+' colonne'+(n>1?'s':'')+' supprimée'+(n>1?'s':'');if(s.ender!==null){score(s);return}if(s.grids[p].every(c=>!c||c.up)){s.ender=p;s.event='Dernier tour pour l’adversaire'}s.turn=1-p;s.phase='choose'}
function draw(s){if(!s.stock.length&&s.pile.length>1){const t=s.pile.pop();s.stock=shuffle(s.pile);for(const c of s.stock)c.up=false;s.pile=[t]}return s.stock.pop()||null}
function act(s,p,a){if(!a||![0,1].includes(p))return false;const g=s.grids[p],i=a.i,c=Number.isInteger(i)&&i>=0&&i<12?g[i]:null;
 if(s.phase==='setup'){if(a.type!=='reveal'||!c||c.up||g.filter(c=>c&&c.up).length>=2)return false;c.up=true;if(s.grids.every(g=>g.filter(c=>c&&c.up).length===2)){const n=s.grids.map(g=>sum(g.filter(c=>c&&c.up)));s.turn=s.starter??(n[0]===n[1]?Math.floor(Math.random()*2):n[0]>n[1]?0:1);s.phase='choose';s.event='La manche commence'}}
 else if(s.phase==='result'||s.phase==='gameover'){if(a.type!=='next'||s.ready[p])return false;s.ready[p]=true;if(s.ready.every(Boolean)){const n=s.phase==='gameover'?round([0,0],1,null,s.rev,s.history.slice(0,0)):round(s.totals,s.number+1,s.ender,s.rev,s.history);Object.assign(s,n)}}
 else{if(s.turn!==p)return false;if(s.phase==='choose'){if(a.type==='take_swap'&&c&&s.pile.length){const d=s.pile.pop();c.up=true;s.pile.push(c);g[i]=d;d.up=true;s.event='Carte échangée';endTurn(s,p)}else if(a.type==='draw'){const d=draw(s);if(!d)return false;d.up=true;s.held=d;s.source='stock';s.phase='swap';s.event='Carte piochée'}else if(a.type==='take'&&s.pile.length){s.held=s.pile.pop();s.source='pile';s.phase='swap';s.event='Défausse choisie'}else return false}
 else if(s.phase==='swap'){if(a.type==='swap'&&c&&s.held){c.up=true;s.pile.push(c);g[i]=s.held;g[i].up=true;s.event='Carte échangée';endTurn(s,p)}else if(a.type==='reject'&&s.source==='stock'&&s.held){s.pile.push(s.held);s.held=null;s.source=null;s.phase='reveal';s.event='Retourne une carte cachée'}else return false}
 else if(s.phase==='reveal'){if(a.type!=='reveal'||!c||c.up)return false;c.up=true;s.event='Carte révélée';endTurn(s,p)}else return false}
 s.rev++;return true}
function view(s,p){const grid=g=>g.map(c=>c===null?null:c.up?{value:c.value}:{hidden:true});const you=s.grids[p],n=you.filter(c=>c&&c.up).length;return {you:grid(you),other:grid(s.grids[1-p]),totals:[s.totals[p],s.totals[1-p]],visible:[sum(you.filter(c=>c&&c.up)),sum(s.grids[1-p].filter(c=>c&&c.up))],number:s.number,phase:s.phase,turn:s.turn===p,ender:s.ender===null?null:s.ender===p?'me':'other',held:s.turn===p&&s.held?{value:s.held.value}:null,source:s.turn===p?s.source:null,top:s.pile.length?{value:s.pile.at(-1).value}:null,stock:s.stock.length,canDraw:s.stock.length>0||s.pile.length>1,setupLeft:2-n,event:s.event,rev:s.rev,last:s.last?{raw:[s.last.raw[p],s.last.raw[1-p]],points:[s.last.points[p],s.last.points[1-p]],doubled:s.last.doubled}:null,ready:s.ready[p],opponentReady:s.ready[1-p],history:s.history.map(r=>({round:r.round,points:[r.points[p],r.points[1-p]]}))}}

// Only values visible in view() are used; hidden positions are treated statistically.
function skyjoBot(v){
 const hidden=v.you.map((c,i)=>c&&c.hidden?i:-1).filter(i=>i>=0);
 if(v.phase==='setup')return v.setupLeft>0&&hidden.length?{type:'reveal',i:hidden[Math.floor(Math.random()*hidden.length)]}:null;
 if(v.phase==='result'||v.phase==='gameover')return v.ready?null:{type:'next'};
 if(!v.turn)return null;
 if(v.phase==='reveal')return hidden.length?{type:'reveal',i:hidden[Math.floor(Math.random()*hidden.length)]}:null;
 const evaluate=n=>v.you.map((c,i)=>{
   if(!c)return {i,score:-Infinity};
   const col=i%4,others=[col,col+4,col+8].filter(j=>j!==i).map(j=>v.you[j]);
   const match=others.filter(x=>x&&!x.hidden&&x.value===n).length;
   const complete=others.every(x=>x&&!x.hidden&&x.value===n);
   const score=(c.hidden?5.2:c.value)-n+(c.hidden?.9:0)+(complete?Math.max(0,3*n)+5:match===1?2.2:0);
   return {i,score};
 }).sort((a,b)=>b.score-a.score);
 if(v.phase==='choose'){
  const best=v.top?evaluate(v.top.value)[0]:null;
  if(best&&Number.isFinite(best.score)&&(best.score>=2.5||!v.canDraw))return {type:'take_swap',i:best.i};
  return v.canDraw?{type:'draw'}:best&&Number.isFinite(best.score)?{type:'take_swap',i:best.i}:null;
 }
 if(v.phase==='swap'&&v.held){
  const best=evaluate(v.held.value)[0];
  if(v.source==='stock'&&hidden.length&&best.score<1.5)return {type:'reject'};
  if(Number.isFinite(best.score))return {type:'swap',i:best.i};
 }
 return null;
}

if(typeof module!=='undefined')module.exports={round,act,view,deck,clearColumns,score,draw,endTurn,skyjoBot};
