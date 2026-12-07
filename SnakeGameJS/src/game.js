const DIRS = { up:{x:0,y:-1}, down:{x:0,y:1}, left:{x:-1,y:0}, right:{x:1,y:0} };
const FLIP = { up:"down", down:"up", left:"right", right:"left" };
let S = null, timer = null, particles = [], shake = 0;

function newGame(){
  const diff=$("#difficulty").value, mapName=$("#map").value, mode=$("#mode").value, map=MAPS[mapName];
  let rocks = map.rocks;
  if (rocks === "random") { rocks=[]; for(let i=0;i<22;i++){ const x=2+Math.floor(Math.random()*(map.size-4)), y=3+Math.floor(Math.random()*(map.size-5)); rocks.push([x,y]); } }
  S = { diff, mapName, mode, size:map.size, wrap:!!map.wrap, rocks:rocks.map(([x,y])=>({x,y})),
    snake:[4,3,2,1,0].map(x=>({x,y:1})), dir:DIRS.right, queue:[], items:[], score:0, apples:0, level:1,
    combo:1, lastEat:0, goldEaten:0, bombEaten:false, running:true, paused:false, over:false, power:null, powerUntil:0, tick:0 };
  S.food = freeCell();
  cv.width = cv.height = S.size*U;
  ui.ov.hidden = true; setPauseLabel();
  updateUI(); clearTimeout(timer); loop();
}
function cellKey(c){ return c.x+","+c.y; }
function freeCell(){
  const used = new Set([...S.snake, ...S.rocks, ...S.items, ...(S.food?[S.food]:[])].map(cellKey)), free=[];
  for(let y=0;y<S.size;y++) for(let x=0;x<S.size;x++) if(!used.has(x+","+y)) free.push({x,y});
  return free.length ? free[Math.floor(Math.random()*free.length)] : null;
}
function delay(){
  let d = SPEEDS[S.diff]; if (S.mode!=="chill") d -= (S.level-1)*5;
  d = Math.max(22, d); if (S.power==="slow") d *= 1.8; return d;
}
function loop(){ if(!S.running||S.paused) return; timer=setTimeout(()=>{ step(); draw(); loop(); }, delay()); }

function turn(name){
  if (!S || !S.running || S.paused) return;
  if (S.mode==="banana") name = FLIP[name];
  const last = S.queue.length ? S.queue[S.queue.length-1] : S.dir, d = DIRS[name];
  if (d.x === -last.x && d.y === -last.y) return;
  if (d === last || S.queue.length >= 2) return;
  S.queue.push(d);
}

function step(){
  S.tick++;
  if (S.queue.length) S.dir = S.queue.shift();
  if (S.power && performance.now() > S.powerUntil) { S.power = null; ui.power.textContent=""; }
  let head = { x:S.snake[0].x+S.dir.x, y:S.snake[0].y+S.dir.y };
  const out = head.x<0||head.y<0||head.x>=S.size||head.y>=S.size;
  if (out && (S.wrap || S.mode==="zen")) { head.x=(head.x+S.size)%S.size; head.y=(head.y+S.size)%S.size; }
  else if (out) return die("Hit the wall");
  const ghost = S.power==="ghost";
  const willEat = S.food && head.x===S.food.x && head.y===S.food.y;
  const body = willEat ? S.snake : S.snake.slice(0,-1);
  if (!ghost && S.mode!=="zen") {
    if (body.some(p=>p.x===head.x&&p.y===head.y)) return die("Ate yourself lol");
    if (S.rocks.some(p=>p.x===head.x&&p.y===head.y)) return die("Bonk. Rock.");
  }
  S.snake.unshift(head);

  if (willEat) eatApple(head); else S.snake.pop();

  const idx = S.items.findIndex(i=>i.x===head.x&&i.y===head.y);
  if (idx>=0) { const it=S.items.splice(idx,1)[0]; useItem(it); if(!S.running) return; }
  S.items = S.items.filter(i=>S.tick<i.expires);
  if (S.items.length<2 && Math.random()<0.03) spawnItem();
  if (S.combo>1 && performance.now()-S.lastEat>3500) S.combo=1;
  updateUI();
}
function eatApple(head){
  const now=performance.now();
  S.combo = now-S.lastEat<3500 ? Math.min(S.combo+1,10) : 1; S.lastEat=now;
  addScore(S.combo); S.apples++; earn(1);
  sfx.apple(); burst(head,"#ff437c");
  const lvl = Math.floor(S.apples/APPLES_PER_LEVEL)+1;
  if (lvl>S.level){ S.level=lvl; sfx.level(); toast("Level "+lvl+"! Faster now 😈"); }
  S.food = freeCell();
  if (!S.food) die("You literally filled the board. GG.", true);
}
function spawnItem(){
  const c=freeCell(); if(!c) return;
  const r=Math.random(), type = r<.28?"gold":r<.48?"slow":r<.66?"ghost":r<.8?"scissors":"bomb";
  S.items.push({...c, type, expires:S.tick+90});
}
function useItem(it){
  burst(it, it.type==="bomb"?"#ff8800":"#ffe27a");
  switch(it.type){
    case "gold": S.goldEaten++; addScore(5); earn(5); sfx.gold(); toast("⭐ Golden apple! +5"); break;
    case "slow": setPower("slow","🐢 Slow-mo"); break;
    case "ghost": setPower("ghost","👻 Ghost mode"); break;
    case "scissors": if(S.snake.length>6){ S.snake.length=Math.max(3,Math.ceil(S.snake.length/2)); } sfx.power(); toast("✂️ Snip snip"); break;
    case "bomb": S.bombEaten=true; sfx.boom(); shake=15;
      if (S.mode==="zen" || S.power==="ghost") { S.snake.length=Math.max(3,S.snake.length-5); toast("💣 Ouch, lost 5"); }
      else die("You ate a bomb. Why? lol"); break;
  }
}
function setPower(p,label){ S.power=p; S.powerUntil=performance.now()+6000; ui.power.textContent=label+" active!"; sfx.power(); toast(label); }
function addScore(n){ S.score+=n; const k=hiKey(); if(S.score>(data.high[k]||0)){ data.high[k]=S.score; persist(); } }
function earn(n){ data.coins+=n; persist(); }
function hiKey(){ return S.diff+"/"+S.mapName+"/"+S.mode; }

function die(reason, win=false){
  S.running=false; S.over=true; clearTimeout(timer);
  if(!win){ sfx.die(); shake=12; }
  checkAch(); updateUI(); draw();
  const hi = data.high[hiKey()]||0;
  ui.ovT.textContent = win?"YOU WIN 🎉":"Game Over!";
  ui.ovP.innerHTML = `${reason}<br>Score <b>${S.score}</b> · Best <b>${hi}</b>${S.score>=hi&&S.score>0?" 🎉 NEW BEST":""}<br><span class="muted">Press R or Restart</span>`;
  ui.ov.hidden=false;
  // shake animation for a bit after death
  let n=0; const a=()=>{ draw(); if(++n<20) requestAnimationFrame(a); }; a();
}
