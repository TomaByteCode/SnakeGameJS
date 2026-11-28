import { boardThemes } from "./economy.js";

export function setupShop(economy) {
  const dialog = document.querySelector("#shopDialog");
  const items = document.querySelector("#shopItems");
  const status = document.querySelector("#shopStatus");
  const coinText = document.querySelector("#coinText");

  function refresh() {
    const wallet = economy.getWallet();
    coinText.textContent = wallet.coins;
    document.body.dataset.boardTheme = wallet.selected;
    status.textContent = wallet.storageAvailable
      ? "1 apple = 1 coin. Purchases use earned coins."
      : "Browser storage is unavailable. Progress lasts until you close this page.";
    items.replaceChildren();

    for (const theme of boardThemes) {
      const card = document.createElement("article");
      card.className = "shop-item";
      card.dataset.boardTheme = theme.id;
      const title = document.createElement("h3");
      title.textContent = theme.name;
      const button = document.createElement("button");
      const owned = wallet.owned.includes(theme.id);
      const selected = wallet.selected === theme.id;
      button.textContent = selected ? "Selected" : owned ? "Use theme" : `Buy · ${theme.price} coins`;
      button.disabled = !owned && wallet.coins < theme.price;
      button.setAttribute("aria-pressed", String(selected));
      button.addEventListener("click", () => {
        economy.selectTheme(theme.id);
        refresh();
        const index = boardThemes.indexOf(theme);
        items.children[index].querySelector("button").focus();
      });
      card.append(title, button);
      items.append(card);
    }
  }

  document.querySelector("#shopBtn").addEventListener("click", () => {
    refresh();
    dialog.showModal();
  });
  document.querySelector("#closeShopBtn").addEventListener("click", () => dialog.close());
  refresh();
  return refresh;
}
