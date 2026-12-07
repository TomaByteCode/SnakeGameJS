const U = 25, APPLES_PER_LEVEL = 5;
const SPEEDS = { veryEasy:150, easy:105, normal:75, hard:55, veryHard:40, insane:28 };
const MAPS = {
  classic:{size:20,rocks:[]}, compact:{size:16,rocks:[]},
  pillars:{size:24,rocks:[[7,7],[7,8],[7,9],[7,10],[16,13],[16,14],[16,15],[16,16]]},
  portal:{size:20,rocks:[],wrap:true},
  maze:{size:24,rocks:(()=>{const r=[];for(let i=4;i<20;i++){if(i<10||i>13){r.push([i,7],[i,16]);}}for(let i=10;i<14;i++)r.push([6,i],[17,i]);return r})()},
  chaos:{size:22,rocks:"random"},
};
const SKINS = [
  {id:"lilac",name:"Lilac",price:0,body:"#be91dd",head:"#e4b9f5",edge:"#8f6aab"},
  {id:"mint",name:"Mint",price:10,body:"#7fe0b0",head:"#b8f5d6",edge:"#3f9c72"},
  {id:"lava",name:"Lava",price:20,body:"#ff7043",head:"#ffb74d",edge:"#b23c17"},
  {id:"gold",name:"Gold drip",price:40,body:"#f6c945",head:"#fff09a",edge:"#a77f12"},
  {id:"rainbow",name:"Rainbow 🌈",price:60,rainbow:true,edge:"#ffffff88"},
  {id:"noodle",name:"Noodle lol",price:30,body:"#f3e3a0",head:"#fff5cc",edge:"#c2a85a",noodle:true},
];
const THEMES = [
  {id:"classic",name:"Classic",price:0,a:"#2a2338",b:"#2f2740",rock:"#665773"},
  {id:"ocean",name:"Ocean",price:15,a:"#123049",b:"#163857",rock:"#3e6b8a"},
  {id:"sunset",name:"Sunset",price:25,a:"#3d1e33",b:"#45223a",rock:"#a05a5a"},
  {id:"grass",name:"Grass",price:20,a:"#2c5e2e",b:"#326b34",rock:"#6b5a3c"},
  {id:"void",name:"The Void",price:35,a:"#050507",b:"#0a0a0f",rock:"#333"},
];
const ACHIEVEMENTS = [
  ["first","First bite",s=>s.score>=1],["ten","Double digits",s=>s.score>=10],
  ["fifty","Absolute unit (50)",s=>s.score>=50],["lvl5","Level 5",s=>s.level>=5],
  ["combo5","Combo x5",s=>s.combo>=5],["gold","Golden boy",s=>s.goldEaten>=1],
  ["bomb","Ate a bomb lol",s=>s.bombEaten],["long","Long boi (30)",s=>s.snake.length>=30],
  ["insane","Survived INSANE to 10",s=>s.diff==="insane"&&s.score>=10],["banana","Banana master (10)",s=>s.mode==="banana"&&s.score>=10],
];
