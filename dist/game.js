(() => {
  'use strict';
  const G = window.Putt, holes = G.holes;
  const $ = id => document.getElementById(id);
  const svg = $('course'), modal = $('modal'), key = 'puffin-putt.v1';
  const fmt = n => String(n).padStart(2,'0');
  let stored;
  try { stored = JSON.parse(localStorage.getItem(key)); } catch {}
  const best = holes.map((_,i) => {
    const n = stored?.best?.[i];
    return Number.isInteger(n) && n>0 && n<=300 ? n : 0;
  });
  const awards = holes.map((_,i) => stored?.awards?.[i] === true);
  let sound = stored?.sound !== false, audio;
  let state, moves, angle, power, preview, rolling=false, pointer;
  function save() {
    try {
      localStorage.setItem(key, JSON.stringify({index:state.index,moves,best,awards,sound}));
    } catch {}
  }
  function note(hz, delay=0) {
    if (!sound || !window.AudioContext) return;
    try {
      audio ||= new AudioContext();
      if (audio.state === 'suspended') audio.resume();
      const osc=audio.createOscillator(), gain=audio.createGain(), t=audio.currentTime+delay;
      osc.type='sine';
      osc.frequency.setValueAtTime(hz,t);
      gain.gain.setValueAtTime(.1,t);
      gain.gain.exponentialRampToValueAtTime(.0001,t+.24);
      osc.connect(gain).connect(audio.destination);
      osc.start(t);
      osc.stop(t+.26);
    } catch {}
  }
  function lock(value) {
    rolling=value;
    for (const el of document.querySelectorAll('section button,section input,#score,#help')) el.disabled=value;
  }
  function ball(x,y,feather) {
    $('ball').setAttribute('transform','translate('+x+' '+y+')');
    $('feather').style.display=feather?'none':'';
    $('bonus').textContent=awards[state.index]?'Earned':feather?'In play':'0 / 1';
  }
  function aim() {
    angle=G.normalize(angle);
    power=Math.min(100,Math.max(1,power));
    $('angle').textContent=Math.round(angle)%360+'°';
    $('force').value=power;
    $('force').style.setProperty('--fill',power+'%');
    $('percent').textContent=Math.round(power)+'%';
    preview=G.shot(state,angle,power);
    $('guide').innerHTML='';
    if (!preview) return;
    let d=0, next=26, dots='';
    const frames=preview.frames;
    for (let i=1;i<frames.length;i++) {
      const {x,y}=frames[i], prev=frames[i-1];
      d+=Math.hypot(x-prev.x,y-prev.y);
      if (d>260) break;
      if (d>=next) {
        dots+='<circle cx="'+x+'" cy="'+y+'" r="4.1"/>';
        next+=18;
      }
    }
    const [x,y]=preview.result.ball;
    $('guide').innerHTML=dots+(d<=260&&!preview.result.sunk?'<circle cx="'+x+'" cy="'+y+'" r="10" fill="none" stroke="#134958" stroke-width="3"/>':'');
  }
  function prepare() {
    const i=state.index, h=holes[i];
    $('strokes').textContent=state.strokes;
    $('best').textContent=best[i]||'–';
    $('putt').textContent=state.sunk?'Results':'Putt';
    $('ball').style.display=state.sunk?'none':'';
    ball(...state.ball,state.feather);
    angle=G.aim(state.ball,h.cup).angle+(state.strokes?0:i===0?12:-10);
    power=state.strokes?32:29;
    aim();
    for (const id of ['force','left','right']) $(id).disabled=state.sunk;
  }
  function start(i,list=[]) {
    if (modal.open) modal.close();
    const h=holes[i];
    state=G.restore(i,list)||G.begin(i);
    moves=state.strokes ? list : [];
    $('hole').textContent='Hole '+fmt(i+1)+' / 09';
    $('name').textContent=h.name;
    $('par').textContent=h.par;
    $('tip').textContent=h.tip;
    svg.setAttribute('aria-label',h.name+'. '+h.tip);
    svg.innerHTML=drawIsland(h,i)+`
      <g pointer-events="none">
      <radialGradient id="golfBall" cx=".32" cy=".25" r=".8"><stop offset=".4" stop-color="#fff"/><stop offset="1" stop-color="#bfd9e7"/></radialGradient>
      <g id="guide" fill="#174958" stroke="#fffbe1" stroke-width="1.6"></g>
      <g id="feather" transform="translate(${h.feather.join(' ')})">
        <circle r="26" fill="#fff9b5" fill-opacity=".57" stroke="#fff8aa" stroke-width="2" stroke-dasharray="3 5"/>
        <image href="feather.svg" x="-24" y="-24" width="48" height="48"/>
      </g>
      <g id="ball"><ellipse cy="6" cx="2" rx="13" ry="10" fill="#103728" opacity=".36"/>
        <circle r="12" fill="url(#golfBall)" stroke="#143949" stroke-width="2.4"/>
      </g></g>`;
    prepare();
    save();
    if(state.sunk) results();
  }
  function putt() {
    if (rolling||modal.open) return;
    if(state.sunk) return results();
    const roll=preview;
    lock(true);
    $('guide').innerHTML='';
    $('putt').textContent='Rolling…';
    note(205);
    moves.push([angle,power]);
    const startTime=performance.now(), skip=matchMedia('(prefers-reduced-motion: reduce)').matches;
    let event=0;
    function tick(time) {
      const last=roll.frames.length-1;
      const i=skip?last:Math.min(last,Math.max(0,Math.floor((time-startTime)*G.fps/1000)));
      const {x,y,feather}=roll.frames[i];
      ball(x,y,feather);
      while (roll.events[event]?.frame<=i) {
        const e=roll.events[event++].kind;
        if(e==='bounce') note(310);
        if(e==='feather') note(890);
        if(e==='cup') [523,659,784,1047].forEach((v,k)=>note(v,.1*k));
      }
      if(i<last) return requestAnimationFrame(tick);
      state=roll.result;
      if(state.sunk) {
        const k=state.index;
        best[k]=Math.min(best[k]||Infinity,state.strokes);
        awards[k] ||= state.feather;
      }
      save();
      lock(false);
      prepare();
      if(state.sunk) results();
    }
    requestAnimationFrame(tick);
  }
  function show(title,html) {
    $('headline').textContent=title;
    $('content').innerHTML=html;
    if(!modal.open) modal.showModal();
  }
  function results() {
    const n=state.strokes, i=state.index, diff=n-holes[i].par;
    const title=n===1?'Hole in one!':diff<0?'Under par!':diff===0?'Right on par!':'In the cup!';
    const end=i===holes.length-1;
    show(title,`<p>${holes[i].name} · ${n} ${n===1?'stroke':'strokes'} · Par ${holes[i].par}</p>
      <p><img src="feather.svg" alt=""> ${state.feather?'Golden feather collected!':'Try again for the golden feather.'}</p>
      <div class="actions"><button class="again" id="again">Retry</button><button id="next" class="go">${end?'Scorecard':'Next hole →'}</button></div>`);
    $('again').onclick=()=>start(i);
    $('next').onclick=()=>end?score():start(i+1);
    $('next').focus();
  }
  function score() {
    const total=best.reduce((a,b)=>a+b,0), done=best.filter(Boolean).length;
    show(done===9?'Course complete!':'Scorecard',
      `<p>${done}/9 holes · ${awards.filter(Boolean).length}/9 feathers${done===9?'<br>Best total '+total+' · Par 27':''}</p>`+
      holes.map((h,i)=>`<button class="row" aria-current="${state.index===i}">${fmt(i+1)} &nbsp; ${h.name}
        ${awards[i]?'<img src="feather.svg" alt="Feather earned">':''}<span>${best[i]||'–'} / ${h.par}</span></button>`).join('')+
      '<p>Best / par · Choose a hole to start it from the tee.</p>');
    document.querySelectorAll('.row').forEach((el,i)=>el.onclick=()=>start(i));
  }
  function point(e) {
    const p=svg.createSVGPoint();
    p.x=e.clientX; p.y=e.clientY;
    const {x,y}=p.matrixTransform(svg.getScreenCTM().inverse());
    const cup=holes[state.index].cup;
    const flag=document.elementFromPoint(e.clientX,e.clientY)?.closest('#pin');
    const target=flag||Math.hypot(x-cup[0],y-cup[1])<20 ? cup : [x,y];
    ({angle,power}=G.aim(state.ball,target));
    aim();
  }
  svg.onpointerdown=e=>{
    if(rolling||state.sunk||!e.isPrimary||e.button!==0) return;
    document.activeElement?.blur();
    svg.setPointerCapture(pointer=e.pointerId);
    point(e);
  };
  svg.onpointermove=e=>{ if(pointer===e.pointerId&&!rolling&&!state.sunk) point(e); };
  svg.onlostpointercapture=()=>{pointer=null;};
  $('putt').onclick=putt;
  $('retry').onclick=()=>start(state.index);
  $('left').onclick=()=>{angle--;aim();};
  $('right').onclick=()=>{angle++;aim();};
  $('force').oninput=e=>{power=+e.target.value;aim();};
  $('score').onclick=score;
  $('help').onclick=()=>show('How to play',`
    <p>Tap a spot on the green to aim for it. Drag to adjust, then press <b>Putt</b>. Dots show the start of the path. A fast ball can skip over the cup.</p>
    <p><img src="feather.svg" alt=""> Roll over a feather and finish the hole to keep it. Beat par by using fewer strokes than the target.</p>
    <p><b>← →</b> Turn clockwise or anticlockwise from north. Hold Shift for bigger steps. <b>↑ ↓</b> Set power. <b>Space</b> Putt. <b>R</b> Retry.</p>
    <button class="go" onclick="this.closest('dialog').close()">Play</button>`);
  document.querySelector('.close').onclick=()=>modal.close();
  function volume() {
    $('sound').setAttribute('aria-pressed',sound);
    $('waves').setAttribute('d',sound?'M17 8q3 4 0 8m3-11q5 7 0 14':'M17 9l5 6m0-6-5 6');
  }
  $('sound').onclick=()=>{sound=!sound;volume();save();note(660);};
  document.addEventListener('keydown',e=>{
    if(rolling||modal.open||e.metaKey||e.ctrlKey||e.altKey) return;
    if(e.key.toLowerCase()==='r') return start(state.index);
    if(e.code==='Space') {
      if(e.target.closest('button,a')&&e.target.matches(':focus-visible')) return;
      e.preventDefault();
      if(!e.repeat) putt();
    } else if(!state.sunk&&['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.key)) {
      e.preventDefault();
      const step=e.shiftKey?5:1;
      if(e.key==='ArrowUp') power+=step;
      if(e.key==='ArrowDown') power-=step;
      if(e.key==='ArrowRight') angle+=step;
      if(e.key==='ArrowLeft') angle-=step;
      aim();
    }
  });
  volume();
  start(Number.isInteger(stored?.index)&&holes[stored.index]?stored.index:0,stored?.moves);
})();
