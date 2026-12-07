"use strict";
// The shop: buy and pick snake skins and board themes with coins.

function renderShop() {
  $("#shopCoins").textContent = data.coins;
  $("#shopStatus").textContent = storageOk
    ? "1 food = 1 coin · ⭐ golden apple = 5 coins"
    : "Browser storage is off, so progress resets when you close the page.";
  shopGrid(SKINS, "skins", "skin", $("#skinItems"), (s) =>
    s.rainbow
      ? "linear-gradient(90deg,#f55,#fb5,#ff5,#5f5,#5ff,#a5f)"
      : `linear-gradient(90deg,${s.custom ? data.custom.body : s.body},${s.custom ? data.custom.head : s.head})`,
  );
  shopGrid(THEMES, "themes", "theme", $("#themeItems"), (t) =>
    `repeating-conic-gradient(${t.a} 0 25%, ${t.b} 0 50%) 0 0 / 16px 16px`,
  );
}

function shopGrid(list, ownedKey, selectedKey, el, background) {
  el.replaceChildren();
  for (const item of list) {
    const owned = data[ownedKey].includes(item.id);
    const selected = data[selectedKey] === item.id;
    const card = document.createElement("div");
    card.className = "item" + (selected ? " sel" : "");
    const swatch = document.createElement("div");
    swatch.className = "swatch";
    swatch.style.background = background(item);
    const title = document.createElement("h4");
    title.textContent = item.name;
    const button = document.createElement("button");
    button.textContent = selected ? "Using" : owned ? "Use" : `${item.price} 🪙`;
    button.disabled = selected || (!owned && data.coins < item.price);
    if (!owned) button.className = "primary";
    button.addEventListener("click", () => {
      if (!owned) {
        if (data.coins < item.price) return;
        data.coins -= item.price;
        data[ownedKey].push(item.id);
        sfx.gold();
        toast(`Unlocked ${item.name}!`);
      }
      data[selectedKey] = item.id;
      persist();
      refreshAll();
    });
    card.append(swatch, title, button);
    el.append(card);
  }
}
