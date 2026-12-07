function updateUI(){
  ui.coins.textContent = data.coins;
  if(!S){ ui.high.textContent = Math.max(0,...Object.values(data.high)); return; }
  ui.score.textContent=S.score; ui.level.textContent=S.level; ui.combo.textContent="x"+S.combo; ui.len.textContent=S.snake.length;
  ui.high.textContent=data.high[hiKey()]||0;
  const a=S.apples%APPLES_PER_LEVEL; ui.prog.value=a; ui.progText.textContent=a+" / "+APPLES_PER_LEVEL;
  checkAch();
}
function checkAch(){
  if(S) for(const [id,name,test] of ACHIEVEMENTS) if(!data.ach.includes(id) && test(S)){ data.ach.push(id); persist(); toast("🏆 "+name); beep(990,.2,"triangle"); }
  const list=$("#achList"); list.replaceChildren();
  for(const [id,name] of ACHIEVEMENTS){ const li=document.createElement("li"); const got=data.ach.includes(id); li.textContent=(got?"✅ ":"🔒 ")+name; if(got) li.style.color="var(--text)"; list.append(li); }
  $("#achCount").textContent=`(${data.ach.length}/${ACHIEVEMENTS.length})`;
}
