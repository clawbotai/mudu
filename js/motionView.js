import { esc, titleBlock, saveButton, bindSave, copy } from './ui.js';
import { leftIsGood } from './store.js';

export function bezierAt(time, curve) {
  const [x1, y1, x2, y2] = curve;
  const coordinate = (t, a, b) => 3 * (1 - t) ** 2 * t * a + 3 * (1 - t) * t * t * b + t ** 3;
  let low = 0, high = 1;
  for (let i = 0; i < 24; i++) {
    const midpoint = (low + high) / 2;
    if (coordinate(midpoint, x1, x2) < time) low = midpoint; else high = midpoint;
  }
  return coordinate((low + high) / 2, y1, y2);
}
export function motionCSS(item) {
  const p = item.good;
  return `.motion-${item.component} {\n  --duration: ${p.duration}ms;\n  --easing: cubic-bezier(${p.easing.join(', ')});\n  animation: enter var(--duration) var(--easing) both;\n  animation-delay: calc(var(--index, 0) * ${p.stagger}ms);\n}\n@keyframes enter {\n  from { ${item.component === 'state' ? 'transform: translateX(0);' : `opacity: 0; transform: translateY(${p.translateY}px) scale(${p.scale});`} }\n  to { ${item.component === 'state' ? 'transform: translateX(200%);' : 'opacity: 1; transform: translateY(0) scale(1);'} }\n}`;
}
function scene(item, c) {
  const s = c.s;
  if (item.component === 'stagger') return `<div class="motion-scene scene-stagger"><div class="motion-scene-title">${s('你的收藏', 'Your collection')} <span>03</span></div>${[s('把灵感，留给重要的事。', 'Make space for what matters.'),s('在留白中看见结构。', 'See structure in open space.'),s('让关系先于装饰。', 'Relationships before decoration.')].map((text, i) => `<div class="motion-list-item" data-animate><span class="mono">0${i + 1}</span><div><b>${text}</b><small>${s('随手记录 / 设计观察', 'Field notes / design observations')}</small></div><span>↗</span></div>`).join('')}</div>`;
  if (item.component === 'drawer') return `<div class="motion-scene scene-drawer"><div class="drawer-background"><span>${s('工作空间', 'Workspace')}</span><i></i><i></i><i></i></div><div class="demo-drawer" data-animate><span class="drawer-handle"></span><div><h3>${s('留一点空白', 'A little room')}</h3><span>×</span></div><p>${s('把此刻值得记住的想法，放在这里。', 'Keep a thought worth returning to.')}</p><div class="drawer-note">${s('今天，我发现……', 'Today, I noticed…')}</div><span class="drawer-action">${s('保存记录', 'Save note')} ↗</span></div></div>`;
  return `<div class="motion-scene scene-state"><div class="state-tabs"><span>${s('全部', 'All')}</span><span>${s('灵感', 'Ideas')}</span><span>${s('归档', 'Archive')}</span><i data-animate></i></div><div class="state-content"><span>↗</span><h3>${s('好的反馈，恰好被看见。', 'Feedback that feels just right.')}</h3><p>${s('关注内容，让指示器轻轻跟上。', 'Focus on the content. Let the indicator follow.')}</p></div></div>`;
}
function curveChart(side, p) {
  const [x1, y1, x2, y2] = p.easing;
  return `<figure class="curve-figure"><figcaption class="mono">${side} · ${p.duration}ms</figcaption><svg viewBox="0 0 360 230" class="curve-svg" role="img" aria-label="${side} cubic-bezier(${p.easing.join(',')})"><path class="chart-grid" d="M40 30V190H325 M40 110H320 M180 30V190"/><path class="curve-control" d="M40 180L${40 + x1 * 280} ${180 - y1 * 140} M320 40L${40 + x2 * 280} ${180 - y2 * 140}"/><path class="bezier-path" d="M40 180 C${40 + x1 * 280} ${180 - y1 * 140},${40 + x2 * 280} ${180 - y2 * 140},320 40"/><circle data-curve-dot="${side}" r="4" cx="40" cy="180"/><path class="timeline-line" d="M40 214H320"/><circle data-time-dot="${side}" r="3" cx="40" cy="214"/><text x="40" y="204">0</text><text x="305" y="204">1</text></svg><code>cubic-bezier(${p.easing.join(', ')})</code></figure>`;
}
export function motionView(root, c, model) {
  const item = c.data.motion.find(row => row.id === model.current) || c.data.motion[0];
  model.current = item.id;
  const stateKey = `motion:${item.id}`;
  const state = c.sessions[stateKey] ||= { choice: null };
  const goodLeft = leftIsGood(item.id), correctSide = goodLeft ? 'A' : 'B';
  const sides = ['A', 'B'].map((side, i) => ({ side, p: (i === 0 ? goodLeft : !goodLeft) ? item.good : item.bad }));
  root.innerHTML = `${titleBlock(c.t('motionTitle'), c.t('motionIntro'))}<div class="case-tabs">${c.data.motion.map((row, i) => `<button data-case="${row.id}" class="${row.id === item.id ? 'active' : ''}" aria-pressed="${row.id === item.id}">0${i + 1} <span>${esc(c.tr(row.title))}</span></button>`).join('')}</div><div class="work-heading"><div><p class="eyebrow">${esc(c.tr(c.data.i18n.dimensions[item.dimension]))} · ${esc(c.tr(c.data.i18n.media.motion))}</p><h2>${esc(c.tr(item.title))}</h2></div><button class="button" data-replay>${c.t('replay')} ↻</button></div>${matchMedia('(prefers-reduced-motion: reduce)').matches ? `<p class="secondary">${c.t('reducedMotion')}</p>` : ''}<p class="question">${c.t('motionChoose')}</p><div class="comparison motion-comparison">${sides.map(({ side }) => `<button class="art-choice ${state.choice === side ? 'chosen' : ''}" data-choice="${side}" aria-label="${c.t('chooseArtwork')} ${side}" aria-pressed="${state.choice === side}" ${state.choice ? 'disabled' : ''}><span class="art-frame" data-scene="${side}">${scene(item, c)}</span><span class="art-caption"><span class="side-letter">${side}</span><span>${state.choice === side ? c.t('selected') : ''}</span><span>${state.choice && side === correctSide ? c.t('benchmark') : ''}</span></span></button>`).join('')}</div>${state.choice ? `<section class="reveal"><div class="feedback-line"><span class="feedback-word">${c.t(state.choice === correctSide ? 'correct' : 'incorrect')}</span><span>${c.t('curve')}</span></div><blockquote class="motion-insight">${esc(c.tr(item.insight))}</blockquote><div class="curve-comparison">${sides.map(({ side, p }) => curveChart(side, p)).join('')}</div><div class="motion-parameters">${sides.map(({side, p}) => `<div><b class="mono">${side}</b><dl><div><dt>${c.t('duration')}</dt><dd>${p.duration}ms</dd></div><div><dt>${c.t('stagger')}</dt><dd>${p.stagger}ms</dd></div><div><dt>${c.t('displacement')}</dt><dd>${p.translateY}px</dd></div><div><dt>scale</dt><dd>${p.scale} → 1</dd></div></dl></div>`).join('')}</div><div class="export-actions"><button class="button" data-copy>${c.t('copyCSS')}</button>${saveButton(c, item.id)}</div></section>` : ''}`;
  let animations = [], frame = 0, started = performance.now(), running = false;
  const tick = now => {
    const elapsed = now - started;
    for (const { side, p } of sides) {
      const time = Math.min(1, elapsed / p.duration);
      const dot = root.querySelector(`[data-curve-dot="${side}"]`), timeDot = root.querySelector(`[data-time-dot="${side}"]`);
      if (dot) { dot.setAttribute('cx', 40 + time * 280); dot.setAttribute('cy', 180 - bezierAt(time, p.easing) * 140); timeDot.setAttribute('cx', 40 + time * 280); }
    }
    if (elapsed < 1400 && running) frame = requestAnimationFrame(tick);
  };
  const play = () => {
    animations.forEach(animation => animation.cancel()); cancelAnimationFrame(frame);
    started = performance.now(); running = true;
    for (const { side, p } of sides) root.querySelectorAll(`[data-scene="${side}"] [data-animate]`).forEach((node, i) => {
      const frames = item.component === 'state' ? [{ transform: 'translateX(0)' }, { transform: 'translateX(200%)' }] : [{ opacity: 0, transform: `translateY(${p.translateY}px) scale(${p.scale})` }, { opacity: 1, transform: 'translateY(0) scale(1)' }];
      animations.push(node.animate(frames, { duration: p.duration, easing: `cubic-bezier(${p.easing.join(',')})`, delay: i * p.stagger, fill: 'both' }));
    });
    frame = requestAnimationFrame(tick);
  };
  root.querySelectorAll('[data-case]').forEach(button => button.onclick = () => { model.current = button.dataset.case; c.render(); });
  root.querySelectorAll('[data-choice]').forEach(button => button.onclick = () => c.write(() => {
    if (state.choice) return;
    c.store.record({ id: stateKey, caseId: item.id, type: 'motion', dimension: item.dimension, correct: button.dataset.choice === correctSide, reasonCorrect: true });
    state.choice = button.dataset.choice; c.render();
  }));
  root.querySelector('[data-replay]').onclick = play;
  if (state.choice) {
    root.querySelector('[data-copy]').onclick = () => copy(motionCSS(item), c);
    bindSave(root, c, { id: item.id, category: 'motion', title: item.title, content: { zh: item.insight.zh + '\n' + motionCSS(item), en: item.insight.en + '\n' + motionCSS(item) } });
  }
  c.cleanup = () => { running = false; cancelAnimationFrame(frame); animations.forEach(animation => animation.cancel()); };
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) play();
}
