import { esc, titleBlock, saveButton, bindSave } from './ui.js';
import { leftIsGood } from './store.js';

export function specimen(component, good, c) {
  const s = c.s;
  const badge = `<span>${s('全新体验', 'All new')}</span><span>${s('智能工作流', 'Smart workflow')}</span><span>${s('即刻创造', 'Create now')}</span>`;
  if (component === 'hero') return `<div class="specimen sample-hero ${good ? 'refined' : 'unrefined'}"><div class="sample-top"><b>${s('间集', 'FIELDNOTES')}</b><span>${s('为创作者而造', 'Made for creators')}</span></div><div class="sample-hero-body">${!good ? `<div class="sample-badges">${badge}</div>` : ''}<p class="sample-kicker">${s('想法，有处安放。', 'A place for your ideas.')}</p><h2>${s('让思考成形。', 'Give thought\na form.')}</h2><p class="sample-description">${s('收集灵感，梳理思路。\n为真正重要的事，留出专注的空间。', 'Collect fragments. Connect ideas.\nMake room for the work that matters.')}</p><div class="sample-actions"><span>${s('开始记录', 'Start a note')} ↗</span>${!good ? `<span>${s('了解更多', 'Learn more')}</span><span>${s('立即订阅', 'Subscribe')}</span>` : ''}</div></div><div class="hero-art" aria-hidden="true"><i></i><i></i><i></i></div><small class="sample-foot">${s('少一点干扰，多一点思考。', 'Less noise. More thought.')}</small></div>`;
  if (component === 'ppt') return `<div class="specimen sample-ppt ${good ? 'refined' : 'unrefined'}"><div class="sample-top"><span>${s('间集 / 季度经营回顾', 'FIELDNOTES / QUARTERLY REVIEW')}</span><span>03</span></div><h2>${s('留存改善，驱动持续增长。', 'Retention drives\nsustainable growth.')}</h2><div class="ppt-grid"><div class="ppt-metric"><strong>32<span>%</span></strong><p>${s('核心用户同比增长', 'Core user growth, YoY')}</p></div><div class="ppt-notes">${[s('01　留存提升 8 个百分点', '01　Retention up 8 points'),s('02　自然推荐成为主要来源', '02　Referrals lead acquisition'),s('03　聚焦高频使用场景', '03　Focus on everyday use')].map((text, i) => `<div><b>${text}</b>${!good ? `<p>${s('持续通过产品优化与用户运营，全面推动业务增长并稳步提高整体效能。', 'Drive business growth through product optimization, operational efficiency and sustained user engagement.')}</p>` : `<span>${['8pt','48%','3'][i]}</span>`}</div>`).join('')}</div></div><small class="sample-foot">${s('以产品价值，换取长期信任。', 'Product value earns lasting trust.')}</small></div>`;
  if (component === 'card') return `<div class="specimen sample-card ${good ? 'refined' : 'unrefined'}"><div class="metric-sheet"><div class="sample-top"><span>${s('本月营收', 'Monthly revenue')}</span><span>↗</span></div><div class="metric-number">128,640<span>CNY</span></div><div class="metric-trend">+18.6% <span>${s('较上月', 'vs last month')}</span></div><div class="mini-bars" aria-hidden="true">${[26,38,32,52,44,63,58,78,70,91,84,100].map(h => `<i style="height:${h}%"></i>`).join('')}</div><div class="metric-bottom"><span>${s('年度目标完成', 'Annual target')}</span><span>68.2%</span></div><small>${s('更新于今日 09:30', 'Updated today at 09:30')}</small></div></div>`;
  return `<div class="specimen sample-poster ${good ? 'refined' : 'unrefined'}"><div class="poster-meta"><span>${s('设计展览 / 2026', 'DESIGN EXHIBITION / 2026')}</span><span>12.16—01.28</span></div><h2>${s('秩序\n之间', 'Between\norders')}</h2><div class="poster-circle" aria-hidden="true"></div><div class="poster-bottom"><b>${s('空间 · 文字 · 关系', 'Space · Type · Relations')}</b><p>${s('目度设计档案馆\n周二至周日 10:00—18:00', 'MUDU Design Archive\nTue—Sun 10:00—18:00')}</p></div></div>`;
}
function redlines(item, c) {
  return `<svg class="redlines" viewBox="0 0 800 600" role="img" aria-label="${c.t('showLines')}">${item.redlines.map(line => `<g><path d="M ${line.x * 8} ${line.y * 6} L ${line.tx * 8} ${line.ty * 6}"/><circle cx="${line.x * 8}" cy="${line.y * 6}" r="3"/><text x="${line.tx * 8}" y="${line.ty * 6 - 9}" text-anchor="${line.tx >= 60 ? 'end' : 'start'}">${esc(c.tr(line.label))}</text></g>`).join('')}</svg>`;
}
export function arenaView(root, c, model, dailyItem = null) {
  const items = c.data.arena;
  const filtered = dailyItem ? [dailyItem] : items.filter(item => (!model.dimension || item.dimension === model.dimension) && (!model.medium || item.medium === model.medium));
  const item = filtered.find(item => item.id === model.current) || filtered[0];
  if (item) model.current = item.id;
  const stateKey = `${c.attemptPrefix}:${item?.id}`;
  const state = c.sessions[stateKey] ||= { lines: true };
  const selection = state.selection;
  const result = c.store.state.records.find(row => row.id === stateKey && row.type === 'arena' && row.caseId === item?.id);
  const revealed = Boolean(result);
  const choice = revealed ? result.choice : selection?.side;
  const goodLeft = item && leftIsGood(item.id);
  const { correct, reasonCorrect } = result ?? {};
  root.innerHTML = `${!dailyItem ? titleBlock(c.t('arenaTitle'), c.t('arenaIntro')) : ''}
    ${!dailyItem ? `<div class="toolbar"><div class="filters"><label>${c.t('dimension')}<select data-dimension><option value="">${c.t('all')}</option>${Object.entries(c.data.i18n.dimensions).map(([id, text]) => `<option value="${id}" ${id === model.dimension ? 'selected' : ''}>${esc(c.tr(text))}</option>`).join('')}</select></label><label>${c.t('medium')}<select data-medium><option value="">${c.t('all')}</option>${Object.entries(c.data.i18n.media).map(([id, text]) => `<option value="${id}" ${id === model.medium ? 'selected' : ''}>${esc(c.tr(text))}</option>`).join('')}</select></label></div><span class="mono">${String(filtered.indexOf(item) + 1).padStart(2, '0')} / ${String(filtered.length).padStart(2, '0')}</span></div><div class="case-tabs" aria-label="${c.t('case')}">${filtered.map((row, i) => `<button data-case="${row.id}" class="${row.id === item?.id ? 'active' : ''}" aria-pressed="${row.id === item?.id}">${String(i + 1).padStart(2, '0')} <span>${esc(c.tr(row.title))}</span></button>`).join('')}</div>` : ''}
    ${item ? `<section class="arena-work" aria-label="${esc(c.tr(item.title))}"><div class="work-heading"><div><p class="eyebrow">${esc(c.tr(c.data.i18n.dimensions[item.dimension]))} <span class="dot-separator">·</span> ${esc(c.tr(c.data.i18n.media[item.medium]))}</p><h2>${esc(c.tr(item.title))}</h2></div><p class="question">${c.t('choose')}</p></div><div class="comparison">${['A', 'B'].map((side, i) => {
      const good = i === 0 ? goodLeft : !goodLeft;
      const variant = good ? 'good' : 'bad';
      const alt = item.kind === 'image' ? c.tr(item.imageAlt[variant]) : '';
      const label = [c.t('chooseArtwork') + ' ' + side, alt].filter(Boolean).join('. ');
      return `<div class="comparison-item"><button class="art-choice ${choice === side ? 'chosen' : ''}" data-choice="${side}" aria-label="${esc(label)}" aria-pressed="${choice === side}" ${revealed ? 'disabled' : ''}><span class="art-frame">${item.kind === 'image' ? `<img src="${item.images[variant]}" alt="${esc(alt)}" width="1200" height="900">` : specimen(item.component, good, c)}${revealed && good && state.lines ? redlines(item, c) : ''}</span><span class="art-caption"><span class="side-letter">${side}</span><span>${choice === side ? `<i class="selected-dot"></i>${c.t('selected')}` : ''}</span><span>${revealed && good ? c.t('benchmark') : ''}</span></span></button></div>`;
    }).join('')}</div>
    ${choice && !revealed ? `<section class="reason-picker"><h3>${c.t('reason')}</h3><div class="reason-options">${item.reasons.map((reason, i) => `<button data-reason="${i}"><span class="mono">0${i + 1}</span>${esc(c.tr(reason))}</button>`).join('')}</div></section>` : ''}
    ${revealed ? `<section class="reveal" aria-live="polite"><div class="feedback-line"><div><span class="feedback-word">${c.t(correct ? 'correct' : 'incorrect')} <span>${correct ? '✓' : '↗'}</span></span><span class="secondary">${c.t(reasonCorrect ? 'reasonCorrect' : 'reasonWrong')}</span></div><button class="text-button" data-lines aria-pressed="${state.lines}">${c.t(state.lines ? 'hideLines' : 'showLines')}</button></div>${!choice ? `<p class="explanation">${c.t('legacyArenaChoice')}</p>` : ''}${correct && !reasonCorrect ? `<p class="blindspot-note">${c.t('blindspot')}</p>` : ''}<p class="diagnosis"><span>${c.t('reasonLabel')}：</span>${esc(c.tr(item.reasons[item.answerReason]))}</p><p class="explanation">${esc(c.tr(item.explanation))}</p><div class="album-strip"><blockquote>${esc(c.tr(item.insight))}</blockquote><div class="vocabulary-tags">${item.tags.map(tag => `<details><summary title="${esc(c.tr(tag.content))}">${esc(c.tr(tag.label))}</summary><p>${esc(c.tr(tag.content))}</p></details>`).join('')}</div><div class="strip-actions">${saveButton(c, item.id)}<button class="text-button" data-next>${c.t(dailyItem ? 'dailyNext' : 'next')}</button></div></div></section>` : ''}</section>` : `<p class="empty">${c.t('emptyCases')}</p>`}`;
  root.querySelectorAll('[data-case]').forEach(button => button.onclick = () => { model.current = button.dataset.case; c.render(); });
  for (const kind of ['dimension', 'medium']) {
    const select = root.querySelector(`[data-${kind}]`);
    if (select) select.onchange = () => { model[kind] = select.value; model.current = null; c.render(); };
  }
  if (!item) return;
  if (!revealed) root.querySelectorAll('[data-choice]').forEach(button => button.onclick = () => {
    if (!button.isConnected) return;
    const side = button.dataset.choice;
    if (state.selection?.side !== side) state.selection = { side };
    c.render();
    root.querySelector('.reason-picker')?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  });
  root.querySelectorAll('[data-reason]').forEach(button => button.onclick = () => {
    if (!button.isConnected) return;
    const submit = () => {
      if (dailyItem && state.selection !== selection) return;
      const reason = Number(button.dataset.reason);
      c.store.record({ id: stateKey, caseId: item.id, dimension: item.dimension, type: 'arena', choice, correct: choice === (goodLeft ? 'A' : 'B'), reasonCorrect: reason === item.answerReason });
      c.render();
    };
    return dailyItem ? c.updateDaily(submit) : c.write(submit);
  });
  if (revealed) {
    root.querySelector('[data-lines]').onclick = () => { state.lines = !state.lines; c.render(); };
    bindSave(root, c, { id: item.id, category: item.kind === 'image' ? 'prompt' : 'rule', title: item.title, content: { zh: `${item.insight.zh}\n${item.tags.map(t => t.label.zh + '：' + t.content.zh).join('\n')}`, en: `${item.insight.en}\n${item.tags.map(t => t.label.en + ': ' + t.content.en).join('\n')}` } });
    root.querySelector('[data-next]').onclick = () => {
      if (dailyItem) return c.advance(result);
      else { model.current = filtered[(filtered.indexOf(item) + 1) % filtered.length].id; c.render(); root.scrollIntoView({ block: 'start' }); }
    };
  }
}
