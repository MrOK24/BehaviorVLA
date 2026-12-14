const study = document.querySelector('.motion-study');
const video = study.querySelector('video');
const transport = study.querySelector('.transport');
const toggle = study.querySelector('.play');
const scrubber = study.querySelector('input');
const clock = study.querySelector('output');
const caption = study.querySelector('.phase-overlay');
const phases = Array.from(study.querySelectorAll('[data-start]'));
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

let playRequested = !reducedMotion.matches;
let inView = false;
let currentPhase = null;

function syncFrame() {
  const time = video.currentTime;
  scrubber.value = time;
  clock.value = '00:' + String(Math.floor(time)).padStart(2, '0');
  const phase = phases.filter(button => Number(button.dataset.start) <= time).pop();
  if (phase === currentPhase) return;
  if (currentPhase) currentPhase.removeAttribute('aria-current');
  currentPhase = phase;
  phase.setAttribute('aria-current', 'step');
  caption.textContent = phase.textContent;
  caption.classList.remove('enter');
  requestAnimationFrame(() => caption.classList.add('enter'));
}

function syncButton() {
  toggle.textContent = video.paused ? '▶' : 'Ⅱ';
  toggle.setAttribute('aria-label', video.paused ? 'Play demonstration' : 'Pause demonstration');
}

function syncPlayback() {
  if (playRequested && inView && !study.hidden && !document.hidden) {
    video.play().catch(() => syncButton());
  } else {
    video.pause();
  }
}

function seek(time) {
  playRequested = false;
  video.pause();
  video.currentTime = time;
  syncFrame();
}

toggle.addEventListener('click', () => {
  playRequested = video.paused;
  if (video.ended && playRequested) video.currentTime = 0;
  syncPlayback();
});
scrubber.addEventListener('input', () => seek(Number(scrubber.value)));
phases.forEach(button => button.addEventListener('click', () => seek(Number(button.dataset.start))));
video.addEventListener('play', syncButton);
video.addEventListener('pause', syncButton);
video.addEventListener('ended', () => { playRequested = false; syncButton(); });
video.addEventListener('timeupdate', syncFrame);
reducedMotion.addEventListener('change', () => {
  if (reducedMotion.matches) { playRequested = false; syncPlayback(); }
});
document.addEventListener('visibilitychange', syncPlayback);
function enableControls() {
  if (!Number.isFinite(video.duration)) return;
  scrubber.max = video.duration;
  video.controls = false;
  transport.hidden = false;
  study.classList.add('enhanced');
  syncFrame();
}
video.addEventListener('loadedmetadata', enableControls);
if (video.readyState >= 1) enableControls();
new IntersectionObserver(entries => {
  inView = entries[0].intersectionRatio >= .45;
  syncPlayback();
}, {threshold:[0,.45]}).observe(video);

