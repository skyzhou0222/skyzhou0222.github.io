const clamp = (value: number, max = 1) => Math.min(max, Math.max(0, value));

function mountCrafts(crafts: HTMLElement, motion: MediaQueryList) {
  const dots = [...crafts.querySelectorAll<HTMLButtonElement>('[data-craft-dot]')];
  const copies = [...crafts.querySelectorAll<HTMLElement>('[data-craft-copy]')];
  const play = crafts.querySelector<HTMLButtonElement>('[data-craft-play]')!;
  const controls = crafts.querySelector<HTMLElement>('.sk-craft-controls')!;
  controls.hidden = false;
  const rings = dots.map(dot => dot.querySelector<SVGCircleElement>('.sk-dot-progress')!);
  let active = 0;
  let clock: Animation;
  let visible = false;
  let paused = motion.matches;
  let hover = false;
  let focused = false;

  function canPlay() {
    return visible && !paused && !hover && !focused && !document.hidden;
  }

  function refresh() {
    if (!canPlay()) {
      if (clock.playState === 'running') clock.pause();
    } else if (clock.playState === 'finished') {
      show((active + 1) % dots.length);
    } else if (clock.playState !== 'running') {
      clock.play();
    }
  }

  function show(index: number) {
    if (clock) {
      clock.onfinish = null;
      clock.cancel();
    }
    active = index;
    dots.forEach((dot, n) => {
      dot.setAttribute('aria-pressed', String(n === index));
      copies[n].hidden = n !== index;
    });
    clock = rings[index].animate(
      [{ strokeDashoffset: '100' }, { strokeDashoffset: '0' }],
      { duration: 6500, easing: 'linear', fill: 'both' },
    );
    clock.pause();
    clock.onfinish = () => { if (canPlay()) show((active + 1) % dots.length); };
    refresh();
  }

  function updatePlayButton() {
    const label = paused ? '播放自动切换' : '暂停自动切换';
    play.setAttribute('aria-label', label);
    play.title = label;
    play.querySelector('span')!.textContent = paused ? '▷' : 'Ⅱ';
  }

  dots.forEach((dot, i) => {
    dot.addEventListener('click', () => show(i));
    dot.addEventListener('keydown', event => {
      let next = i;
      if (event.key === 'ArrowRight') next = (i + 1) % dots.length;
      else if (event.key === 'ArrowLeft') next = (i - 1 + dots.length) % dots.length;
      else if (event.key === 'Home') next = 0;
      else if (event.key === 'End') next = dots.length - 1;
      else return;
      event.preventDefault();
      dots[next].focus();
      show(next);
    });
  });
  play.addEventListener('click', () => { paused = !paused; updatePlayButton(); refresh(); });
  crafts.addEventListener('pointerenter', event => { if (event.pointerType === 'mouse') { hover = true; refresh(); } });
  crafts.addEventListener('pointerleave', () => { hover = false; refresh(); });
  crafts.addEventListener('focusin', () => { focused = true; refresh(); });
  crafts.addEventListener('focusout', event => { focused = crafts.contains(event.relatedTarget as Node | null); refresh(); });
  motion.addEventListener('change', () => { paused = motion.matches; updatePlayButton(); refresh(); });
  new IntersectionObserver(entries => { visible = entries[0].isIntersecting; refresh(); }).observe(crafts);
  document.addEventListener('visibilitychange', refresh);
  updatePlayButton();
  show(0);
}

