import { esc, titleBlock, saveButton, bindSave, copy, download } from './ui.js';
import { categories, statistics, generateTaste } from './store.js';
const categoryKeys = { rule: 'catRule', prompt: 'catPrompt', motion: 'catMotion', palette: 'catPalette', personal: 'catPersonal' };
export function paletteCSS(item) {
  return `:root {\n${item.palette.map((color, index) => `  --${['base', 'accent', 'detail'][index]}: ${color.color}; /* ${color.ratio}% */`).join('\n')}\n}`;
}
function classicPreview(item, c, type) {
  return `<div class="classic-composition ${item.theme} ${type}" style="--base:${item.palette[0].color};--accent:${item.palette[1].color};--detail:${item.palette[2].color}"><div class="classic-top"><span>${type === 'slide' ? c.s('目度 / 视觉研究', 'MUDU / VISUAL STUDIES') : c.s('间集', 'FIELDNOTES')}</span><span>${type === 'slide' ? '01—03' : '↗'}</span></div><div class="classic-geometric" aria-hidden="true"><i></i><i></i></div><div class="classic-copy"><h3>${esc(c.tr(type === 'slide' ? item.headline : item.webTitle))}</h3><p>${esc(c.tr(item.subtitle))}</p>${type === 'web' ? `<span class="classic-cta">${c.s('探索系列', 'Explore the collection')} ↗</span>` : ''}</div><div class="classic-bottom">${item.theme === 'swiss' ? '<span>01　02　03</span><span>6 × 8</span>' : `<span>${c.s('比例，先于装饰。', 'Proportion before decoration.')}</span><span>2026</span>`}</div></div>`;
}
function classicView(root, c, model) {
  const item = c.data.classics.find(row => row.id === model.current) || c.data.classics[0];
  root.innerHTML = `<div class="case-tabs">${c.data.classics.map((row, i) => `<button data-case="${row.id}" class="${row.id === item.id ? 'active' : ''}" aria-pressed="${row.id === item.id}">0${i + 1} <span>${esc(c.tr(row.title))}</span></button>`).join('')}</div><div class="work-heading classic-heading"><div><h2>${esc(c.tr(item.title))}</h2><p class="secondary">${esc(c.tr(item.description))}</p></div></div><div class="palette-bar" aria-label="${esc(item.palette.map(p => `${c.tr(p.label)} ${p.ratio}%`).join(', '))}">${item.palette.map(p => `<span style="flex-basis:${p.ratio}%;background:${p.color}"></span>`).join('')}</div><div class="palette-caption">${item.palette.map(p => `<span><i style="background:${p.color}"></i>${esc(c.tr(p.label))}<b class="mono">${p.ratio}%</b><small class="mono">${p.color}</small></span>`).join('')}</div><div class="comparison classic-previews"><figure><figcaption>${c.t('slidePreview')}</figcaption><div class="art-frame">${classicPreview(item, c, 'slide')}</div></figure><figure><figcaption>${c.t('webPreview')}</figcaption><div class="art-frame">${classicPreview(item, c, 'web')}</div></figure></div><div class="classic-prompt"><label for="classic-prompt">${c.t('prompt')}</label><textarea id="classic-prompt" readonly>${esc(c.tr(item.prompt))}</textarea><div class="export-actions"><button class="button" data-prompt>${c.t('copyPrompt')}</button><button class="button" data-palette>${c.t('copyPalette')}</button>${saveButton(c, item.id, 'saveSystem')}</div></div>`;
  root.querySelectorAll('[data-case]').forEach(button => button.onclick = () => { model.current = button.dataset.case; c.render(); });
  root.querySelector('[data-prompt]').onclick = () => copy(c.tr(item.prompt), c);
  root.querySelector('[data-palette]').onclick = () => copy(paletteCSS(item), c);
  bindSave(root, c, { id: item.id, category: 'palette', title: item.title, content: { zh: `${item.description.zh}\n${paletteCSS(item)}\n${item.prompt.zh}`, en: `${item.description.en}\n${paletteCSS(item)}\n${item.prompt.en}` } });
}
function profileChart(stats, c) {
  return `<svg class="profile-chart" viewBox="0 0 640 290" role="img" aria-label="${esc(c.s('四维度命中率校准图', 'Accuracy across four dimensions'))}">${Object.entries(stats).map(([key, stat], i) => `<g transform="translate(0 ${i * 64})"><text x="0" y="24" class="dimension-label">${esc(c.tr(c.data.i18n.dimensions[key]))}</text><path d="M265 20H545" class="bar-track"/>${stat.rate !== null ? `<path d="M265 20H${265 + stat.rate * 2.8}" class="bar-value"/><circle cx="${265 + stat.rate * 2.8}" cy="20" r="3"/>` : ''}<text x="565" y="25" class="chart-number">${stat.rate === null ? '—' : stat.rate + '%'}</text><text x="265" y="46" class="chart-note">${stat.total ? `${stat.correct} / ${stat.total} · ${c.t('blindspots')} ${stat.blindspots}` : c.t('noData')}</text></g>`).join('')}</svg>`;
}
function profileView(root, c, model) {
  const stats = statistics(c.store.state.records), total = c.store.state.records.length;
  const blindspots = Object.values(stats).reduce((sum, row) => sum + row.blindspots, 0);
  const weakest = Object.entries(stats).sort((a, b) => (a[1].rate ?? -1) - (b[1].rate ?? -1))[0][0];
  const all = c.store.state.lexicon, entries = all.filter(entry => !model.category || entry.category === model.category);
  const form = model.form ||= { title: '', content: '', category: 'personal' };
  root.innerHTML = `<div class="profile-overview"><div><p class="eyebrow">${total} ${c.t('attempts')}</p>${profileChart(stats, c)}</div><aside class="blindspot-summary"><span class="big-number mono">${blindspots.toString().padStart(2, '0')}</span><h2>${c.t('blindspots')}</h2><p>${total ? c.t('suggestWeak') + c.tr(c.data.i18n.dimensions[weakest]) + c.s('。', '.') : c.t('suggestStart')}</p><p>${total ? c.t(blindspots ? 'suggestBlind' : 'suggestGood') : ''}</p></aside></div><div class="lexicon-heading"><h2>${c.t('profile')}</h2><span class="mono">${all.length} ${c.t('lexiconCount')}</span></div><div class="export-actions profile-exports"><button class="button ink" data-copy-taste>${c.t('copyTaste')}</button><button class="button" data-taste>${c.t('downloadTaste')}</button><button class="button" data-backup>${c.t('backup')}</button><label class="button file-button" title="${c.t('restoreTitle')}">${c.t('restore')}<input type="file" accept=".json,application/json" data-restore aria-label="${c.t('restoreTitle')}"></label></div><div class="lexicon-filters" role="group" aria-label="${c.t('entryCategory')}"><button data-filter="" class="${!model.category ? 'active' : ''}" aria-pressed="${!model.category}">${c.t('all')}</button>${categories.map(category => `<button data-filter="${category}" class="${category === model.category ? 'active' : ''}" aria-pressed="${category === model.category}">${c.t(categoryKeys[category])}</button>`).join('')}</div><div class="lexicon-entries">${entries.length ? entries.map(entry => `<article class="lexicon-entry"><div><span class="eyebrow">${c.t(categoryKeys[entry.category])}</span><h3>${esc(c.tr(entry.title))}</h3></div><pre>${esc(c.tr(entry.content))}</pre><button class="text-button" data-delete="${esc(entry.id)}" aria-label="${c.t('delete')} ${esc(c.tr(entry.title))}">${c.t('delete')} ×</button></article>`).join('') : `<p class="empty">${c.t('emptyLexicon')}</p>`}</div><details class="add-entry" ${model.formOpen ? 'open' : ''}><summary>${c.t('addEntry')} +</summary><form data-add><div class="form-row"><label>${c.t('entryTitle')}<input name="title" required maxlength="100" value="${esc(form.title)}"></label><label>${c.t('entryCategory')}<select name="category">${categories.map(category => `<option value="${category}" ${form.category === category ? 'selected' : ''}>${c.t(categoryKeys[category])}</option>`).join('')}</select></label></div><label>${c.t('entryContent')}<textarea name="content" required maxlength="20000">${esc(form.content)}</textarea></label><button class="button ink" type="submit">${c.t('add')}</button></form></details>`;
  root.querySelector('[data-copy-taste]').onclick = () => copy(generateTaste(c.store.state, c.lang), c);
  root.querySelector('[data-taste]').onclick = () => { download('TASTE.md', generateTaste(c.store.state, c.lang), 'text/markdown;charset=utf-8'); c.toast(c.t('downloaded')); };
  root.querySelector('[data-backup]').onclick = () => { download('mudu-backup.json', c.store.backup(), 'application/json'); c.toast(c.t('downloaded')); };
  root.querySelector('[data-restore]').onchange = async event => {
    const file = event.target.files[0];
    if (!file) return;
    try {
      const raw = await file.text();
      // Validate before asking for replacement, so invalid files never erase a record.
      const { validateBackup } = await import('./store.js'); validateBackup(JSON.parse(raw));
      if (!confirm(c.t('restoreConfirm'))) { event.target.value = ''; return; }
      await c.write(() => { c.store.restore(raw); c.render(); c.toast(c.t('restored')); });
    } catch (error) { c.toast(error.name === 'QuotaExceededError' || error.name === 'SecurityError' ? c.t('storageError') : c.t('backupError')); event.target.value = ''; }
  };
  root.querySelectorAll('[data-filter]').forEach(button => button.onclick = () => { model.category = button.dataset.filter; c.render(); });
  root.querySelectorAll('[data-delete]').forEach(button => button.onclick = () => c.write(() => { c.store.remove(button.dataset.delete); c.render(); }));
  root.querySelector('.add-entry').ontoggle = event => { model.formOpen = event.target.open; };
  root.querySelectorAll('[data-add] input, [data-add] textarea, [data-add] select').forEach(input => input.oninput = () => {
    model.form = { ...model.form, [input.name]: input.value };
  });
  const pendingForms = model.pendingForms ||= new WeakSet();
  root.querySelector('[data-add]').onsubmit = async event => {
    event.preventDefault();
    if (!event.currentTarget.isConnected) return;
    const draft = model.form;
    if (pendingForms.has(draft)) return;
    const title = draft.title.trim(), content = draft.content.trim();
    if (!title || !content) { c.toast(c.t('required')); return; }
    const entry = { id: `personal-${crypto.randomUUID()}`, category: draft.category, title: { zh: title, en: title }, content: { zh: content, en: content } };
    const roundKey = c.roundKey;
    pendingForms.add(draft);
    try {
      await c.write(() => {
        c.store.save(entry, roundKey);
        if (model.form === draft) model.form = { title: '', content: '', category: 'personal' };
        c.render();
        c.toast(c.t('saved'));
      });
    } finally { pendingForms.delete(draft); }
  };
}
export function lexiconView(root, c, model) {
  const profile = model.tab === 'profile';
  root.innerHTML = `${titleBlock(c.t(profile ? 'profileTitle' : 'lexiconTitle'), c.t(profile ? 'profileIntro' : 'lexiconIntro'))}<div class="subnav"><button data-tab="classics" class="${!profile ? 'active' : ''}" aria-pressed="${!profile}">${c.t('classics')}</button><button data-tab="profile" class="${profile ? 'active' : ''}" aria-pressed="${profile}">${c.t('profile')}</button></div><div data-lexicon-body></div>`;
  root.querySelectorAll('[data-tab]').forEach(button => button.onclick = () => { model.tab = button.dataset.tab; c.render(); });
  (profile ? profileView : classicView)(root.querySelector('[data-lexicon-body]'), c, model);
}
