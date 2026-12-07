const KEY = "snakeGameSave";
let storageOk = true;
const save0 = { coins:0, skins:["lilac"], themes:["classic"], skin:"lilac", theme:"classic", high:{}, ach:[], muted:false };
function load() {
  try {
    const s = JSON.parse(localStorage.getItem(KEY)) || {};
    const oldWallet = JSON.parse(localStorage.getItem("snakeGameWallet") || "null"); // migrate old version
    const oldHigh = Number(localStorage.getItem("snakeGameHighScore")) || 0;
    const d = {...save0, ...s};
    if (!s.coins && oldWallet?.coins) { d.coins = oldWallet.coins; d.themes = [...new Set(["classic",...(oldWallet.owned||[])])]; }
    if (oldHigh && !d.high.any) d.high.any = oldHigh;
    if (!Number.isSafeInteger(d.coins) || d.coins < 0) d.coins = 0;
    return d;
  } catch { storageOk = false; return structuredClone(save0); }
}
const data = load();
function persist(){ try{ localStorage.setItem(KEY, JSON.stringify(data)); }catch{ storageOk=false; } }
