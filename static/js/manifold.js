// Illustrative geometry. The playhead uses the selected clip's annotated phase times.
function initBehaviorManifold(figure, tasks, selectTask) {
  const canvas = figure.querySelector('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) return () => {};
  const background = document.createElement('canvas');
  const grid = background.getContext('2d');
  const phaseLabel = figure.querySelector('.manifold-phase');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const colors = ['#91d5c2', '#8bbce7', '#b8a8de', '#d7b8a3'];
  const legend = figure.querySelector('.manifold-legend');
  const buttons = tasks.map(({panel}, index) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = panel.querySelector('figcaption strong').textContent;
    button.setAttribute('aria-controls', panel.id);
    button.style.setProperty('--route', colors[index]);
    button.addEventListener('click', () => selectTask(index));
    legend.append(button);
    return button;
  });
  let width, height, pixelRatio, task, taskIndex, scene, clip;
  let visible = false, frame = 0, lastPhase = -1;

  // Project every task through the same fixed surface. t is normalized action phase.
  function point(t, lane) {
    const wave = Math.sin(2 * Math.PI * t - .42);
    const depth = .27 + .09 * Math.cos(2 * Math.PI * t + .3);
    const left = width * .23;
    const shear = Math.min(18, width * .024);
    return [
      left + shear + t * (width - left - 9 - 2 * shear) + lane * shear,
      height * (.50 + .095 * wave + lane * depth + .055 * lane * lane * wave)
    ];
  }

  function curve(context, sample, color, thickness, from = 0, to = 1) {
    context.beginPath();
    for (let i = 0; i <= 100; i++) {
      const xy = sample(from + (to - from) * i / 100);
      if (i === 0) context.moveTo(...xy);
      else context.lineTo(...xy);
    }
    context.strokeStyle = color;
    context.lineWidth = thickness;
    context.stroke();
  }

  function trace(t, route, sceneIndex) {
    const count = tasks[route].cards.length;
    const center = -.78 + 1.56 * route / (tasks.length - 1);
    const bend = .15 * Math.sin(Math.PI * t) * Math.sin(2 * Math.PI * t + route * 1.5);
    const offset = (sceneIndex - (count - 1) / 2) * (.09 + .035 * Math.cos(2 * Math.PI * t));
    return point(t, center + bend + offset);
  }

  const anchorCount = 8; // Illustrative sampling of the ordered anchors in Eq. 8.
  function anchor(t, index) {
    return trace(t, index, (tasks[index].cards.length - 1) / 2);
  }

  function drawPrototype(index) {
    // Small points stand for demonstrations with the same behavior label (Eq. 15).
    const x = width * (.084 + (index % 2) * .032);
    const y = height * (.17 + index * .22);
    const chosen = index === taskIndex;
    const [ax, ay] = anchor(0, index);
    grid.strokeStyle = colors[index];
    grid.fillStyle = colors[index];
    grid.globalAlpha = chosen ? .7 : .26;
    grid.setLineDash([2, 4]);
    grid.beginPath();
    grid.moveTo(x + 8, y);
    grid.bezierCurveTo(width * .17, y, ax - 18, ay, ax, ay);
    grid.stroke();
    grid.setLineDash([]);
    for (let k = 0; k < 9; k++) {
      const angle = k * 2.4 + index;
      const radius = 5 + 2.4 * Math.sqrt(k);
      grid.beginPath();
      grid.arc(x + radius * Math.cos(angle), y + .62 * radius * Math.sin(angle), 1.4, 0, Math.PI * 2);
      grid.fill();
    }
    grid.globalAlpha = chosen ? 1 : .78;
    grid.save();
    grid.translate(x, y);
    grid.rotate(Math.PI / 4);
    grid.fillRect(-2.8, -2.8, 5.6, 5.6);
    if (chosen) grid.strokeRect(-5.2, -5.2, 10.4, 10.4);
    grid.restore();
    grid.globalAlpha = 1;
  }

  function drawBackground() {
    if (!task || !width) return;
    grid.clearRect(0, 0, width, height);
    for (let j = -9; j <= 9; j++) {
      curve(grid, t => point(t, j / 9), 'rgba(138,174,193,.24)', .8);
    }
    for (let i = 0; i <= 36; i++) {
      curve(grid, u => point(i / 36, 2 * u - 1), 'rgba(138,174,193,.27)', .8);
    }
    tasks.forEach((route, index) => {
      drawPrototype(index);
      grid.globalAlpha = .28;
      route.cards.forEach((_, i) => curve(grid, t => trace(t, index, i), colors[index], .9));
      grid.globalAlpha = index === taskIndex ? 1 : .7;
      curve(grid, t => anchor(t, index), colors[index], index === taskIndex ? 2.1 : 1.4);
      grid.fillStyle = colors[index];
      for (let k = 0; k < anchorCount; k++) {
        const [x,y] = anchor(k / (anchorCount - 1), index);
        grid.fillRect(x - 1.5, y - 1.5, 3, 3);
      }
      grid.globalAlpha = 1;
    });
  }

  function marker(x, y, radius, color) {
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fillStyle = color;
    ctx.fill();
  }

  function draw() {
    frame = 0;
    if (!clip || !width) return;
    const times = task.markers[scene];
    const phase = times.reduce((p, start, i) => clip.currentTime >= start ? i : p, 0);
    const end = times[phase + 1] ?? clip.duration;
    const fraction = end > times[phase] ? (clip.currentTime - times[phase]) / (end - times[phase]) : 0;
    const t = Math.min(1, (phase + Math.max(0, Math.min(1, fraction))) / times.length);
    ctx.clearRect(0, 0, width, height);
    ctx.drawImage(background, 0, 0, width, height);
    // Show a local readout, using schematic weights rather than recorded attention.
    for (let k = 0; k < anchorCount; k++) {
      const u = k / (anchorCount - 1);
      const weight = Math.exp(-.5 * ((t - u) / .085) ** 2);
      if (weight < .02) continue;
      const [ax, ay] = anchor(u, taskIndex);
      ctx.globalAlpha = .35 * weight;
      marker(ax, ay, 4 + 5 * weight, colors[taskIndex]);
    }
    ctx.globalAlpha = 1;
    const [x,y] = trace(t, taskIndex, scene);
    ctx.globalAlpha = .30;
    marker(x, y, 9, colors[taskIndex]);
    ctx.globalAlpha = 1;
    marker(x, y, 3.5, '#edf9f5');
    if (lastPhase !== phase) {
      phaseLabel.textContent = task.phases[phase].textContent;
      lastPhase = phase;
    }
    if (visible && !document.hidden && !reduced.matches && !clip.paused && !clip.ended)
      frame = requestAnimationFrame(draw);
  }

  function refresh() {
    if (frame) cancelAnimationFrame(frame);
    draw();
  }
  new ResizeObserver(() => {
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    pixelRatio = Math.min(devicePixelRatio || 1, 2);
    for (const el of [canvas, background]) {
      el.width = Math.round(width * pixelRatio);
      el.height = Math.round(height * pixelRatio);
    }
    ctx.setTransform(pixelRatio,0,0,pixelRatio,0,0);
    grid.setTransform(pixelRatio,0,0,pixelRatio,0,0);
    drawBackground();
    refresh();
  }).observe(canvas);
  new IntersectionObserver(([entry]) => {visible = entry.isIntersecting; refresh();}).observe(canvas);
  document.addEventListener('visibilitychange', refresh);
  reduced.addEventListener('change', refresh);
  const events = ['playing','pause','seeked','loadedmetadata','ended','timeupdate'];
  return (nextTask, index) => {
    const nextClip = nextTask.clips[nextTask.center];
    if (clip === nextClip) return;
    if (clip) events.forEach(event => clip.removeEventListener(event, refresh));
    task = nextTask;
    taskIndex = index;
    buttons.forEach((button, i) => button.setAttribute('aria-pressed', String(i === index)));
    scene = task.center;
    clip = nextClip;
    lastPhase = -1;
    events.forEach(event => clip.addEventListener(event, refresh));
    drawBackground();
    refresh();
  };
}
