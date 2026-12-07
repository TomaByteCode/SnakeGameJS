const APPLE=[".....gg.","....gg..","...g....",".rr.rr..","rhrrrrd.","rrrrrrd.",".rrrrd..","..dd.d.."];
const APPLE_C={g:"#91df93",r:"#ff437c",h:"#ffd5e5",d:"#bb2657"};
function theme(){ return THEMES.find(t=>t.id===data.theme)||THEMES[0]; }
function skin(){ return SKINS.find(t=>t.id===data.skin)||SKINS[0]; }
function drawBoard(c,size){
  const t=theme();
  for(let y=0;y<size;y++) for(let x=0;x<size;x++){ c.fillStyle=(x+y)%2?t.a:t.b; c.fillRect(x*U,y*U,U,U); }
}
function seg(c,p,fill,edge,r=4){ c.beginPath(); c.roundRect(p.x*U+2,p.y*U+2,U-4,U-4,r); c.fillStyle=fill; c.strokeStyle=edge; c.fill(); c.stroke(); }
function drawApple(c,f){ const px=3,o=Math.floor((U-24)/2); APPLE.forEach((row,y)=>[...row].forEach((p,x)=>{ if(p==="."){return} c.fillStyle=APPLE_C[p]; c.fillRect(f.x*U+o+x*px,f.y*U+o+y*px,px,px); })); }
function drawSnake(c,snake,t=0){
  const sk=skin(), ghost=S&&S.power==="ghost";
  c.save(); if(ghost) c.globalAlpha=.5+.2*Math.sin(t/3);
  snake.forEach((p,i)=>{
    if(i===0) return;
    const col = sk.rainbow ? `hsl(${(i*18+t*8)%360} 80% 65%)` : sk.body;
    seg(c,p,col,sk.edge, sk.noodle?10:4);
  });
  const [h,n]=snake; seg(c,h,sk.rainbow?`hsl(${(t*8)%360} 90% 75%)`:sk.head,sk.edge,sk.noodle?10:4);
  const ang=Math.atan2(h.y-(n?n.y:h.y), h.x-(n?n.x:h.x-1));
  c.translate(h.x*U+U/2,h.y*U+U/2); c.rotate(ang); c.fillStyle="#21182b";
  c.fillRect(3,-6,4,4); c.fillRect(3,2,4,4);
  if (S && S.over) { c.fillStyle="#fff"; c.font="bold 9px monospace"; c.fillText("x",3,-2); c.fillText("x",3,6); }
  else if (t%40<3) { c.fillStyle="#ff6fa8"; c.fillRect(10,-1,6,2); } // tongue blep
  c.restore();
}
const ICONS={gold:"⭐",slow:"🐢",ghost:"👻",scissors:"✂️",bomb:"💣"};
function draw(){
  if(!S) return;
  const t=S.tick, W=S.size*U;
  ctx.save(); ctx.clearRect(0,0,W,W);
  if(shake>0){ ctx.translate((Math.random()-.5)*shake,(Math.random()-.5)*shake); shake*=.85; if(shake<.5) shake=0; }
  drawBoard(ctx,S.size);
  if(S.wrap){ ctx.strokeStyle="#7fd4ff88"; ctx.setLineDash([6,6]); ctx.lineWidth=3; ctx.strokeRect(1.5,1.5,W-3,W-3); ctx.setLineDash([]); ctx.lineWidth=1; }
  S.rocks.forEach(r=>seg(ctx,r,theme().rock,"#00000055"));
  if(S.food) drawApple(ctx,S.food);
  ctx.font=`${U-6}px serif`; ctx.textAlign="center"; ctx.textBaseline="middle";
  S.items.forEach(i=>{ const blink=i.expires-S.tick<20 && t%4<2; if(!blink) ctx.fillText(ICONS[i.type],i.x*U+U/2,i.y*U+U/2+1+Math.sin(t/3)*1.5); });
  drawSnake(ctx,S.snake,t);
  particles = particles.filter(p=>(p.life-=1)>0);
  particles.forEach(p=>{ p.x+=p.vx; p.y+=p.vy; ctx.globalAlpha=p.life/20; ctx.fillStyle=p.c; ctx.fillRect(p.x,p.y,4,4); });
  ctx.globalAlpha=1;
  if(S.paused){ ctx.fillStyle="#171322b0"; ctx.fillRect(0,0,W,W); ctx.fillStyle="#fff0fc"; ctx.font='bold 32px "Courier New",monospace'; ctx.fillText("Paused",W/2,W/2); }
  ctx.restore();
}
function burst(cell,c){ for(let i=0;i<14;i++) particles.push({x:cell.x*U+U/2,y:cell.y*U+U/2,vx:(Math.random()-.5)*6,vy:(Math.random()-.5)*6,life:20,c}); }
function drawPreview(){
  if(S && !S.over && $("#menu").hidden) return;
  const m=MAPS[$("#map").value], size=m.size; cv.width=cv.height=size*U;
  const fake={tick:0,power:null,over:false}; const old=S; S=null;
  drawBoard(ctx,size);
  (Array.isArray(m.rocks)?m.rocks:[[5,9],[12,4],[15,14],[8,16]]).forEach(([x,y])=>seg(ctx,{x,y},theme().rock,"#00000055"));
  drawSnake(ctx,[{x:5,y:4},{x:4,y:4},{x:3,y:4},{x:2,y:4},{x:2,y:5},{x:2,y:6}],0);
  drawApple(ctx,{x:8,y:6}); S=old; void fake;
}