export function mountHome() {
  const root = document.querySelector<HTMLElement>('.sky-home');
  if (!root) return;
  root.querySelectorAll<HTMLDialogElement>('[data-work-dialog]').forEach(dialog => {
    const close = dialog.querySelector<HTMLButtonElement>('.sk-summary-close')!;
    root.querySelectorAll<HTMLAnchorElement>(`[data-work-preview="${dialog.dataset.workDialog}"]`).forEach(link => {
      link.setAttribute('aria-haspopup', 'dialog');
      link.addEventListener('click', event => {
        if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        dialog.showModal();
        close.focus({ preventScroll: true });
      });
    });
    close.addEventListener('click', () => dialog.close());
    dialog.addEventListener('click', event => {
      if (event.target !== dialog) return;
      const box = dialog.getBoundingClientRect();
      if (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom) dialog.close();
    });
  });
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const crafts = root.querySelector<HTMLElement>('[data-crafts]')!;
  mountCrafts(crafts, motion);

  const hero = root.querySelector<HTMLElement>('[data-hero]')!;
  const facts = root.querySelector<HTMLElement>('[data-facts]')!;
  const projects = root.querySelector<HTMLElement>('[data-projects]')!;
  const factItems = [...facts.querySelectorAll<HTMLElement>('[data-fact-item]')];
  const factImages = [...facts.querySelectorAll<HTMLElement>('[data-fact-image]')];
  const factButtons = [...facts.querySelectorAll<HTMLButtonElement>('[data-fact-select]')];
  const track = projects.querySelector<HTMLElement>('[data-projects-track]')!;
  const viewport = projects.querySelector<HTMLElement>('[data-projects-viewport]')!;
  const cards = [...track.querySelectorAll<HTMLElement>('[data-work-card]')];
  const controls = projects.querySelector<HTMLElement>('.sk-project-controls')!;
  const prev = controls.querySelector<HTMLButtonElement>('[data-project-prev]')!;
  const next = controls.querySelector<HTMLButtonElement>('[data-project-next]')!;
  const count = controls.querySelector<HTMLElement>('[data-project-counter]')!;
  const sections = [hero, facts, projects].map(section => ({
    section, pin: section.firstElementChild as HTMLElement, distance: 0, inset: 66,
  }));
  let cardStops: number[] = [];
  let currentCard = -1;
  let currentFact = -1;
  let travel = 0;
  let last = [-1, -1, -1];
  let scrub = false;
  let frame = 0;

  function selectFact(position: number) {
    const selected = Math.round(position);
    factItems.forEach((item, index) => {
      const proximity = Math.max(0, 1 - Math.abs(position - index));
      item.style.setProperty('--fact-scale', (.83 + .17 * proximity).toFixed(3));
      item.style.setProperty('--fact-opacity', (.62 + .38 * proximity).toFixed(3));
      if (currentFact === selected) return;
      item.classList.toggle('is-current', selected === index);
      factImages[index].classList.toggle('is-current', selected === index);
      factButtons[index].setAttribute('aria-pressed', String(selected === index));
    });
    currentFact = selected;
  }

  function draw() {
    frame = 0;
    if (!scrub) return;
    const progress = sections.map(({section, distance, inset}) => clamp((inset - section.getBoundingClientRect().top) / distance));
    if (progress[0] !== last[0]) {
      hero.style.setProperty('--banner-shift', (progress[0] * -12).toFixed(2) + 'px');
      hero.style.setProperty('--banner-scale', (1 + .075 * progress[0]).toFixed(4));
    }
    if (progress[1] !== last[1]) selectFact(progress[1] * (factItems.length - 1));
    if (progress[2] !== last[2]) {
      const shift = progress[2] * travel;
      track.style.transform = `translate3d(${-shift}px,0,0)`;
      const nearest = cardStops.reduce((closest, stop, i) => Math.abs(stop - shift) < Math.abs(cardStops[closest] - shift) ? i : closest, 0);
      if (nearest !== currentCard) {
        currentCard = nearest;
        count.textContent = String(nearest + 1).padStart(2, '0') + ' / ' + String(cards.length).padStart(2, '0');
        cards.forEach((card, i) => card.toggleAttribute('data-active', i === nearest));
        if ((nearest === 0 && document.activeElement === prev) || (nearest === cards.length - 1 && document.activeElement === next)) {
          viewport.focus({ preventScroll: true });
        }
        prev.disabled = nearest === 0;
        next.disabled = nearest === cards.length - 1;
      }
    }
    last = progress;
  }
  function requestDraw() { if (!frame) frame = requestAnimationFrame(draw); }
  function measure() {
    scrub = !motion.matches && window.innerHeight >= 445;
    last = [-1, -1, -1];
    controls.hidden = !scrub;
    viewport.tabIndex = scrub ? 0 : -1;
    factButtons.forEach(button => { button.hidden = !scrub; });
    sections.forEach(({section}) => section.toggleAttribute('data-scrub', scrub));
    if (!scrub) {
      sections.forEach(({section}) => section.style.removeProperty('height'));
      hero.style.removeProperty('--banner-shift');
      hero.style.removeProperty('--banner-scale');
      track.style.removeProperty('transform');
      selectFact(0);
      return;
    }
    const vh = window.innerHeight;
    const headerHeight = document.querySelector('.masthead')?.getBoundingClientRect().height || 66;
    selectFact(0);
    travel = Math.max(1, track.scrollWidth - viewport.clientWidth);
    cardStops = cards.map(card => clamp(card.offsetLeft + card.offsetWidth / 2 - viewport.clientWidth / 2, travel));
    cardStops[0] = 0;
    cardStops[cardStops.length - 1] = travel;
    // Give each project a readable beat without making wide screens scroll further.
    const distances = [Math.max(88, vh * .19), Math.max(460, vh * 1.05), Math.min(travel, vh * .56 * (cards.length - 1))];
    sections.forEach((item, index) => {
      item.inset = Math.min(headerHeight, vh - item.pin.offsetHeight);
      item.distance = distances[index];
      item.section.style.setProperty('--sk-pin-top', item.inset + 'px');
      item.section.style.height = Math.ceil(item.pin.offsetHeight + item.distance) + 'px';
    });
    draw();
  }
  function jump(sectionIndex: number, distance: number, smooth: boolean) {
    if (!scrub) return;
    const item = sections[sectionIndex];
    const y = window.scrollY + item.section.getBoundingClientRect().top - item.inset + distance;
    window.scrollTo({ top: y, behavior: smooth && !motion.matches ? 'smooth' : 'instant' });
  }
  function goCard(index: number, smooth = true) {
    jump(2, cardStops[clamp(index, cards.length - 1)] / travel * sections[2].distance, smooth);
  }

  projects.addEventListener('keydown', event => {
    if (!scrub || event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
    const keys: Record<string, number> = { ArrowRight: currentCard + 1, ArrowLeft: currentCard - 1, Home: 0, End: cards.length - 1 };
    if (!(event.key in keys)) return;
    event.preventDefault();
    const target = clamp(keys[event.key], cards.length - 1);
    goCard(target, false);
    cards[target].querySelector<HTMLAnchorElement>('h3 a')?.focus({ preventScroll: true });
  });

  let finger: {id: number; x: number; y: number; card: number; shift: number; dragging: boolean} | null = null;
  let suppressClickUntil = 0;
  viewport.addEventListener('pointerdown', event => {
    if (!scrub || event.pointerType !== 'touch' || !event.isPrimary) { finger = null; return; }
    suppressClickUntil = 0;
    finger = {id: event.pointerId, x: event.clientX, y: event.clientY, card: currentCard, shift: last[2] * travel, dragging: false};
  });
  viewport.addEventListener('pointermove', event => {
    if (!finger || finger.id !== event.pointerId) return;
    const dx = event.clientX - finger.x;
    const dy = event.clientY - finger.y;
    if (!finger.dragging) {
      if (Math.abs(dy) > 9 && Math.abs(dy) >= Math.abs(dx)) { finger = null; return; }
      if (Math.abs(dx) < 12 || Math.abs(dx) < Math.abs(dy) * 1.3) return;
      finger.dragging = true;
      viewport.setPointerCapture(event.pointerId);
    }
    jump(2, clamp(finger.shift - dx, travel) / travel * sections[2].distance, false);
  });
  viewport.addEventListener('pointerup', event => {
    if (!finger || finger.id !== event.pointerId) return;
    if (finger.dragging) {
      suppressClickUntil = performance.now() + 500;
      const displacement = finger.x - event.clientX;
      goCard(finger.card + (Math.abs(displacement) > 42 ? Math.sign(displacement) : 0));
    }
    finger = null;
  });
  viewport.addEventListener('pointercancel', () => { finger = null; });
  viewport.addEventListener('click', event => {
    if (event.detail && performance.now() < suppressClickUntil) {
      event.preventDefault();
      event.stopPropagation();
    }
  }, true);
  prev.addEventListener('click', () => goCard(currentCard - 1));
  next.addEventListener('click', () => goCard(currentCard + 1));
  factButtons.forEach((button, i) => button.addEventListener('click', () => jump(1, sections[1].distance * i / (factButtons.length - 1), true)));
  cards.forEach((card, i) => {
    card.addEventListener('focusin', event => {
      const target = event.target as HTMLElement;
      if (scrub && target.matches(':focus-visible')) goCard(i, false);
    });
  });
  window.addEventListener('scroll', requestDraw, { passive: true });
  let resizeFrame = 0;
  function remeasure() { cancelAnimationFrame(resizeFrame); resizeFrame = requestAnimationFrame(measure); }
  window.addEventListener('resize', remeasure, { passive: true });
  window.addEventListener('load', remeasure);
  document.fonts?.ready.then(remeasure);
  motion.addEventListener('change', remeasure);
  measure();
}