// Side-view kinematic illustration of the annotated rollout, in stage coordinates.
function initMotionStudy() {
  const canvas = document.querySelector('#motion-canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const panel = canvas.closest('.motion-study');
  const video = panel.querySelector('video');
  const tabs = panel.querySelector('.view-switch');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  let illustrated = true;
  let frame = 0;
  const clamp = v => Math.max(0, Math.min(1, v));
  function ease(t) {
    const p = clamp(t);
    return p * p * (3 - 2 * p);
  }
  function gradient(x, y, x2, y2, stops) {
    const g = ctx.createLinearGradient(x,y,x2,y2);
    for (const [pos,color] of stops) g.addColorStop(pos,color);
    return g;
  }
  function oval(x,y,rx,ry,fill,stroke) {
    ctx.beginPath();
    ctx.ellipse(x,y,rx,ry,0,0,2*Math.PI);
    if (fill) {ctx.fillStyle=fill;ctx.fill();}
    if (stroke) {ctx.strokeStyle=stroke;ctx.lineWidth=1;ctx.stroke();}
  }
  function line(points,color,width) {
    ctx.beginPath();ctx.moveTo(...points[0]);
    for (const p of points.slice(1)) ctx.lineTo(...p);
    ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke();
  }
  function joint(x,y,r) {
    oval(x,y,r,r,gradient(x-r,y-r,x+r,y+r,[[0,'#e2e3d6'],[.29,'#8e9c9d'],[.48,'#344447'],[.86,'#152025'],[1,'#8c9f9a']]),'#7c8d8a');
    oval(x,y,r*.66,r*.66,'#252e32','#a5b1a9');
    oval(x,y,r*.35,r*.35,'#58686a','#7b8c88');
    oval(x,y,r*.12,r*.12,'#c2d3c4');
  }
  function link(a,b,w) {
    ctx.save();ctx.translate(...a);
    const dx=b[0]-a[0],dy=b[1]-a[1],len=Math.hypot(dx,dy);
    ctx.rotate(Math.atan2(dy,dx));
    ctx.beginPath();ctx.moveTo(0,-w*.49);ctx.lineTo(len*.21,-w*.62);
    ctx.lineTo(len*.84,-w*.40);ctx.lineTo(len,-w*.28);ctx.lineTo(len,w*.32);
    ctx.lineTo(len*.18,w*.53);ctx.lineTo(0,w*.39);ctx.closePath();
    ctx.fillStyle=gradient(0,-w*.6,0,w*.55,[[0,'#f1f0dd'],[.09,'#bdc5bd'],[.32,'#94a3a5'],[.50,'#617578'],[.53,'#536769'],[.87,'#253134'],[1,'#192224']]);ctx.fill();
    line([[len*.15,-w*.42],[len*.8,-w*.24]],'#d4ded3',1.2);
    line([[len*.22,w*.19],[len*.72,w*.12]],'#29373a',2.6);
    ctx.restore();
  }
  function bowlLocation(t) {
    const lift=ease((t-3.4)/2.5),cross=ease((t-5.4)/3.45),lower=ease((t-8.0)/1.75);
    return [139+220*cross,242-81*lift+76*lower-15*Math.sin(cross*Math.PI)];
  }
  function bowl(x,y) {
    const shell=gradient(x-47,y,x+47,y+12,[[0,'#889bba'],[.15,'#c7d4e4'],[.42,'#97a9c7'],[.76,'#7385a9'],[1,'#485c7d']]);
    ctx.beginPath();ctx.moveTo(x-45,y);ctx.bezierCurveTo(x-42,y+14,x-33,y+32,x-20,y+36);
    ctx.quadraticCurveTo(x,y+41,x+20,y+36);ctx.bezierCurveTo(x+33,y+32,x+42,y+14,x+45,y);ctx.closePath();
    ctx.fillStyle=shell;ctx.fill();
    oval(x,y,45,9,gradient(x,y-9,x,y+9,[[0,'#8a9cb9'],[.5,'#485b7a'],[1,'#a8bad1']]),'#dddde5');
  }
  function draw() {
    if (!illustrated) return;
    const w=canvas.clientWidth,h=canvas.clientHeight;
    if (!w || !h) return;
    const dpr=Math.min(devicePixelRatio||1,2);
    if(canvas.width!==Math.round(w*dpr)||canvas.height!==Math.round(h*dpr)){
      canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);
    }
    ctx.setTransform(canvas.width/620,0,0,canvas.height/350,0,0);
    const t=video.currentTime;
    ctx.fillStyle=gradient(0,0,600,350,[[0,'#111b22'],[.52,'#243337'],[1,'#11181c']]);ctx.fillRect(0,0,620,350);
    const halo=ctx.createRadialGradient(281,193,0,281,193,267);
    halo.addColorStop(0,'rgba(163,183,161,.17)');halo.addColorStop(1,'rgba(145,177,173,0)');
    ctx.fillStyle=halo;ctx.fillRect(0,0,620,350);
    ctx.save();
    const zoom=reduce.matches ? .88 : .88+.025*ease(t/10);
    ctx.translate(302,190);ctx.scale(zoom,zoom);ctx.translate(-302,-170);
    for (let i=-14;i<18;i++) line([[307+i*12,224],[307+i*67,365]],'rgba(154,186,181,.105)',.7);
    for (const y of [232,242,256,275,301,338]) line([[0,y],[620,y]],'rgba(154,186,181,.12)',.7);
    oval(368,284,79,13,'rgba(0,0,0,.29)');
    oval(359,277,69,12,'#687a75','#acb9a7');
    oval(359,274,70,11,'#aab6a7','#d4daca');oval(359,274,53,7,'#889b91','#bfcbb9');
    const [bx,by]=bowlLocation(t);
    const fade=1-ease((t-9.6)/2.5);
    if (t>3.4 && fade>.002) {
      ctx.save();ctx.globalAlpha=fade;
      for (let k=0;k<11;k++){
        const pts=[];
        for(let j=0;j<=64;j++){
          const [x,y]=bowlLocation(3.4+(Math.min(t,9.75)-3.4)*j/64);
          pts.push([x,y+14+k*1.45]);
        }
        line(pts,'hsla('+(162+k*8)+',64%,76%,'+(.27+k*.025)+')',k===5?2:1);
      }
      ctx.restore();
    }
    const approach=1-ease(t/2.35),retreat=ease((t-9.7)/2.9);
    const wx=bx-31+approach*38+retreat*62,wy=by-32-approach*65-retreat*72;
    const shoulder=[455,171],dx=wx-shoulder[0],dy=wy-shoulder[1];
    const length=Math.hypot(dx,dy),upper=185,fore=175;
    const along=(upper*upper-fore*fore+length*length)/(2*length);
    const normal=Math.sqrt(Math.max(0,upper*upper-along*along));
    const elbow=[shoulder[0]+(dx*along-dy*normal)/length,shoulder[1]+(dy*along+dx*normal)/length];
    oval(472,283,65,14,'rgba(2,7,9,.42)');
    oval(455,273,41,10,'#465554','#92a19a');
    link([455,269],shoulder,49);joint(...shoulder,22);
    link(shoulder,elbow,32);joint(...elbow,18);link(elbow,[wx,wy],23);joint(wx,wy,11);
    const gap=7+10*(1-ease((t-2.25)/1.15)+ease((t-9.6)/.95));
    ctx.lineJoin='round';ctx.lineCap='round';
    for(const sign of [-1,1]){
      line([[wx+sign*7,wy+7],[wx+sign*gap,wy+15],[wx+sign*gap,wy+28],[wx+sign*(gap-3),wy+33]],'#b8c7c1',3.7);
    }
    bowl(bx,by);
    ctx.restore();
  }
  function tick() {
    frame=0;draw();
    if(illustrated&&!video.paused&&!video.ended&&!document.hidden) frame=requestAnimationFrame(tick);
  }
  function refresh() {
    cancelAnimationFrame(frame);tick();
  }
  function select(value) {
    illustrated=value==='animation';
    panel.classList.toggle('illustrated',illustrated);
    tabs.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.view===value)));
    refresh();
  }
  tabs.hidden=false;
  tabs.addEventListener('click',e=>{if(e.target.dataset.view)select(e.target.dataset.view);});
  ['play','pause','seeked','loadeddata','ended'].forEach(type=>video.addEventListener(type,refresh));
  new ResizeObserver(refresh).observe(canvas);
  select('animation');
}
initMotionStudy();

