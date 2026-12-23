import { createStore, dailyPack, localDate } from './store.js';
import { esc, titleBlock } from './ui.js';
import { arenaView } from './arenaView.js';
import { clinicView } from './clinicView.js';
import { motionView } from './motionView.js';
import { lexiconView } from './lexiconView.js';

const main = document.querySelector('#main');
const views = ['daily', 'arena', 'clinic', 'motion', 'lexicon'];
const models = { arena: {}, clinic: {}, motion: {}, lexicon: { tab: 'classics' } };
function viewFromHash(hash = location.hash) {
  const target = hash.slice(1);
  return views.includes(target) ? target : 'daily';
}
let view = viewFromHash();
let dailyAttempt;
let toastTimer;
let context;
function toast(message) {
  const element = document.querySelector('#toast'); element.textContent = message; element.classList.add('visible');
  clearTimeout(toastTimer); toastTimer = setTimeout(() => element.classList.remove('visible'), 3500);
}
function navigate(next, tab) {
  view = next; if (tab) models.lexicon.tab = tab;
  if (location.hash !== `#${next}`) location.hash = next;
  else render();
  window.scrollTo({ top: 0 });
}
function dailyView(root, c) {
  const date = localDate(), day = c.store.day(date), step = day.done.length;
  const pack = dailyPack(date, day.round, c.data.arena, c.data.clinic);
  const attemptPrefix = `daily:${date}:${day.round}`;
  const caseId = step < 3 ? pack.arena[step] : pack.clinic;
  const key = `${attemptPrefix}:${step}:${caseId}`;
  if (dailyAttempt?.key !== key) dailyAttempt = { key, restoreId: c.store.restoreId };
  const attempt = dailyAttempt;
  root.innerHTML = `${titleBlock(c.t('dailyTitle'), c.t('dailyIntro'), `${date.replaceAll('-', '.')} / ${c.t('dailyMeta')}`)}<div class="daily-ritual"><ol class="daily-progress" aria-label="${c.t('progress')}">${[...pack.arena, pack.clinic].map((id, i) => `<li class="${i < step ? 'complete' : i === step ? 'current' : ''}" ${i === step ? 'aria-current="step"' : ''}><span class="step-rule"></span><span class="mono">0${i + 1}</span><span>${c.t(i < 3 ? 'arena' : 'clinic')}</span>${i < step ? '<span>✓</span>' : ''}</li>`).join('')}</ol><button class="text-button" data-shuffle>${c.t('shuffle')} ↻</button></div><div data-daily-body></div>`;
  const body = root.querySelector('[data-daily-body]');
  const updateDaily = action => {
    if (!body.isConnected) return;
    const update = () => {
      const today = localDate();
      if (c.store.sync() || today !== date) render();
      // A favorite can sync a restore without redrawing the old controls.
      if (attempt.restoreId !== c.store.restoreId) {
        if (dailyAttempt === attempt) render();
        return;
      }
      const latest = c.store.day(date);
      if (dailyAttempt === attempt && viewFromHash() === 'daily' && today === date && latest.round === day.round && latest.done.length === step) action();
    };
    return c.write(update);
  };
  const advance = (record, isValid = () => true) => updateDaily(() => {
    if (!record || !isValid()) return;
    const completed = c.store.completeStep(step, date, day.round, record);
    render();
    if (completed) window.scrollTo({ top: 0, behavior: 'smooth' });
  });
  root.querySelector('[data-shuffle]').onclick = () => updateDaily(() => { c.store.nextRound(date); render(); });
  const daily = { ...c, attemptPrefix, advance, updateDaily };
  if (step < 3) arenaView(body, daily, {}, c.data.arena.find(row => row.id === caseId));
  else if (step === 3) clinicView(body, daily, {}, c.data.clinic.find(row => row.id === caseId));
  else {
    const records = c.store.state.records.filter(row => row.type === 'arena' && row.id.startsWith(attemptPrefix + ':'));
    const accuracy = records.length ? Math.round(records.filter(row => row.correct).length / records.length * 100) : 0;
    const blindspots = records.filter(row => row.correct && !row.reasonCorrect).length;
    const saved = c.store.state.lexicon.filter(entry => entry.roundKey === c.roundKey).length;
    body.innerHTML = `<section class="daily-summary"><p class="eyebrow">${c.t('practiceDone')}</p><h2>${c.t('summaryTitle')}</h2><p class="intro">${c.t('summaryIntro')}</p><div class="summary-stats"><div><strong class="mono">${accuracy}<small>%</small></strong><p>${c.t('accuracy')}</p></div><div><strong class="mono">${String(blindspots).padStart(2,'0')}</strong><p>${c.t('blindspots')}</p></div><div><strong class="mono">${String(saved).padStart(2,'0')}</strong><p>${c.t('todaySaved')}</p></div></div><p class="summary-advice">${c.t(blindspots ? 'suggestBlind' : 'suggestGood')}</p><div class="export-actions"><button class="button ink" data-profile>${c.t('goLexicon')}</button><button class="text-button" data-free>${c.t('freePractice')} →</button></div></section>`;
    body.querySelector('[data-profile]').onclick = () => navigate('lexicon', 'profile');
    body.querySelector('[data-free]').onclick = () => navigate('arena');
  }
}
function render() {
  const c = context;
  if (c.restoreId !== c.store.restoreId) {
    c.restoreId = c.store.restoreId;
    c.sessions = {};
    dailyAttempt = undefined;
  }
  c.cleanup?.(); c.cleanup = null;
  c.lang = c.store.state.language;
  c.t = key => c.data.i18n.ui[key][c.lang];
  c.tr = value => value[c.lang];
  c.s = (zh, en) => c.lang === 'zh' ? zh : en;
  c.roundKey = `${localDate()}:${c.store.day().round}`;
  c.attemptPrefix = `free:${c.bootId}`;
  document.documentElement.lang = c.lang === 'zh' ? 'zh-CN' : 'en';
  document.title = c.s('目度 · 审美与设计判断力训练', 'MUDU · Train your design judgment');
  const step = c.store.day().done.length;
  document.querySelector('#site-header').innerHTML = `<a class="brand" href="#daily">${c.t('brand')}</a><nav aria-label="${c.s('主导航', 'Main navigation')}">${views.map(key => `<a href="#${key}" class="${view === key ? 'active' : ''}" ${view === key ? 'aria-current="page"' : ''}>${c.t(key)}</a>`).join('')}</nav><div class="header-tools"><span class="header-progress mono" aria-label="${c.t('progress')}">${String(step).padStart(2, '0')} / 04</span><span class="language-switch"><button data-lang="zh" class="${c.lang === 'zh' ? 'active' : ''}" aria-pressed="${c.lang === 'zh'}">中</button><span>/</span><button data-lang="en" class="${c.lang === 'en' ? 'active' : ''}" aria-pressed="${c.lang === 'en'}">EN</button></span></div>`;
  document.querySelectorAll('[data-lang]').forEach(button => button.onclick = () => c.write(() => { c.store.setLanguage(button.dataset.lang); render(); }));
  document.querySelector('.skip-link').textContent = c.s('跳转到训练', 'Skip to practice');
  const copyrightIssues = 'https://github.com/clawbotai/mudu/issues/new?template=copyright.yml';
  document.querySelector('#site-footer').innerHTML = `
    <span>${c.t('footer')}</span>
    <span>${c.t('localOnly')}</span>
    <span class="mono">© ${new Date().getFullYear()} MUDU</span>
    <p class="copyright-notice">${c.t('imageRights')} <a href="${copyrightIssues}">${c.t('copyrightFeedback')}</a></p>`;
  if (view === 'daily') dailyView(main, c);
  else {
    dailyAttempt = undefined;
    ({ arena: arenaView, clinic: clinicView, motion: motionView, lexicon: lexiconView })[view](main, c, models[view]);
  }
}
window.addEventListener('hashchange', event => {
  if (viewFromHash(new URL(event.newURL).hash) !== 'daily') dailyAttempt = undefined;
  view = viewFromHash();
  if (context) render();
});
function reportStorageError(event, error) {
  if (error?.name === 'QuotaExceededError' || error?.name === 'SecurityError') {
    event.preventDefault();
    toast(context.t('storageError'));
  }
}
window.addEventListener('error', event => reportStorageError(event, event.error));
window.addEventListener('unhandledrejection', event => reportStorageError(event, event.reason));
try {
  const names = ['i18n', 'arena', 'clinic', 'motion', 'classics'];
  const data = Object.fromEntries(await Promise.all(names.map(async name => {
    const response = await fetch(`./data/${name}.json`);
    if (!response.ok) throw new Error(`${name}: ${response.status}`);
    return [name, await response.json()];
  })));
  const store = createStore();
  // Every app write replaces the same localStorage value, including writes outside Daily.
  const write = action => navigator.locks ? navigator.locks.request('mudu.daily', action) : action();
  context = { data, store, write, bootId: crypto.randomUUID(), sessions: {}, render, toast };
  window.addEventListener('storage', event => {
    if (event.storageArea === localStorage && store.sync()) render();
  });
  render();
} catch (error) {
  console.error(error);
  main.innerHTML = `<section class="startup-error"><h1>目度 · MUDU</h1><p>内容或本地记录未能载入。请通过静态 HTTP 服务打开，并检查数据文件与浏览器存储权限。为避免覆盖，原有记录已保留。</p><p>Content or local records could not load. Use a static HTTP server and check data files and browser storage permissions. Existing records have been preserved.</p><pre>${esc(error.message)}</pre></section>`;
}
