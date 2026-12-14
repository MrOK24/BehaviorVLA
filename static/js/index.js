// Each clip has its own hand-annotated phase times, measured from its cut-in.
function initTaskGallery(hub) {
  const tabs = [...hub.querySelectorAll('[data-task]')];
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let running = !reduced.matches;
  let visible = false;
  let active = 0;
  let generation = 0;

  const tasks = tabs.map(tab => {
    const panel = document.getElementById(tab.getAttribute('aria-controls'));
    const cards = [...panel.querySelectorAll('.scene-card')];
    return {
      panel, cards, center: 0,
      clips: cards.map(card => card.querySelector('video')),
      markers: cards.map(card => card.dataset.stages.split(',').map(Number)),
      phases: [...panel.querySelectorAll('.scene-phases button')],
      toggle: panel.querySelector('.scene-play')
    };
  });

  const story = hub.closest('.task-story');
  const hero = story.querySelector('.hero');
  const showManifold = initBehaviorManifold(hero.querySelector('.manifold'), tasks, jumpToTask);
  let step = 0;
  let stickyTop = 0;
  let frame = 0;

  let lastPosition;

  function present(position) {
    if (position === lastPosition) return;
    lastPosition = position;
    const left = Math.floor(position);
    // Give each task a resting interval, then move both panels on the same track.
    const t = Math.max(0, Math.min(1, (position - left - .20) / .60));
    const track = left + t * t * (3 - 2 * t);
    const index = Math.round(track);
    if (index !== active) select(index);
    tasks.forEach(({panel}, i) => {
      const offset = i - track;
      panel.toggleAttribute('data-away', Math.abs(offset) >= 1);
      panel.style.transform = 'translateX(' + (offset * 100) + '%)';
      panel.inert = i !== index;
    });
  }

  function syncScroll() {
    frame = 0;
    if (!step) return;
    const position = (stickyTop - story.getBoundingClientRect().top) / step;
    present(Math.max(0, Math.min(tasks.length - 1, position)));
  }

  function scheduleScroll() {
    if (step && !frame) frame = requestAnimationFrame(syncScroll);
  }

  function measureStory() {
    const enabled = !reduced.matches && CSS.supports('position', 'sticky');
    story.classList.toggle('is-scrollable', enabled);
    step = enabled ? Math.max(220, Math.min(440, window.innerHeight * .48)) : 0;
    // On short screens the title can scroll away before the videos pin.
    stickyTop = Math.min(0, window.innerHeight - hero.offsetHeight - 12);
    story.style.setProperty('--story-top', stickyTop + 'px');
    story.style.setProperty('--story-travel', (tasks.length - 1) * step + 'px');
    if (step) scheduleScroll();
    else present(active);
  }

  function jumpToTask(index) {
    if (step) {
      const top = window.scrollY + story.getBoundingClientRect().top - stickyTop;
      window.scrollTo({top: top + index * step, behavior: 'smooth'});
    } else present(index);
  }

  function renderPhase(task, i) {
    const t = task.clips[i].currentTime;
    const phase = task.markers[i].reduce((last, start, j) => t >= start ? j : last, 0);
    task.cards[i].querySelector('.scene-stage').textContent = task.phases[phase].textContent;
    if (task.center !== i) return;
    task.phases.forEach((button, j) => button.setAttribute('aria-pressed', String(j === phase)));
    const start = task.markers[i][phase];
    const end = task.markers[i][phase + 1] ?? task.clips[i].duration;
    const progress = end > start ? Math.min(1, (t - start) / (end - start)) : 0;
    task.panel.style.setProperty('--phase-progress', progress.toFixed(3));
  }

  function seekPhase(task, phase) {
    task.clips.forEach((clip, i) => {
      clip.currentTime = task.markers[i][phase];
      renderPhase(task, i);
    });
  }

  function focus(task, index) {
    const size = task.cards.length;
    task.center = (index + size) % size;
    task.cards.forEach((card,i) => {
      card.dataset.slot = ['center','right','left'][(i - task.center + size) % size];
      card.setAttribute('aria-pressed', String(i === task.center));
    });
    renderPhase(task, task.center);
    showManifold(task, active);
  }

  function updatePlayback() {
    const version = ++generation;
    const task = tasks[active];
    task.toggle.textContent = running ? 'Ⅱ' : '▶';
    task.toggle.setAttribute('aria-label',running ? 'Pause scenes' : 'Play scenes');
    for (const clip of task.clips) {
      if (running && visible && !document.hidden) {
        clip.play().catch(error => {
          if (version === generation && error.name !== 'AbortError') {
            running = false;
            updatePlayback();
          }
        });
      } else clip.pause();
    }
  }

  function select(index) {
    const previous = tasks[active];
    previous.clips.forEach(clip => clip.pause());
    if (previous.panel.contains(document.activeElement)) tabs[index].focus({preventScroll:true});
    const task = tasks[index];
    active = index;
    for (const clip of task.clips) {
      if (clip.dataset.src && !clip.hasAttribute('src')) clip.src = clip.dataset.src;
    }
    tabs.forEach((tab,i) => tab.setAttribute('aria-pressed', String(i === index)));
    focus(task, task.center);
    updatePlayback();
  }

  tasks.forEach((task,index) => {
    tabs[index].addEventListener('click', () => jumpToTask(index));
    task.cards.forEach((card,i) => {
      const clip = task.clips[i];
      card.addEventListener('click', () => focus(task,i));
      clip.addEventListener('timeupdate', () => renderPhase(task,i));
      clip.addEventListener('ended', () => {
        if (!running || active !== index || task.center !== i) return;
        seekPhase(task,0);
        focus(task,i+1);
        updatePlayback();
      });
    });
    task.panel.querySelectorAll('[data-step]').forEach(b =>
      b.addEventListener('click', () => focus(task,task.center+Number(b.dataset.step))));
    task.phases.forEach((b,j) => b.addEventListener('click', () => {
      running = false;
      updatePlayback();
      seekPhase(task,j);
    }));
    task.toggle.addEventListener('click', () => {
      if (task.clips[task.center].ended) seekPhase(task,0);
      running = !running;
      updatePlayback();
    });
  });
  document.addEventListener('visibilitychange',updatePlayback);
  reduced.addEventListener('change', () => {
    if (reduced.matches) {running = false; updatePlayback();}
    measureStory();
  });
  tasks.forEach(({panel}) => { panel.hidden = false; });
  present(0);
  select(0);
  measureStory();
  new ResizeObserver(measureStory).observe(hero);
  window.addEventListener('resize', measureStory);
  window.addEventListener('scroll', scheduleScroll, {passive:true});
  new IntersectionObserver(([entry]) => {
    visible = entry.intersectionRatio >= .4;
    updatePlayback();
  }, {threshold:[0,.4]}).observe(hub);
}
initTaskGallery(document.querySelector('.study-hub'));

