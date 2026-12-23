import { esc, titleBlock, options, saveButton, bindSave, copy } from './ui.js';

export function evaluateClinic(item, values) {
  const diagnostics = item.parameters.map(parameter => {
    const value = values[parameter.id], [min, max] = parameter.target;
    const distance = value < min ? min - value : value > max ? value - max : 0;
    return { id: parameter.id, status: value < min ? 'low' : value > max ? 'high' : 'inRange', penalty: distance / (parameter.max - parameter.min) * 100 };
  });
  return { score: Math.max(0, Math.round(100 - diagnostics.reduce((sum, row) => sum + row.penalty, 0) / diagnostics.length)), diagnostics };
}
export function clinicCSS(item, v) {
  if (item.component === 'ppt') return `.quarterly-report {\n  padding: ${v.padding}px;\n  --heading-ratio: ${v.ratio};\n  --supporting-ink: hsl(60 2% ${v.muted}%);\n}\n.quarterly-report h2 { font-size: calc(16px * ${v.ratio}); }\n.quarterly-report .note { color: var(--supporting-ink); border: ${v.borders ? '0' : '2px solid currentColor'}; }`;
  if (item.component === 'card') return `.metric {\n  padding: ${v.padding}px;\n  font-size: ${v.metric}px;\n  font-weight: ${Math.round(400 + (v.metric - 24) / 40 * 200)};\n}\n.metric-label { color: hsl(60 2% ${v.muted}%); }\n.metric-footer { border-top: ${v.separator === 0 ? '4px solid #141413' : v.separator === 1 ? '1px solid #DDDAD2' : '0'}; margin-top: 24px; }`;
  if (item.component === 'editorial') return `.editorial {\n  max-width: ${v.width}ch;\n  line-height: ${v.lineHeight};\n  color: rgb(${v.ink}, ${v.ink}, ${Math.max(0, v.ink - 2)});\n}\n.editorial p + p { margin-top: ${v.paragraph}px; }`;
  return `.hero {\n  --primary-accent: hsl(18 ${Math.round((100 - v.accent) * 0.7)}% ${v.accent >= 85 ? 9 : 41}%);\n  --secondary-accent: ${v.accent >= 85 ? 'transparent' : 'hsl(255 28% 47%)'};\n  padding-block: ${v.spacing}px;\n}\n.hero h1 { letter-spacing: ${v.tracking}em; }\n.hero .badges { display: ${v.concise ? 'none' : 'flex'}; }\n.hero .primary { background: var(--primary-accent); }\n.hero .secondary { background: var(--secondary-accent); }`;
}
function preview(item, v, c) {
  const s = c.s;
  if (item.component === 'ppt') return `<div class="clinic-canvas clinic-ppt" style="--pad:${v.padding / 8}cqw;--ratio:${v.ratio};--muted:${v.muted}%;--box:${v.borders ? '0' : '2px solid #777'}"><div class="sample-top"><span>${s('季度经营回顾', 'Quarterly business review')}</span><span>04 / 12</span></div><h2>${s('增长来自更长久的信任。', 'Growth comes from lasting trust.')}</h2><div class="clinic-ppt-body"><div><strong>32<span>%</span></strong><p>${s('核心用户增长', 'Core user growth')}</p></div><section>${[s('留存提升 8 个百分点', 'Retention increased by 8 points'),s('推荐贡献 48% 新增', 'Referrals drove 48% of acquisition'),s('减少低效获客投入', 'Reduced low-yield acquisition')].map(text => `<article><b>${text}</b><p>${s('持续聚焦核心使用场景，为用户创造长期价值。', 'Focus on everyday use to create lasting value.')}</p></article>`).join('')}</section></div><small class="sample-foot">${s('以产品价值，换取长期信任。', 'Product value earns lasting trust.')}</small></div>`;
  if (item.component === 'card') return `<div class="clinic-canvas clinic-kpi" style="--pad:${v.padding / 8}cqw;--metric:${v.metric / 8}cqw;--weight:${400 + (v.metric - 24) * 5};--muted:${v.muted}%;--separator:${v.separator === 0 ? '4px solid #141413' : v.separator === 1 ? '1px solid #DDDAD2' : '0'}"><div class="kpi-heading"><b>${s('营收概览', 'Revenue overview')}</b><span>${s('近 30 天', 'Last 30 days')}</span></div><div class="kpi-main"><p>${s('本月总营收', 'Monthly revenue')}</p><strong>128,640<span>CNY</span></strong><div class="kpi-trend">↗ 18.6% <span>${s('较上月', 'vs last month')}</span></div></div><div class="kpi-secondary"><div><p>${s('付费用户', 'Paying users')}</p><b>2,418</b></div><div><p>${s('客单价', 'Avg. order')}</p><b>53.2</b></div><div><p>${s('目标完成', 'Target met')}</p><b>68.2%</b></div></div><div class="kpi-plot" aria-hidden="true">${[38,49,42,55,47,65,60,79,70,86,80,98].map(h => `<i style="height:${h}%"></i>`).join('')}</div></div>`;
  if (item.component === 'editorial') return `<div class="clinic-canvas clinic-editorial"><article style="--measure:${v.width}ch;--leading:${v.lineHeight};--paragraph:${v.paragraph / 8}cqw;--ink:rgb(${v.ink},${v.ink},${Math.max(0,v.ink - 2)})"><p class="editorial-meta">${s('目度阅读室 / 设计随笔', 'MUDU reading room / design notes')}</p><h2>${s('在留白里，重新看见。', 'Seeing again, in the quiet space.')}</h2><p>${s('我们习惯用更多的信息证明自己的努力，却常常忘记，观看也需要停顿。画面中的空白不是尚未完成的地方，而是引导视线的结构。', 'We often fill a page to prove how much work we have done. Yet seeing needs a pause. Empty space is not unfinished; it is the structure that guides the eye through a thought.')}</p><p>${s('好的排版不需要读者意识到它的存在。每一行的长度、每一段的距离、每一次轻微的黑白变化，都在默默决定阅读的速度。', 'Good typography asks for no attention of its own. The length of a line, the distance between paragraphs and a small shift in tone quietly decide the speed at which a story unfolds.')}</p><p>${s('当我们收住装饰，让关系变得清晰，内容才真正拥有自己的声音。下一次创作，试着先留出一片安静，再决定什么值得被放进来。', 'When decoration recedes and relationships become clear, content finds its own voice. Next time you make something, leave a little quiet first. Then decide what deserves to enter it.')}</p></article></div>`;
  const saturation = Math.round((100 - v.accent) * 0.7);
  return `<div class="clinic-canvas clinic-hero" style="--tracking:${v.tracking}em;--spacing:${v.spacing / 8}cqw;--primary:hsl(18 ${saturation}% ${v.accent >= 85 ? 9 : 41}%);--secondary:${v.accent >= 85 ? 'transparent' : 'hsl(255 28% 47%)'}"><div class="sample-top"><b>${s('间集', 'FIELDNOTES')}</b><span>${s('给思考一点空间', 'Space for thought')}</span></div><div class="clinic-hero-content">${!v.concise ? `<div class="sample-badges"><span>${s('智能灵感', 'Smart ideas')}</span><span>${s('全新工作流', 'New workflow')}</span><span>${s('无限可能', 'Endless possibilities')}</span></div>` : ''}<h2>${s('把灵感，\n留给重要的事。', 'Make space\nfor what matters.')}</h2><p>${s('收集零散的想法，让它们自然地连接。', 'Collect fragments. Let the connections emerge.')}</p><div class="clinic-hero-actions"><span>${s('开始记录', 'Start a note')} ↗</span><span>${s('了解更多', 'Learn more')} →</span></div></div><span class="hero-corner">${s('更少干扰，更好思考。', 'Less noise. Better thinking.')}</span></div>`;
}
export function clinicView(root, c, model, dailyItem = null) {
  const item = dailyItem || c.data.clinic.find(row => row.id === model.current) || c.data.clinic[0];
  model.current = item.id;
  const stateKey = `${c.attemptPrefix}:${item.id}`;
  const state = c.sessions[stateKey] ||= { values: Object.fromEntries(item.parameters.map(p => [p.id, p.initial])), submitted: false, expert: false, grid: false };
  if (dailyItem && state.submitted && !c.store.hasRecord(state.submitted)) {
    state.submitted = false;
    state.expert = false;
  }
  const expertValues = Object.fromEntries(item.parameters.map(p => [p.id, Number(((p.target[0] + p.target[1]) / 2).toFixed(3))]));
  // Discrete controls always use a valid option, not a midpoint between options.
  item.parameters.filter(p => p.kind !== 'range').forEach(p => { expertValues[p.id] = p.target[0]; });
  root.innerHTML = `${!dailyItem ? titleBlock(c.t('clinicTitle'), c.t('clinicIntro')) : ''}${!dailyItem ? `<div class="case-tabs">${c.data.clinic.map((row, i) => `<button data-case="${row.id}" class="${row.id === item.id ? 'active' : ''}" aria-pressed="${row.id === item.id}">${String(i + 1).padStart(2, '0')} <span>${esc(c.tr(row.title))}</span></button>`).join('')}</div>` : ''}<section><div class="work-heading"><div><p class="eyebrow">${esc(c.tr(c.data.i18n.dimensions[item.dimension]))} · ${esc(c.tr(c.data.i18n.media[item.medium]))}</p><h2>${esc(c.tr(item.title))}</h2></div></div><div class="clinic-layout"><form class="clinic-controls">${item.parameters.map(p => `<div class="parameter"><label for="param-${p.id}"><span>${esc(c.tr(p.label))}</span><output data-output="${p.id}" class="mono"></output></label>${p.kind === 'toggle' ? `<input id="param-${p.id}" type="checkbox" role="switch" data-param="${p.id}" ${state.values[p.id] ? 'checked' : ''}>` : p.kind === 'select' ? `<select id="param-${p.id}" data-param="${p.id}">${options(p.options, state.values[p.id], c.tr)}</select>` : `<input id="param-${p.id}" type="range" min="${p.min}" max="${p.max}" step="${p.step}" value="${state.values[p.id]}" data-param="${p.id}">`}<div class="parameter-ends mono">${p.kind === 'range' ? `<span>${p.min}${p.unit}</span><span>${p.max}${p.unit}</span>` : ''}</div></div>`).join('')}<button type="submit" class="button ink" data-submit>${c.t('submit')}</button><button type="button" class="text-button" data-reset>${c.t('reset')}</button></form><div class="clinic-preview-area"><div class="preview-toolbar"><span data-version class="eyebrow"></span><label class="inline-check"><input type="checkbox" data-grid ${state.grid ? 'checked' : ''}>${c.t('grid')}</label></div><div class="art-frame clinic-preview" data-preview></div><div class="preview-actions"><button class="button" data-expert ${!state.submitted ? 'hidden' : ''} aria-pressed="${state.expert}"></button><button class="text-button" data-copy>${c.t('copyCSS')}</button></div><section data-diagnostics aria-live="polite"></section></div></div><div class="clinic-bottom">${saveButton(c, item.id)}${dailyItem ? `<button class="text-button" data-advance ${!state.submitted ? 'hidden' : ''}>${c.t('finish')}</button>` : ''}</div></section>`;
  const expert = root.querySelector('[data-expert]');
  const advance = root.querySelector('[data-advance]');
  const draw = () => {
    root.querySelector('[data-preview]').innerHTML = preview(item, state.expert ? expertValues : state.values, c) + (state.grid ? '<div class="guide-grid" aria-hidden="true"><i></i><i></i><i></i></div>' : '');
    root.querySelector('[data-version]').textContent = c.t(state.expert ? 'expertLabel' : 'yourLabel');
    expert.hidden = !state.submitted;
    expert.textContent = c.t(state.expert ? 'yourVersion' : 'expert');
    expert.setAttribute('aria-pressed', state.expert);
    if (advance) advance.hidden = !state.submitted;
    for (const p of item.parameters) root.querySelector(`[data-output="${p.id}"]`).textContent = p.kind === 'toggle' ? c.t(state.values[p.id] ? 'enabled' : 'disabled') : p.kind === 'select' ? c.tr(p.options.find(o => o.value === state.values[p.id]).label) : `${state.values[p.id]}${p.unit}`;
    const result = evaluateClinic(item, state.values);
    root.querySelector('[data-diagnostics]').innerHTML = state.submitted ? `<div class="score-heading"><span class="score-number mono">${result.score}<small> / 100</small></span><span>${c.t('score')}</span></div><dl class="diagnostic-list">${result.diagnostics.map(row => { const p = item.parameters.find(p => p.id === row.id); return `<div><dt>${esc(c.tr(p.label))}<span class="mono">${c.t('target')} ${p.target.join('–')}${p.unit}</span></dt><dd>${row.status === 'inRange' ? '✓ ' + c.t('inRange') : esc(c.tr(p[row.status]))}</dd></div>`; }).join('')}</dl>` : '';
  };
  root.querySelectorAll('[data-case]').forEach(button => button.onclick = () => { model.current = button.dataset.case; c.render(); });
  root.querySelectorAll('[data-param]').forEach(input => input.oninput = () => {
    const value = input.type === 'checkbox' ? Number(input.checked) : Number(input.value);
    state.values = { ...state.values, [input.dataset.param]: value };
    state.submitted = false; state.expert = false;
    draw();
  });
  root.querySelector('[data-grid]').onchange = event => { state.grid = event.target.checked; draw(); };
  expert.onclick = () => { state.expert = !state.expert; draw(); };
  const form = root.querySelector('.clinic-controls');
  form.addEventListener('submit', event => {
    event.preventDefault();
    const values = state.values;
    const result = evaluateClinic(item, values);
    const row = { id: stateKey, caseId: item.id, dimension: item.dimension, type: 'clinic', correct: result.score >= 80, reasonCorrect: true };
    if (dailyItem) row.submissionId = crypto.randomUUID();
    const submit = () => {
      if (dailyItem && c.sessions[stateKey] !== state) return;
      const record = c.store.record(row, { replace: Boolean(dailyItem) });
      // An edit made while waiting for storage remains an unsubmitted draft.
      if (values === state.values) {
        state.submitted = dailyItem ? record : true;
        state.expert = false;
      }
      if (form.isConnected) draw();
      else c.render();
    };
    return dailyItem ? c.updateDaily(submit) : c.write(submit);
  });
  root.querySelector('[data-reset]').onclick = () => { delete c.sessions[stateKey]; c.render(); };
  root.querySelector('[data-copy]').onclick = () => copy(clinicCSS(item, state.values), c);
  const entry = () => ({ id: item.id, category: 'rule', title: item.title, content: { zh: `我的校准参数（${evaluateClinic(item, state.values).score}/100）\n${clinicCSS(item, state.values)}`, en: `My calibrated parameters (${evaluateClinic(item, state.values).score}/100)\n${clinicCSS(item, state.values)}` } });
  bindSave(root, c, entry);
  if (advance) advance.onclick = () => {
    const record = state.submitted;
    if (record) return c.advance(record, () => c.sessions[stateKey] === state && state.submitted === record);
  };
  draw();
}
