function renderShop(){
  $("#shopCoins").textContent=data.coins;
  $("#shopStatus").textContent = storageOk ? "1 apple = 1 coin. ⭐ = 5 coins." : "Storage unavailable — progress resets when you close the page.";
  const build=(list,owned,selKey,el)=>{
    el.replaceChildren();
    for(const it of list){
      const card=document.createElement("div"); card.className="item";
      const sw=document.createElement("div"); sw.className="swatch";
      sw.style.background = it.rainbow ? "linear-gradient(90deg,red,orange,yellow,lime,cyan,violet)" : it.body ? `linear-gradient(90deg,${it.body},${it.head})` : `repeating-linear-gradient(45deg,${it.a} 0 10px,${it.b} 10px 20px)`;
      const h=document.createElement("h4"); h.textContent=it.name;
      const b=document.createElement("button"); const own=data[owned].includes(it.id), sel=data[selKey]===it.id;
      b.textContent = sel?"Selected":own?"Use":`Buy · ${it.price} 🪙`; b.disabled = sel || (!own && data.coins<it.price);
      b.onclick=()=>{ if(!own){ data.coins-=it.price; data[owned].push(it.id); sfx.gold(); toast("Bought "+it.name+"!"); } data[selKey]=it.id; persist(); renderShop(); updateUI(); S&&!S.running?draw():drawPreview(); };
      card.append(sw,h,b); el.append(card);
    }
  };
  build(SKINS,"skins","skin",$("#skinItems")); build(THEMES,"themes","theme",$("#themeItems"));
}
