const $ = s => document.querySelector(s);
const cv = $("#board"), ctx = cv.getContext("2d");
const ui = { score:$("#scoreText"), high:$("#highText"), level:$("#levelText"), combo:$("#comboText"), len:$("#lenText"),
  prog:$("#progress"), progText:$("#progText"), power:$("#powerText"), coins:$("#coinText"), ov:$("#overlay"), ovT:$("#ovTitle"), ovP:$("#ovText") };
function toast(msg){ const t=$("#toast"); t.textContent=msg; t.classList.add("show"); clearTimeout(toast.t); toast.t=setTimeout(()=>t.classList.remove("show"),1800); }
