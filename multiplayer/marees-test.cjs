'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const web=process.argv[2],file=n=>path.resolve(web,n);
const E=require(file('marees-engine.js'));
const html=fs.readFileSync(file('marees.html'),'utf8');
const scripts=[...html.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/g)].map(m=>m[1]).filter(s=>s.trim());
assert.equal(scripts.length,1);new vm.Script(scripts[0]);
const cards=(...kinds)=>kinds.map((kind,id)=>({kind,id}));
assert.equal(E.combo(cards('recif','recif')),2);
assert.equal(E.combo(cards('recif','recif','recif')),6);
assert.equal(E.combo(cards('recif','ecume','phare')),4);
assert.equal(E.combo(cards('recif','ecume','phare','voile')),7);
assert.equal(E.combo(cards(...E.TYPES)),10);
assert.equal(E.combo(cards('recif','ecume')),0);
assert.equal(E.combo(cards('recif','recif','ecume')),0);
const q=E.start();assert.equal(E.act(q,1,{type:'draw',source:'stock'}),false);assert.equal(E.act(q,0,{type:'draw',source:'market',i:-1}),false);
assert.ok(E.act(q,0,{type:'draw',source:'market',i:0}));const match=q.hands[0].at(-1);const matchIndex=q.stock.findIndex(c=>c.kind===match.kind);[q.stock[matchIndex],q.stock[q.stock.length-1]]=[q.stock.at(-1),q.stock[matchIndex]];assert.ok(E.act(q,0,{type:'dive'}));assert.equal(q.lost.length,2);assert.equal(q.hands[0].length,3);
assert.equal(E.act(q,0,{type:'bank',ids:[q.hands[0][0].id,q.hands[0][0].id]}),false);
assert.equal(E.view(q,1).first,null);
for(let n=0;n<300;n++){
 const s=E.start(n%2);
 for(let k=0;k<200&&s.phase!=='over';k++){
  const p=s.turn,v=E.view(s,p),a=E.bot(v);
  assert.equal('hands' in v,false);assert.equal(typeof v.stock,'number');assert.equal(v.otherCount,s.hands[1-p].length);
  assert.ok(a&&E.act(s,p,a));
  const all=[...s.stock,...s.hands.flat(),...s.market,...s.lost,...s.banks.flat().flatMap(b=>b.cards)];
  assert.equal(all.length,60);assert.equal(new Set(all.map(c=>c.id)).size,60);
  assert.deepEqual(s.scores,s.banks.map(b=>b.reduce((n,x)=>n+x.pts,0)));
 }
 assert.equal(s.phase,'over');assert.deepEqual(s.turns,[10,10]);assert.ok(s.hands.every(h=>h.length<=E.CAP));
}
// Smoke test the actual UI with network requests forbidden in local mode.
const nodes=new Map(),jobs=new Map(),storage=new Map();let serial=0;
function node(){return {hidden:false,disabled:false,textContent:'',value:'',scrollLeft:0,scrollWidth:0,dataset:{},style:{},children:[],classList:{add(){},remove(){},toggle(){}},setAttribute(){},append(...x){this.children.push(...x)},replaceChildren(...x){this.children=x},addEventListener(){},remove(){},querySelectorAll(){return this.children}}}
function get(id){if(!nodes.has(id))nodes.set(id,node());return nodes.get(id)}
const document={getElementById:get,createElement:node,body:node(),head:{append(){throw Error('Local mode made a network request')}}};
const ctx=vm.createContext({document,window:{addEventListener(){}},navigator:{},localStorage:{getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k)},location:{search:'',href:'https://example.invalid/'},URL,URLSearchParams,confirm:()=>true,setTimeout(fn){const id=++serial;jobs.set(id,fn);return id},clearTimeout(id){jobs.delete(id)},console});
vm.runInContext(fs.readFileSync(file('marees-engine.js'),'utf8'),ctx);
vm.runInContext(scripts[0],ctx);
get('bot').onclick();assert.equal(get('game').hidden,false);assert.equal(get('lobby').hidden,true);
get('market').children[0].onclick();assert.equal(get('keep').hidden,false);get('keep').onclick();get('end').onclick();
for(let i=0;i<20&&jobs.size;i++){const [id,fn]=jobs.entries().next().value;jobs.delete(id);fn()}
assert.equal(get('turn').textContent,'À toi de jouer');assert.ok(storage.size);
get('leave').onclick();assert.equal(get('game').hidden,true);assert.equal(jobs.size,0);assert.equal(get('resume').hidden,false);get('resume').onclick();assert.equal(get('game').hidden,false);get('leave').onclick();
let home=fs.readFileSync(file('index.html'),'utf8'),marker='<p class="future">';
assert.ok(home.includes(marker));assert.ok(home.includes('V7.4 Mobile'));assert.ok(home.includes('./skyjo.html'));
home=home.replace(marker,'<a href="./marees.html" class="game-choice" style="display:flex;align-items:center;gap:12px;text-decoration:none;color:inherit;margin-top:10px"><span class="mini" style="display:grid;place-items:center;min-width:65px;background:#cce2d6;border-radius:9px;color:#28666d;font-size:33px;font-family:Georgia,serif">≈</span><span><strong>Marées · Duel</strong><small>Solo / En ligne</small></span><span class="chev" aria-hidden="true">›</span></a>'+marker).replace('06 jeux disponibles','07 jeux disponibles').replace('V7.4 Mobile','V7.5 Mobile');
fs.writeFileSync(file('index.html'),home);
let sw=fs.readFileSync(file('sw.js'),'utf8');assert.ok(sw.includes('micro-v7.4-bots'));assert.ok(sw.includes("'./skyjo-engine.js',"));
sw=sw.replace('micro-v7.4-bots','micro-v7.5-marees').replace("'./skyjo-engine.js',","'./skyjo-engine.js','./marees.html','./marees-engine.js',");new vm.Script(sw);fs.writeFileSync(file('sw.js'),sw);
console.log('Marées : 300 duels, conservation, scores, vue privée, démarrage et reprise solo vérifiés.');
