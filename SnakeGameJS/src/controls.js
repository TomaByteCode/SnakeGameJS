const KEYMAP={ArrowUp:"up",KeyW:"up",ArrowDown:"down",KeyS:"down",ArrowLeft:"left",KeyA:"left",ArrowRight:"right",KeyD:"right"};
addEventListener("keydown",e=>{
  if($("#shop").open) return;
  const playing = !$("#menu").hidden ? false : true;
  if(!playing){ if(e.code==="Enter" && document.activeElement.tagName!=="BUTTON"){ e.preventDefault(); startGame(); } return; }
  if(KEYMAP[e.code]){ e.preventDefault(); turn(KEYMAP[e.code]); }
  else if(e.code==="Space"||e.code==="KeyP"){ e.preventDefault(); togglePause(); }
  else if(e.code==="KeyR"){ newGame(); }
  else if(e.code==="Escape"){ toMenu(); }
});
let touch=null; const frame=$("#frame");
frame.addEventListener("touchstart",e=>{ const t=e.touches[0]; touch={x:t.clientX,y:t.clientY}; },{passive:true});
frame.addEventListener("touchmove",e=>{ if(!touch) return; e.preventDefault(); const t=e.touches[0], dx=t.clientX-touch.x, dy=t.clientY-touch.y;
  if(Math.max(Math.abs(dx),Math.abs(dy))>24){ turn(Math.abs(dx)>Math.abs(dy)?(dx>0?"right":"left"):(dy>0?"down":"up")); touch={x:t.clientX,y:t.clientY}; } },{passive:false});
frame.addEventListener("touchend",()=>touch=null);
document.querySelectorAll("[data-dir]").forEach(b=>b.addEventListener("pointerdown",e=>{ e.preventDefault(); turn(b.dataset.dir); }));

function setPauseLabel(){ $("#pauseBtn").textContent = S&&S.paused ? "▶ Resume" : "⏸ Pause"; }
function togglePause(){ if(!S||!S.running) return; S.paused=!S.paused; if(!S.paused) loop(); else clearTimeout(timer); setPauseLabel(); draw(); }
function startGame(){ $("#menu").hidden=true; $("#menuBtn").hidden=false; $("#playBtns").hidden=false; $("#pad").hidden=false; document.body.classList.remove("menu"); newGame(); $("#startBtn").blur(); }
function toMenu(){ clearTimeout(timer); if(S){S.running=false;} S=null; $("#menu").hidden=false; $("#menuBtn").hidden=true; $("#playBtns").hidden=true; $("#pad").hidden=true; document.body.classList.add("menu");
  ui.ov.hidden=false; ui.ovT.textContent="Ready?"; ui.ovP.textContent="Pick settings and hit Play."; updateUI(); drawPreview(); }
$("#startBtn").onclick=startGame; $("#menuBtn").onclick=toMenu; $("#resetBtn").onclick=()=>{ newGame(); $("#resetBtn").blur(); }; $("#pauseBtn").onclick=()=>{ togglePause(); $("#pauseBtn").blur(); };
$("#map").onchange=drawPreview;
$("#shopBtn").onclick=()=>{ renderShop(); $("#shop").showModal(); }; $("#closeShop").onclick=()=>$("#shop").close();
const muteBtn=$("#muteBtn"); function muteLabel(){ muteBtn.textContent=data.muted?"🔇 Muted":"🔊 Sound"; muteBtn.setAttribute("aria-pressed",String(data.muted)); }
muteBtn.onclick=()=>{ data.muted=!data.muted; persist(); muteLabel(); };
document.addEventListener("visibilitychange",()=>{ if(document.hidden && S && S.running && !S.paused) togglePause(); });

muteLabel(); updateUI(); checkAch(); drawPreview();
