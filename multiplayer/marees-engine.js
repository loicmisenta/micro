'use strict';
const Marees=(function makeEngine(){
 const TYPES=['coquille','recif','ecume','phare','voile'], LIMIT=10, CAP=8;
 function deck(){return Array.from({length:60},(_,id)=>({id,kind:TYPES[id%5]}))}
 function start(first=0,rng=Math.random){
  const stock=deck();for(let i=stock.length-1;i>0;i--){const j=Math.floor(rng()*(i+1));[stock[i],stock[j]]=[stock[j],stock[i]]}
  return {stock,hands:[stock.splice(-3),stock.splice(-3)],market:stock.splice(-3),lost:[],banks:[[],[]],scores:[0,0],turn:first===1?1:0,turns:[0,0],phase:'draw',first:null,event:'La marée monte.',rev:0};
 }
 function combo(cards){
  if(!Array.isArray(cards)||cards.length<2||cards.length>5)return 0;
  const n=new Set(cards.map(c=>c.kind)).size,l=cards.length;
  if(n===1)return l===2?2:l===3?6:0;
  if(n===l)return [0,0,0,4,7,10][l];
  return 0;
 }
 function combinations(cards){
  const out=[];
  function rec(i,buf){if(buf.length>=2){const pts=combo(buf);if(pts)out.push({ids:buf.map(c=>c.id),pts})}if(buf.length===5)return;for(let j=i;j<cards.length;j++)rec(j+1,[...buf,cards[j]])}
  rec(0,[]);return out.sort((a,b)=>b.pts-a.pts||a.ids.length-b.ids.length)
 }
 function finish(s){
  s.turns[s.turn]++;
  if(s.turns.every(t=>t>=LIMIT)||(!s.stock.length&&!s.market.length)){s.phase='over';s.first=null;s.event='La marée est haute.';return}
  s.turn=1-s.turn;s.phase='draw';s.first=null;
 }
 function done(s){if(s.hands[s.turn].length>CAP)s.phase='discard';else finish(s)}
 function act(s,p,a){
  if(!a||typeof a!=='object'||p!==s.turn||s.phase==='over')return false;
  const hand=s.hands[p];
  if(s.phase==='draw'&&a.type==='draw'){
   let c;if(a.source==='stock'){if(!s.stock.length)return false;c=s.stock.pop()}
   else if(a.source==='market'&&Number.isInteger(a.i)&&a.i>=0&&a.i<s.market.length){c=s.market.splice(a.i,1)[0];if(s.stock.length)s.market.splice(a.i,0,s.stock.pop())}
   else return false;
   hand.push(c);s.first=c.id;s.phase='dive';s.event='Une carte récoltée.';
  }else if(s.phase==='dive'&&a.type==='dive'&&s.stock.length){
   const c=s.stock.pop(),i=hand.findIndex(x=>x.id===s.first);
   if(c.kind===hand[i].kind){s.lost.push(c,hand.splice(i,1)[0]);s.event='Courant contraire : les deux cartes sont perdues.'}
   else{hand.push(c);s.event='Plongée réussie : deux cartes récoltées !'}
   s.first=null;s.phase='meld';
  }else if(s.phase==='dive'&&a.type==='keep'){s.phase='meld';s.first=null;s.event='Carte conservée.'}
  else if(s.phase==='meld'&&a.type==='bank'){
   if(!Array.isArray(a.ids)||a.ids.length<2||a.ids.length>5||new Set(a.ids).size!==a.ids.length)return false;
   const cards=a.ids.map(id=>hand.find(c=>c.id===id));if(cards.some(c=>!c))return false;
   const pts=combo(cards);if(!pts)return false;
   s.hands[p]=hand.filter(c=>!a.ids.includes(c.id));s.banks[p].push({cards,pts});s.scores[p]+=pts;s.event='Collection déposée : +'+pts+' points.';done(s)
  }else if(s.phase==='meld'&&a.type==='end'){s.event='Tour terminé sans collection.';done(s)}
  else if(s.phase==='discard'&&a.type==='discard'){
   const i=hand.findIndex(c=>c.id===a.id);if(i<0)return false;s.lost.push(hand.splice(i,1)[0]);s.event='Une carte relâchée.';done(s)
  }else return false;
  s.rev++;return true;
 }
 function view(s,p){
  // Explicitly omit deck order and private cards from the other player.
  const q=1-p,turn=s.turn===p;
  return JSON.parse(JSON.stringify({rev:s.rev,turn,phase:s.phase,you:s.hands[p],otherCount:s.hands[q].length,market:s.market,stock:s.stock.length,banks:[s.banks[p],s.banks[q]],scores:[s.scores[p],s.scores[q]],turns:[s.turns[p],s.turns[q]],first:turn?s.first:null,event:s.event,limit:LIMIT,cap:CAP}));
 }
 function value(cards){
  const best=combinations(cards)[0]?.pts||0;
  const counts=TYPES.map(k=>cards.filter(c=>c.kind===k).length);
  return best+counts.filter(n=>n>0).length*.4+counts.reduce((a,n)=>a+(n===2?.7:n===3?1:0),0);
 }
 function bot(v){
  if(!v.turn||v.phase==='over')return null;
  let h=v.you;
  if(v.phase==='draw'){
   const base=value(h);let best={gain:-Infinity,action:{type:'draw',source:'stock'}};
   v.market.forEach((c,i)=>{const gain=value([...h,c])-base;if(gain>best.gain)best={gain,action:{type:'draw',source:'market',i}}});
   return best.gain>=1||!v.stock?best.action:{type:'draw',source:'stock'};
  }
  if(v.phase==='dive')return v.stock&&h.length<=6&&((combinations(h)[0]?.pts||0)<7||v.turns[0]===LIMIT-1)?{type:'dive'}:{type:'keep'};
  if(v.phase==='meld'){
   const choices=combinations(h),best=choices[0];if(!best)return {type:'end'};
   if(best.pts>=6||v.turns[0]>=LIMIT-2||h.length>=6||best.pts>=4&&h.length>=4)return {type:'bank',ids:best.ids};
   return {type:'end'};
  }
  if(v.phase==='discard'){let worst=h.slice().sort((a,b)=>value(h.filter(c=>c.id!==b.id))-value(h.filter(c=>c.id!==a.id)))[0];return {type:'discard',id:worst.id}}
  return null;
 }
 return {start,deck,act,view,combo,combinations,bot,TYPES,LIMIT,CAP}
})();
if(typeof module!=='undefined')module.exports=Marees;
