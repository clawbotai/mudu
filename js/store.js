const KEY = 'mudu.v1';
export const dimensions = ['space', 'hierarchy', 'color', 'rhythm'];
export const categories = ['rule', 'prompt', 'motion', 'palette', 'personal'];
export function initialState() {
  return { version: 1, language: 'zh', records: [], lexicon: [], daily: {} };
}
export function localDate(date = new Date()) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}
export function hash(text) {
  let value = 2166136261;
  for (const char of text) value = Math.imul(value ^ char.charCodeAt(0), 16777619);
  return value >>> 0;
}
export function leftIsGood(id) { return hash(id) % 2 === 0; }
export function dailyPack(date, round, arena, clinic) {
  const ordered = [...arena].sort((a, b) => hash(`${date}:${a.id}`) - hash(`${date}:${b.id}`));
  const offset = (round * 3) % ordered.length;
  return { arena: [0, 1, 2].map(i => ordered[(offset + i) % ordered.length].id), clinic: clinic[(hash(date) + round) % clinic.length].id };
}
export function statistics(records) {
  return Object.fromEntries(dimensions.map(dimension => {
    const rows = records.filter(row => row.dimension === dimension);
    const correct = rows.filter(row => row.correct).length;
    return [dimension, { total: rows.length, correct, rate: rows.length ? Math.round(correct / rows.length * 100) : null, blindspots: rows.filter(row => row.correct && row.reasonCorrect === false).length }];
  }));
}
export function validateBackup(value) {
  const fail = () => { throw new Error('Invalid MUDU backup'); };
  const pair = x => x && typeof x.zh === 'string' && typeof x.en === 'string';
  if (!value || value.version !== 1 || !['zh', 'en'].includes(value.language) || !Array.isArray(value.records) || !Array.isArray(value.lexicon) || !value.daily || typeof value.daily !== 'object' || Array.isArray(value.daily)) fail();
  const recordIds = new Set(), entryIds = new Set();
  for (const row of value.records) {
    if (!row || typeof row.id !== 'string' || recordIds.has(row.id) || typeof row.caseId !== 'string' || !dimensions.includes(row.dimension) || !['arena', 'clinic', 'motion'].includes(row.type) || typeof row.correct !== 'boolean' || typeof row.reasonCorrect !== 'boolean' || !/^\d{4}-\d{2}-\d{2}$/.test(row.date) || typeof row.at !== 'string' || !Number.isFinite(Date.parse(row.at))) fail();
    if (row.type === 'arena' && row.choice !== undefined && !['A', 'B'].includes(row.choice)) fail();
    recordIds.add(row.id);
  }
  for (const entry of value.lexicon) {
    if (!entry || typeof entry.id !== 'string' || entryIds.has(entry.id) || !categories.includes(entry.category) || !pair(entry.title) || !pair(entry.content) || typeof entry.date !== 'string' || typeof entry.roundKey !== 'string') fail();
    entryIds.add(entry.id);
  }
  for (const [date, day] of Object.entries(value.daily)) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !day || !Number.isInteger(day.round) || day.round < 0 || !Array.isArray(day.done) || day.done.length > 4 || day.done.some((step, i) => step !== i)) fail();
  }
  return { version: 1, language: value.language, records: value.records, lexicon: value.lexicon, daily: value.daily };
}
export function createStore(storage = globalThis.localStorage) {
  let raw = storage.getItem(KEY);
  let state, restoreId;
  function read(serialized) {
    const value = serialized ? JSON.parse(serialized) : initialState();
    state = validateBackup(value);
    restoreId = typeof value.restoreId === 'string' ? value.restoreId : undefined;
  }
  read(raw);
  function sync() {
    const latest = storage.getItem(KEY);
    if (latest === raw) return false;
    read(latest);
    raw = latest;
    return true;
  }
  function commit(next, nextRestoreId = restoreId) {
    const serialized = JSON.stringify({ ...next, restoreId: nextRestoreId });
    storage.setItem(KEY, serialized);
    raw = serialized;
    state = next;
    restoreId = nextRestoreId;
  }
  return {
    get state() { return state; },
    get restoreId() { return restoreId; },
    sync,
    setLanguage(language) { sync(); commit({ ...state, language }); },
    day(date = localDate()) { return state.daily[date] || { round: 0, done: [] }; },
    nextRound(date = localDate()) { sync(); commit({ ...state, daily: { ...state.daily, [date]: { round: this.day(date).round + 1, done: [] } } }); },
    completeStep(step, date = localDate(), round, expectedRecord) {
      sync();
      const day = this.day(date);
      if (day.done.length !== step || (round !== undefined && day.round !== round)) return false;
      if (expectedRecord && !this.hasRecord(expectedRecord)) return false;
      commit({ ...state, daily: { ...state.daily, [date]: { ...day, done: [...day.done, step] } } });
      return true;
    },
    hasRecord(expected) {
      const saved = state.records.find(row => row.id === expected.id);
      return saved === expected || JSON.stringify(saved) === JSON.stringify(expected);
    },
    record(row, { replace = false } = {}) {
      sync();
      const index = state.records.findIndex(record => record.id === row.id);
      if (index !== -1 && !replace) return;
      const saved = { ...row, date: localDate(), at: new Date().toISOString() };
      const records = [...state.records];
      records[index === -1 ? records.length : index] = saved;
      commit({ ...state, records });
      return saved;
    },
    has(id) { return state.lexicon.some(entry => entry.id === id); },
    save(entry, roundKey = '') {
      sync();
      if (this.has(entry.id)) return false;
      commit({ ...state, lexicon: [...state.lexicon, { ...entry, date: localDate(), roundKey }] });
      return true;
    },
    remove(id) { sync(); commit({ ...state, lexicon: state.lexicon.filter(entry => entry.id !== id) }); },
    backup() { return JSON.stringify(state, null, 2); },
    // A restore starts a new attempt even when the saved date and progress match.
    restore(raw) { commit(validateBackup(JSON.parse(raw)), crypto.randomUUID()); }
  };
}
const names = {
  zh: { space: '空间与构图', hierarchy: '层级与焦点', color: '色彩与质感', rhythm: '节奏与韵律' },
  en: { space: 'Space & composition', hierarchy: 'Hierarchy & focus', color: 'Color & materiality', rhythm: 'Rhythm & cadence' }
};
const markdown = value => String(value).replace(/([\\`*_{}\[\]<>#|])/g, '\\$1');
export function generateTaste(state, language = state.language) {
  const zh = language === 'zh', stats = statistics(state.records);
  const lines = [zh ? '# 我的审美说明书 · 目度' : '# My taste manual · MUDU', '', zh ? '## 偏好基调' : '## Creative direction', '', zh ? '以清晰的层级、充分的负空间、真实的材质与克制的动态建立秩序。以下词条是我主动沉淀的个人偏好，协作时优先遵循，并根据具体媒介调整。' : 'Build order with clear hierarchy, generous negative space, honest materials and restrained motion. The collected entries below are my chosen preferences. Prioritize them in collaboration, adapting to the medium.', '', zh ? '## 我的设计与生图词库' : '## My design and image vocabulary', ''];
  if (!state.lexicon.length) lines.push(zh ? '尚无收藏；先通过训练沉淀可复用的规则。' : 'No entries yet. Practice to collect reusable principles.', '');
  for (const entry of state.lexicon) lines.push(`### ${markdown(entry.title[language])}`, '', ...entry.content[language].split('\n').map(line => markdown(line)), '');
  lines.push(zh ? '## 判断校准' : '## Judgment calibration', '', zh ? '| 维度 | 命中率 | 作答数 | 表达盲区 |' : '| Dimension | Accuracy | Judgments | Expression blind spots |', '| --- | --- | --- | --- |');
  for (const [dimension, stat] of Object.entries(stats)) lines.push(`| ${names[language][dimension]} | ${stat.rate === null ? '—' : stat.rate + '%'} | ${stat.total} | ${stat.blindspots} |`);
  lines.push('', zh ? '## 常犯盲区与避坑清单' : '## Blind spots and guardrails', '');
  const gaps = Object.entries(stats).filter(([, stat]) => stat.blindspots || stat.rate !== null && stat.rate < 75);
  if (!gaps.length) lines.push(zh ? '- 目前没有已记录的明显盲区；未作答不代表已掌握。' : '- No clear blind spot recorded yet. Unanswered dimensions are not evidence of mastery.');
  for (const [dimension, stat] of gaps) lines.push(zh ? `- ${names.zh[dimension]}：命中 ${stat.correct}/${stat.total}，表达盲区 ${stat.blindspots} 次。先明确一个可调参数，再动手验证，避免只说“高级一点”。` : `- ${names.en[dimension]}: ${stat.correct}/${stat.total} aligned judgments, ${stat.blindspots} expression gaps. Name an adjustable parameter and verify it instead of asking for “more premium”.`);
  lines.push('', zh ? '## 协作方式' : '## Collaboration protocol', '', zh ? '先给出设计判断与理由，再产出；保留一个主焦点，用具体的间距、字号、色彩比例、缓动参数解释修改。' : 'State the design judgment and reason before producing work. Keep one primary focus. Explain revisions through spacing, type scale, color proportions and easing parameters.', '');
  return lines.join('\n');
}