// The phase markers are hand-aligned to each real trial.
function initSceneComparison() {
  const gallery = document.querySelector('.scene-study');
  const cards = [...gallery.querySelectorAll('.scene-card')];
  const clips = cards.map(card => card.querySelector('video'));
  const markers = cards.map(card => card.dataset.stages.split(',').map(Number));
  const phaseButtons = [...gallery.querySelectorAll('.scene-phases button')];
  const modes = [...document.querySelectorAll('[data-mode]')];
  const play = gallery.querySelector('.scene-play');
  let center = 0;
  let running = !reducedMotion.matches;
  let visible = false;
  let generation = 0;

  function updatePlayback() {
    const version = ++generation;
    const shouldPlay = running && visible && !gallery.hidden && !document.hidden;
    play.textContent = running ? 'Ⅱ' : '▶';
    play.setAttribute('aria-label', running ? 'Pause scenes' : 'Play scenes');
    clips.forEach(clip => {
      if (!shouldPlay) { clip.pause(); return; }
      clip.play().catch(error => {
        if (version === generation && error.name !== 'AbortError') {
          running = false;
          updatePlayback();
        }
      });
    });
  }

  function focusScene(index) {
    center = (index + cards.length) % cards.length;
    cards.forEach((card, i) => {
      card.dataset.slot = ['center','right','left'][(i - center + cards.length) % cards.length];
      card.setAttribute('aria-pressed', String(i === center));
    });
    showPhase(center);
  }

  function showPhase(i) {
    const time = clips[i].currentTime;
    const phase = time >= markers[i][2] ? 2 : time >= markers[i][1] ? 1 : 0;
    cards[i].querySelector('.scene-stage').textContent = phaseButtons[phase].textContent;
    if (i === center) phaseButtons.forEach((button, j) => button.setAttribute('aria-pressed',String(j === phase)));
  }

  function setPhase(phase) {
    clips.forEach((clip,i) => {
      clip.currentTime = markers[i][phase];
      showPhase(i);
    });
  }
  cards.forEach((card,i) => {
    card.addEventListener('click', () => focusScene(i));
    clips[i].addEventListener('timeupdate', () => showPhase(i));
    clips[i].addEventListener('ended', () => {
      if (i !== center || !running || gallery.hidden) return;
      setPhase(0);
      focusScene(center + 1);
      updatePlayback();
    });
  });
  gallery.querySelectorAll('[data-step]').forEach(button =>
    button.addEventListener('click', () => focusScene(center + Number(button.dataset.step))));
  phaseButtons.forEach((button,i) => button.addEventListener('click', () => {
    running = false; updatePlayback(); setPhase(i);
  }));
  play.addEventListener('click', () => {
    if (clips[center].ended) setPhase(0);
    running = !running;
    updatePlayback();
  });
  modes.forEach(button => button.addEventListener('click', () => {
    gallery.hidden = button.dataset.mode !== 'scenes';
    study.hidden = !gallery.hidden;
    modes.forEach(item => item.setAttribute('aria-pressed',String(item === button)));
    updatePlayback();
    syncPlayback();
  }));
  document.addEventListener('visibilitychange', updatePlayback);
  reducedMotion.addEventListener('change', () => {
    if (reducedMotion.matches) {running = false; updatePlayback();}
  });
  new IntersectionObserver(([entry]) => {
    visible = entry.intersectionRatio >= .4;
    updatePlayback();
  }, {threshold:[0,.4]}).observe(gallery);
  focusScene(0);
}
initSceneComparison();
