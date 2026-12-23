import assert from 'node:assert/strict';
import { readFile, readdir, stat } from 'node:fs/promises';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
const root = fileURLToPath(new URL('../', import.meta.url));
let passed = 0, failed = 0;
async function check(name, task) {
  try { await task(); passed++; console.log(`通过：${name}`); }
  catch (error) { failed++; console.error(`失败：${name}\n${error.stack}`); }
}
const data = {};
for (const name of ['i18n', 'arena', 'clinic', 'motion', 'classics']) {
  await check(`${name}.json 合法且中英字段完整`, async () => {
    data[name] = JSON.parse(await readFile(path.join(root, 'data', name + '.json'), 'utf8'));
    let pairs = 0;
    function visit(value, trail) {
      if (Array.isArray(value)) return value.forEach((item, i) => visit(item, trail + '.' + i));
      if (!value || typeof value !== 'object') return;
      if ('zh' in value || 'en' in value) {
        assert.deepEqual(Object.keys(value).sort(), ['en', 'zh'], trail);
        assert.equal(typeof value.zh, 'string', trail); assert.ok(value.zh.trim(), trail);
        assert.equal(typeof value.en, 'string', trail); assert.ok(value.en.trim(), trail);
        pairs++;
      } else for (const [key, item] of Object.entries(value)) visit(item, trail + '.' + key);
    }
    visit(data[name], name); assert.ok(pairs > 0);
  });
}
await check('数据总量与标识唯一', () => {
  for (const [name, size] of [['arena',8],['clinic',4],['motion',3],['classics',3]]) {
    assert.equal(data[name].length, size); assert.equal(new Set(data[name].map(x => x.id)).size, size);
  }
  assert.equal(data.arena.filter(x => x.kind === 'image').length, 4);
  assert.equal(data.arena.filter(x => x.kind === 'component').length, 4);
  assert.deepEqual(data.arena.filter(x => x.kind === 'component').map(x => x.component).sort(), ['card','hero','poster','ppt']);
});
await check('四维度与媒介标签有效', () => {
  for (const row of [...data.arena, ...data.clinic, ...data.motion]) {
    assert.ok(data.i18n.dimensions[row.dimension], row.id); assert.ok(data.i18n.media[row.medium], row.id);
  }
});
await check('盲测四项归因、三标签与批注坐标完整', () => {
  for (const row of data.arena) {
    assert.equal(row.reasons.length, 4); assert.equal(row.tags.length, 3);
    assert.ok(Number.isInteger(row.answerReason) && row.answerReason >= 0 && row.answerReason < 4);
    assert.ok(row.insight.zh.length <= 24, row.id);
    assert.ok(row.redlines.length >= 2);
    for (const line of row.redlines) for (const key of ['x','y','tx','ty']) assert.ok(line[key] >= 0 && line[key] <= 100);
  }
});
await check('8 张原图存在、JPEG 完整、4:3 比例且体积合理', async () => {
  let count = 0;
  for (const row of data.arena.filter(row => row.kind === 'image')) for (const quality of ['bad','good']) {
    const relative = row.images[quality]; assert.ok(relative.startsWith('./assets/cases/'));
    assert.ok(relative.endsWith(quality === 'bad' ? '-a.jpg' : '-b.jpg'));
    const file = await readFile(path.join(root, relative));
    assert.ok(file.length >= 10000 && file.length <= 500000, `${relative} 体积异常`);
    assert.equal(file.readUInt16BE(0), 0xffd8); assert.equal(file.readUInt16BE(file.length - 2), 0xffd9);
    let offset = 2, width, height;
    while (offset < file.length) {
      assert.equal(file[offset], 0xff);
      const marker = file[offset + 1], length = file.readUInt16BE(offset + 2);
      if ([0xc0,0xc1,0xc2].includes(marker)) { height = file.readUInt16BE(offset + 5); width = file.readUInt16BE(offset + 7); break; }
      offset += length + 2;
    }
    assert.ok(width >= 800 && height >= 600); assert.ok(Math.abs(width / height - 4 / 3) < .01);
    if (file.length > 250000) console.log(`  保留原图体积：${relative}，${file.length} 字节（按要求不修改）`);
    count++;
  }
  assert.equal(count, 8);
});
await check('诊所控件与专家区间有效', () => {
  for (const row of data.clinic) {
    assert.ok(row.parameters.length >= 3 && row.parameters.length <= 4);
    assert.equal(new Set(row.parameters.map(p => p.id)).size, row.parameters.length);
    for (const p of row.parameters) {
      assert.ok(p.min < p.max); assert.ok(p.step > 0); assert.ok(p.initial >= p.min && p.initial <= p.max);
      assert.ok(p.target[0] >= p.min && p.target[1] <= p.max && p.target[0] <= p.target[1]);
      if (p.kind === 'select') { assert.ok(p.options.some(o => o.value === p.initial)); assert.ok(p.options.some(o => o.value === p.target[0])); }
    }
  }
});
await check('动效曲线参数可用于 CSS', () => {
  for (const row of data.motion) for (const p of [row.good, row.bad]) {
    assert.equal(p.easing.length, 4); assert.ok(p.easing.every(Number.isFinite));
    assert.ok(p.easing[0] >= 0 && p.easing[0] <= 1 && p.easing[2] >= 0 && p.easing[2] <= 1);
    assert.ok(p.duration > 0 && p.stagger >= 0 && p.translateY >= 0);
  }
});
await check('经典色板比例精确合计 100%', () => {
  for (const row of data.classics) { assert.equal(row.palette.length, 3); assert.equal(row.palette.reduce((sum,p) => sum + p.ratio,0),100); for (const p of row.palette) assert.match(p.color,/^#[a-f\d]{6}$/i); }
});
const sources = ['index.html','styles.css',...(await readdir(path.join(root,'js'))).filter(x => x.endsWith('.js')).map(x => 'js/' + x)];
await check('所有模块语法合法', async () => {
  for (const name of sources.filter(x => x.endsWith('.js'))) {
    const result = spawnSync(process.execPath, ['--input-type=module','--check'], { input: await readFile(path.join(root,name),'utf8'), encoding:'utf8' });
    assert.equal(result.status,0, `${name}: ${result.stderr}`);
  }
});
await check('无根绝对资源路径、CDN 或构建依赖', async () => {
  for (const name of sources) {
    const text = await readFile(path.join(root,name),'utf8');
    assert.doesNotMatch(text, /["'`(=]\s*\/(?:assets|js|data|styles\.css)(?:\/|["'`?)])/i, name);
    const resources = name === 'index.html'
      ? text.replace(/^\s*<link rel="canonical" href="https:\/\/[^"\s]+">\s*$/m, '')
      : text;
    assert.doesNotMatch(resources, /(?:src|href)=["']https?:\/\//i, name);
    assert.doesNotMatch(text, /@import\s|fonts\.googleapis|cdn\.|unpkg\.com|https?:\/\/.*\.(?:js|css)/i, name);
  }
  const html = await readFile(path.join(root,'index.html'),'utf8');
  assert.match(html, /type="module" src="\.\/js\/app.js"/); assert.match(html,/href="\.\/styles.css"/);
});
await check('静态界面文案引用均有双语定义', async () => {
  for (const name of sources.filter(x => x.endsWith('.js'))) {
    const text = await readFile(path.join(root,name),'utf8');
    for (const match of text.matchAll(/\bc\.t\(['"]([^'"]+)['"]\)/g)) assert.ok(data.i18n.ui[match[1]], `${name}: ${match[1]}`);
  }
});
const storeSource = await readFile(path.join(root,'js/store.js'),'utf8');
const { initialState, createStore, hash, leftIsGood, dailyPack, statistics, generateTaste, validateBackup, localDate } = await import(`data:text/javascript;base64,${Buffer.from(storeSource).toString('base64')}`);
await check('每日轮换确定性、三题不重复、换组可变', () => {
  for (let day = 1; day <= 31; day++) {
    const date = `2026-12-${String(day).padStart(2,'0')}`;
    const a = dailyPack(date,0,data.arena,data.clinic), b = dailyPack(date,0,data.arena,data.clinic), c = dailyPack(date,1,data.arena,data.clinic);
    assert.deepEqual(a,b); assert.equal(new Set(a.arena).size,3); assert.notDeepEqual(a.arena,c.arena); assert.notEqual(a.clinic,c.clinic);
  }
  assert.equal(localDate(new Date(2026,11,16,23,59)),'2026-12-16');
});
await check('左右映射稳定且两侧都有优胜作品', () => {
  const orders = data.arena.map(row => leftIsGood(row.id));
  assert.ok(orders.includes(true) && orders.includes(false));
  for (const row of data.arena) assert.equal(leftIsGood(row.id),leftIsGood(row.id));
  assert.equal(hash('目度'),hash('目度'));
});
let stored = new Map();
const storage = { getItem: key => stored.get(key) ?? null, setItem: (key,value) => stored.set(key,value) };
const store = createStore(storage);
await check('判断与表达盲区独立统计、重复记录不叠加', () => {
  const base = { caseId:'arena-hero', type:'arena',dimension:'hierarchy',correct:true,reasonCorrect:false };
  store.record({ ...base, id:'test1' }); store.record({ ...base, id:'test1' });
  store.record({ ...base, id:'test2',correct:false,reasonCorrect:true });
  const stats = statistics(store.state.records);
  assert.deepEqual(stats.hierarchy,{ total:2,correct:1,rate:50,blindspots:1 }); assert.equal(stats.color.rate,null);
});
await check('每日四步进度保存、加练重置、阻止跳步', () => {
  store.completeStep(2); assert.equal(store.day().done.length,0);
  for (let i=0;i<4;i++) store.completeStep(i);
  assert.equal(createStore(storage).day().done.length,4);
  store.nextRound(); assert.deepEqual(store.day(),{round:1,done:[]});
});
await check('诊所继续校验同一份成绩，拒绝继续已替换或已恢复的成绩', () => {
  const entries = new Map();
  const shared = { getItem: key => entries.get(key) ?? null, setItem: (key, value) => entries.set(key, value) };
  const first = createStore(shared), other = createStore(shared);
  const date = '2026-12-20';
  for (let step = 0; step < 3; step++) first.completeStep(step, date);
  const beforeClinic = first.backup();
  const row = { id: `daily:${date}:0:clinic-ppt-exec`, caseId: 'clinic-ppt-exec', type: 'clinic', dimension: 'hierarchy', correct: true, reasonCorrect: true };
  const shown = first.record({ ...row, submissionId: 'first' });
  const replacement = other.record({ ...row, submissionId: 'second' }, { replace: true });
  assert.equal(first.completeStep(3, date, 0, shown), false);
  assert.deepEqual(first.state.records, [replacement]);
  other.restore(beforeClinic);
  assert.equal(first.completeStep(3, date, 0, replacement), false);
  assert.deepEqual(first.day(date).done, [0, 1, 2]);
  const current = first.record({ ...row, submissionId: 'third' });
  assert.equal(other.completeStep(3, date, 0, current), true);
  assert.deepEqual(other.day(date).done, [0, 1, 2, 3]);
});
await check('词库收藏去重、删除与语言持久化', () => {
  const entry = { id:'test-entry',category:'rule',title:{zh:'清晰层级',en:'Clear hierarchy'},content:{zh:'标题 40px，正文 15px。',en:'Headline 40px; body 15px.'} };
  assert.equal(store.save(entry),true); assert.equal(store.save(entry),false); assert.equal(store.state.lexicon.length,1);
  store.setLanguage('en'); assert.equal(createStore(storage).state.language,'en');
  store.remove(entry.id); assert.equal(store.state.lexicon.length,0); store.save(entry);
});
await check('JSON 完整备份恢复一致', () => {
  const backup = store.backup(); const other = createStore({getItem:()=>null,setItem:()=>{}}); other.restore(backup);
  assert.deepEqual(other.state,store.state); assert.deepEqual(validateBackup(JSON.parse(backup)),store.state);
});
await check('非法备份不会破坏现有记录', () => {
  const before = store.backup();
  for (const value of [null,{}, {...store.state,version:2},{...store.state,lexicon:[{id:'x'}]},{...store.state,records:[{id:'x'}]},{...store.state,daily:{'2026-12-16':{round:0,done:[3]}}}]) assert.throws(()=>store.restore(JSON.stringify(value)));
  assert.equal(store.backup(),before);
});
await check('存储失败不伪装成功、不覆盖内存状态', () => {
  const broken = createStore({getItem:()=>null,setItem:()=>{throw new Error('full');}});
  assert.throws(()=>broken.setLanguage('en')); assert.equal(broken.state.language,'zh');
});
await check('TASTE.md 中英文均有完整标题、词库、校准与避坑', () => {
  for (const language of ['zh','en']) {
    const markdown = generateTaste(store.state,language);
    assert.ok(markdown.startsWith('# ')); assert.equal((markdown.match(/^## /gm)||[]).length,5);
    assert.match(markdown,/\| --- \| --- \| --- \| --- \|/); assert.ok(markdown.endsWith('\n')); assert.doesNotMatch(markdown,/undefined|\[object Object\]/);
    assert.ok(markdown.includes(language==='zh'?'清晰层级':'Clear hierarchy')); assert.ok(markdown.includes('50%'));
  }
  assert.match(generateTaste(initialState(),'zh'),/尚无收藏/);
  assert.match(generateTaste(initialState(),'en'),/No entries yet/);
});
await check('手动词条导出时安全保留 Markdown 字符', () => {
  const state = initialState(); state.lexicon.push({title:{zh:'<script> # 标题',en:'<script> # heading'},content:{zh:'**文字**\n参数',en:'**text**\nvalues'}});
  const text = generateTaste(state,'zh'); assert.ok(text.includes('\\<script\\>')); assert.ok(text.includes('\\*\\*文字\\*\\*'));
});
const { evaluateClinic, clinicCSS } = await import(pathToFileURL(path.join(root,'js/clinicView.js')));
await check('四诊所专家区间全部 100 分，初始值有逐项诊断', () => {
  for (const item of data.clinic) {
    const expert = Object.fromEntries(item.parameters.map(p=>[p.id,p.target[0]])), initial = Object.fromEntries(item.parameters.map(p=>[p.id,p.initial]));
    assert.equal(evaluateClinic(item,expert).score,100); assert.ok(evaluateClinic(item,initial).score<100);
    assert.ok(evaluateClinic(item,initial).diagnostics.some(x=>x.status!=='inRange')); assert.ok(clinicCSS(item,expert).includes('{'));
    for (const p of item.parameters) { const modified = {...expert,[p.id]:p.initial}; assert.ok(evaluateClinic(item,modified).score<100, p.id); }
  }
});
const { bezierAt, motionCSS } = await import(pathToFileURL(path.join(root,'js/motionView.js')));
await check('缓动进度计算与实际曲线一致、参数可导出', () => {
  for (const time of [0,.1,.5,.9,1]) assert.ok(Math.abs(bezierAt(time,[0,0,1,1])-time)<.00001);
  assert.ok(bezierAt(.5,[.16,1,.3,1])>.9);
  for (const item of data.motion) { assert.ok(motionCSS(item).includes(item.good.duration+'ms')); assert.ok(motionCSS(item).includes(item.good.easing.join(', '))); }
});
console.log(`\n校验结果：${passed} 项通过，${failed} 项失败。`);
process.exitCode = failed ? 1 : 0;