function initResearchMotion() {
  const nav = document.querySelector('.reading-nav');
  const links = [...nav.querySelectorAll('a')];
  const sections = links.map(link => document.querySelector(link.hash));
  let frame = 0;

  function markSection() {
    frame = 0;
    const threshold = nav.offsetHeight + Math.min(innerHeight * .22, 150);
    let current = 0;
    sections.forEach((section, index) => {
      if (section.getBoundingClientRect().top <= threshold) current = index;
    });
    if (Math.ceil(scrollY + innerHeight) >= document.documentElement.scrollHeight) current = sections.length - 1;
    links.forEach((link, index) => {
      if (index === current) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    });
  }

  function scheduleSection() {
    if (!frame) frame = requestAnimationFrame(markSection);
  }
  window.addEventListener('scroll', scheduleSection, {passive:true});
  window.addEventListener('resize', scheduleSection);
  markSection();

  // The document is readable before the observer runs, including on direct anchor visits.
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.add('motion-arrive');
      observer.unobserve(entry.target);
    }
  }, {rootMargin:'0px 0px -4% 0px'});
  const blocks = '.benchmarks a, main h2, main .reading, .paper-figure, #demos .column, .benchmark-card header, .barplot, .matrix, .chain-chart, .budget-chart';
  document.querySelectorAll(blocks).forEach(block => observer.observe(block));
}
initResearchMotion();
