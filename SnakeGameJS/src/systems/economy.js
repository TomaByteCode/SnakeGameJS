export const boardThemes = [
  { id: "classic", name: "Classic", price: 0 },
  { id: "ocean", name: "Ocean", price: 15 },
  { id: "sunset", name: "Sunset", price: 25 },
];

const storageKey = "snakeGameWallet";

export function createEconomy() {
  let wallet = { coins: 0, owned: ["classic"], selected: "classic" };
  let storageAvailable = true;

  try {
    const saved = JSON.parse(localStorage.getItem(storageKey));
    if (saved && Number.isSafeInteger(saved.coins) && saved.coins >= 0 && Array.isArray(saved.owned)) {
      wallet.coins = saved.coins;
      wallet.owned = boardThemes
        .filter((theme) => theme.price === 0 || saved.owned.includes(theme.id))
        .map((theme) => theme.id);
      if (wallet.owned.includes(saved.selected)) wallet.selected = saved.selected;
    }
  } catch {
    storageAvailable = false;
  }

  function save() {
    try {
      localStorage.setItem(storageKey, JSON.stringify(wallet));
    } catch {
      storageAvailable = false;
    }
  }

  function earnCoin() {
    if (wallet.coins < Number.MAX_SAFE_INTEGER) wallet.coins += 1;
    save();
  }

  function selectTheme(id) {
    const theme = boardThemes.find((item) => item.id === id);
    if (!theme) return false;
    if (!wallet.owned.includes(id)) {
      if (wallet.coins < theme.price) return false;
      wallet.coins -= theme.price;
      wallet.owned.push(id);
    }
    wallet.selected = id;
    save();
    return true;
  }

  function getWallet() {
    return { ...wallet, owned: [...wallet.owned], storageAvailable };
  }

  return { earnCoin, selectTheme, getWallet };
}
