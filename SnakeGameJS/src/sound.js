let ac;
function beep(freq=660, dur=.12, type="sine", vol=.06){
  if (data.muted) return;
  try { ac ||= new (window.AudioContext||window.webkitAudioContext)();
    const o=ac.createOscillator(), g=ac.createGain(); o.type=type; o.frequency.value=freq;
    g.gain.setValueAtTime(vol,ac.currentTime); g.gain.exponentialRampToValueAtTime(.001,ac.currentTime+dur);
    o.connect(g).connect(ac.destination); o.start(); o.stop(ac.currentTime+dur);
  } catch {}
}
const sfx = { apple:()=>beep(660), gold:()=>{beep(880);setTimeout(()=>beep(1320),80)}, power:()=>beep(520,.25,"triangle"),
  die:()=>{beep(200,.3,"sawtooth",.08);setTimeout(()=>beep(120,.4,"sawtooth",.08),150)}, level:()=>[523,659,784].forEach((f,i)=>setTimeout(()=>beep(f,.1,"square",.04),i*90)),
  boom:()=>beep(60,.5,"sawtooth",.12) };
