// Optional browser acceptance suite. Uses an already installed Playwright and browser.
// node tests/browser.mjs /absolute/path/to/playwright-core/index.mjs /path/to/chromium
import assert from 'node:assert/strict';
import http from 'node:http';
import { readFile, mkdir, rm } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
const root = fileURLToPath(new URL('../', import.meta.url));
const work = path.join(root,'tests/.browser-work');
await mkdir(work,{recursive:true}); process.env.TMPDIR = work;
const { chromium } = await (process.argv[2] ? import(pathToFileURL(process.argv[2])) : import('playwright'));
const data = Object.fromEntries(await Promise.all(['arena','clinic','motion','classics'].map(async name => [name,JSON.parse(await readFile(path.join(root,'data',name+'.json'),'utf8'))])));
const { dailyPack, initialState, leftIsGood, validateBackup } = await import('../js/store.js');
let passed=0, failed=0, browser;
const errors=[], external=[];
async function check(name, task) { try { await task(); passed++; console.log('通过：'+name); } catch(error) { failed++; console.error('失败：'+name+'\n'+error.stack); } }
const server = http.createServer(async (request,response) => {
  const pathname = decodeURIComponent(new URL(request.url,'http://local').pathname);
  if (!pathname.startsWith('/apps/mudu/')) { response.writeHead(404).end(); return; }
  const target = path.resolve(root,pathname.slice('/apps/mudu/'.length)||'index.html');
  if (!target.startsWith(root)) { response.writeHead(403).end(); return; }
  try { const content=await readFile(target); response.writeHead(200,{'Content-Type':({'.html':'text/html','.css':'text/css','.js':'text/javascript','.json':'application/json','.jpg':'image/jpeg'})[path.extname(target)]||'application/octet-stream','Cache-Control':'no-store'}).end(content); }
  catch { response.writeHead(404).end(); }
});
try {
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const origin = `http://127.0.0.1:${server.address().port}`, url = origin+'/apps/mudu/';
  browser = await chromium.launch({headless:true,...(process.argv[3]?{executablePath:process.argv[3]}:{}),downloadsPath:path.join(work,'downloads'),args:['--no-sandbox','--disable-breakpad']});
  const context = await browser.newContext({viewport:{width:1440,height:900},permissions:['clipboard-read','clipboard-write'],acceptDownloads:true});
  await context.route('**/*', route=> { if(new URL(route.request().url()).origin===origin) route.continue(); else { external.push(route.request().url()); route.abort(); } });
  const page=await context.newPage();
  page.on('pageerror',error=>errors.push(error.message)); page.on('console',message=>{if(message.type()==='error') errors.push(message.text());});
  page.on('response',response=>{if(response.status()>=400) errors.push(response.url()+' '+response.status());});
  const go = async view => { await page.goto(url+'#'+view); await page.locator('h1').waitFor(); await page.waitForFunction(() => document.querySelector('#site-header nav a.active')?.getAttribute('href') === location.hash); };
  const lang = async value => {
    await page.locator(`[data-lang="${value}"]`).click();
    await page.waitForFunction(expected => document.documentElement.lang === expected, value === 'zh' ? 'zh-CN' : 'en');
  };
  const clickAndWaitForWrite = async selector => {
    await page.locator(selector).first().click();
    await page.evaluate(() => navigator.locks?.request('mudu.daily', () => {}));
  };
  const overflow = async () => {
    const result=await page.evaluate(()=>({document:document.documentElement.scrollWidth,viewport:innerWidth,main:document.querySelector('main').scrollWidth,mainWidth:document.querySelector('main').clientWidth}));
    assert.ok(result.document<=result.viewport,JSON.stringify(result)); assert.ok(result.main<=result.mainWidth+1,JSON.stringify(result));
    const links = await page.locator('#site-header nav a').evaluateAll(nodes=>nodes.map(node=>{const r=node.getBoundingClientRect();return {x:r.x,right:r.right,y:r.y,bottom:r.bottom};}));
    for(let i=1;i<links.length;i++) assert.ok(links[i].x>=links[i-1].right-1,'导航文字重叠');
  };
  for(const width of [1440,390]) for(const language of ['zh','en']) for(const view of ['daily','arena','clinic','motion','lexicon']) await check(`${width}px / ${language} / ${view} 子路径渲染与无横向溢出`,async()=>{
    await page.setViewportSize({width,height:width===1440?900:844}); await go(view); await lang(language); await overflow();
    assert.equal(await page.locator('h1').count(),1);
    if(view==='daily'&&language==='zh'&&process.env.MUDU_TEST_SKIP_SCREENSHOTS!=='1') await page.screenshot({path:path.join(root,`tests/.preview-${width}.png`),fullPage:true});
  });
  await page.setViewportSize({width:1440,height:900}); await go('arena'); await lang('zh');
  for(const item of data.arena) await check(`盲测完整交互：${item.id}`,async()=>{
    await page.locator(`[data-case="${item.id}"]`).click();
    assert.equal(await page.locator('[data-reason]').count(),0); assert.equal(await page.locator('.redlines').count(),0);
    await page.locator(`[data-choice="${leftIsGood(item.id)?'A':'B'}"]`).click(); assert.equal(await page.locator('[data-reason]').count(),4);
    await clickAndWaitForWrite(`[data-reason="${item.id==='arena-barragan'?(item.answerReason+1)%4:item.answerReason}"]`);
    assert.equal(await page.locator('.redlines').count(),1); assert.match(await page.locator('.feedback-word').innerText(),/判断一致/);
    if(item.id==='arena-barragan') assert.equal(await page.locator('.blindspot-note').count(),1);
    await page.locator('[data-lines]').click(); assert.equal(await page.locator('.redlines').count(),0);
    await clickAndWaitForWrite('[data-save]'); assert.equal(await page.locator('[data-save]').isDisabled(),true);
    if(item.kind==='component') assert.equal(await page.locator('.specimen').count(),2);
  });
  await check('盲测维度与媒介筛选',async()=>{
    await page.locator('[data-dimension]').selectOption('color'); assert.equal(await page.locator('[data-case]').count(),2);
    await page.locator('[data-medium]').selectOption('ui'); assert.equal(await page.locator('[data-case]').count(),0); assert.equal(await page.locator('.empty').count(),1);
  });
  await go('clinic');
  for(const item of data.clinic) await check(`诊所调参与专家对照：${item.id}`,async()=>{
    await page.locator(`[data-case="${item.id}"]`).click();
    for(const p of item.parameters) {
      const control=page.locator(`[data-param="${p.id}"]`),before=await page.locator('[data-preview]').innerHTML();
      if(p.kind==='toggle') await control.setChecked(Boolean(p.target[0]));
      else if(p.kind==='select') await control.selectOption(String(p.target[0]));
      else await control.evaluate((node,value)=>{node.value=value;node.dispatchEvent(new Event('input',{bubbles:true}));},p.target[0]);
      assert.notEqual(await page.locator('[data-preview]').innerHTML(),before,p.id+' 未驱动画面');
    }
    await clickAndWaitForWrite('[data-submit]'); assert.match(await page.locator('.score-number').innerText(),/^100/); assert.equal(await page.locator('.diagnostic-list>div').count(),item.parameters.length);
    const before=await page.locator('[data-preview]').innerHTML(); await page.locator('[data-expert]').click(); assert.notEqual(await page.locator('[data-preview]').innerHTML(),before);
    await page.locator('[data-grid]').check(); assert.equal(await page.locator('.guide-grid').count(),1);
    await page.locator('[data-copy]').click(); assert.ok((await page.evaluate(()=>navigator.clipboard.readText())).includes('{'));
    await clickAndWaitForWrite('[data-save]'); assert.equal(await page.locator('[data-save]').isDisabled(),true);
  });
  await go('motion');
  for(const item of data.motion) await check(`实时动效、曲线与参数：${item.id}`,async()=>{
    await page.locator(`[data-case="${item.id}"]`).click(); await page.locator('[data-replay]').click();
    assert.ok(await page.locator('[data-animate]').first().evaluate(node=>node.getAnimations().length>0));
    await clickAndWaitForWrite(`[data-choice="${leftIsGood(item.id)?'A':'B'}"]`); assert.equal(await page.locator('.curve-svg').count(),2);
    await page.locator('[data-replay]').click(); await page.waitForTimeout(75);
    assert.ok(Number(await page.locator('[data-time-dot]').first().getAttribute('cx'))>40);
    await page.locator('[data-copy]').click(); assert.ok((await page.evaluate(()=>navigator.clipboard.readText())).includes(item.good.duration+'ms'));
    await page.locator('[data-save]').click();
  });
  await go('lexicon');
  for(const item of data.classics) await check(`经典三端转译与复制：${item.id}`,async()=>{
    await page.locator(`[data-case="${item.id}"]`).click(); assert.equal(await page.locator('.classic-composition').count(),2);
    await page.locator('[data-prompt]').click(); assert.equal(await page.evaluate(()=>navigator.clipboard.readText()),item.prompt.zh);
    await page.locator('[data-palette]').click(); assert.ok((await page.evaluate(()=>navigator.clipboard.readText())).includes('--base:'));
    await page.locator('[data-save]').click();
  });
  await check('档案四维图、表达盲区、词条新增与删除、分类',async()=>{
    await page.locator('[data-tab="profile"]').click(); assert.equal(await page.locator('.profile-chart').count(),1); assert.match(await page.locator('.big-number').innerText(),/01/);
    await page.locator('.add-entry summary').click(); await page.locator('[name="title"]').fill('我的 <标记>'); await page.locator('[name="content"]').fill('留白 48px；不要 <img src=x onerror=alert(1)>');
    await clickAndWaitForWrite('[data-add] button[type="submit"]'); await page.locator('[data-filter="personal"]').click();
    assert.equal(await page.locator('.lexicon-entry').count(),1); assert.equal(await page.locator('.lexicon-entry img').count(),0);
    await clickAndWaitForWrite('[data-delete]'); assert.equal(await page.locator('.lexicon-entry').count(),0); await page.locator('[data-filter=""]').click();
  });
  let backup;
  await check('TASTE.md 中英复制下载、JSON 备份下载',async()=>{
    await page.locator('[data-copy-taste]').click(); assert.match(await page.evaluate(()=>navigator.clipboard.readText()),/^# 我的审美说明书/);
    await lang('en'); await page.locator('[data-copy-taste]').click(); assert.match(await page.evaluate(()=>navigator.clipboard.readText()),/^# My taste manual/);
    const filePromise=page.waitForEvent('download'); await page.locator('[data-taste]').click(); const file=await filePromise; assert.equal(file.suggestedFilename(),'TASTE.md'); assert.ok((await readFile(await file.path(),'utf8')).startsWith('# My taste manual'));
    const backupPromise=page.waitForEvent('download'); await page.locator('[data-backup]').click(); const backupFile=await backupPromise; backup=await readFile(await backupFile.path(),'utf8'); assert.equal(JSON.parse(backup).version,1);
    await lang('zh');
  });
  await check('非法恢复不丢数据、正常恢复完整还原',async()=>{
    const before=await page.evaluate(()=>localStorage.getItem('mudu.v1'));
    await page.locator('[data-restore]').setInputFiles({name:'bad.json',mimeType:'application/json',buffer:Buffer.from('{"version":9}')}); await page.waitForFunction(()=>document.querySelector('#toast').textContent.includes('备份格式无效'));
    assert.equal(await page.evaluate(()=>localStorage.getItem('mudu.v1')),before);
    await clickAndWaitForWrite('[data-delete]'); const removed=JSON.parse(await page.evaluate(()=>localStorage.getItem('mudu.v1'))).lexicon.length;
    page.once('dialog',dialog=>dialog.accept()); await page.locator('[data-restore]').setInputFiles({name:'mudu-backup.json',mimeType:'application/json',buffer:Buffer.from(backup)});
    await page.waitForFunction(()=>document.querySelector('#toast').textContent.includes('restored')||document.querySelector('#toast').textContent.includes('已恢复'));
    assert.equal(JSON.parse(await page.evaluate(()=>localStorage.getItem('mudu.v1'))).lexicon.length,removed+1);
    await lang('zh');
  });
  await check('移动端完整每日四步、小结、刷新持久化与换组',async()=>{
    await page.setViewportSize({width:390,height:844}); await go('daily');
    for(let i=0;i<3;i++) { await page.locator('[data-choice="A"]').click(); await page.locator('[data-reason="0"]').click(); await clickAndWaitForWrite('[data-next]'); }
    assert.equal(await page.locator('[data-submit]').count(),1); await page.locator('[data-submit]').click(); await clickAndWaitForWrite('[data-advance]');
    assert.equal(await page.locator('.summary-stats>div').count(),3); assert.equal(await page.locator('.daily-progress li.complete').count(),4); await overflow();
    await page.reload(); await page.locator('.summary-stats').waitFor(); assert.match(await page.locator('.header-progress').innerText(),/04 \/ 04/);
    await clickAndWaitForWrite('[data-shuffle]'); assert.equal(await page.locator('.daily-progress li.complete').count(),0); assert.equal(await page.locator('[data-choice]').count(),2);
  });
  const date = '2026-12-20';
  const practiceTime = new Date(`${date}T12:00:00+08:00`);
  const readPractice = page => page.evaluate(() => JSON.parse(localStorage.getItem('mudu.v1')));
  const getPack = round => {
    const pack = dailyPack(date, round, data.arena, data.clinic);
    return { arena: pack.arena.map(id => data.arena.find(item => item.id === id)), clinic: data.clinic.find(item => item.id === pack.clinic) };
  };
  const openPractice = async context => {
    const page = await context.newPage();
    page.on('pageerror', error => errors.push(error.message));
    await page.clock.setFixedTime(practiceTime);
    await page.goto(url);
    return page;
  };
  const withPractice = async (options, run) => {
    const context = await browser.newContext({ timezoneId: 'Asia/Shanghai', ...options });
    try {
      await context.route('**/*', route => {
        if (new URL(route.request().url()).origin === origin) return route.continue();
        external.push(route.request().url());
        return route.abort();
      });
      await run(await openPractice(context), context);
    } finally { await context.close(); }
  };
  const answerSide = (item, correct) => leftIsGood(item.id) === correct ? 'A' : 'B';
  const assertStep = async (page, step, item) => {
    await page.locator('.header-progress').filter({ hasText: `0${step} / 04` }).waitFor({ timeout: 5000 });
    if (item) await page.getByRole('heading', { name: item.title.zh, exact: true }).waitFor();
  };
  const waitForQueuedWrites = (page, count) => page.waitForFunction(async count => (
    await navigator.locks.query()
  ).pending.filter(lock => lock.name === 'mudu.daily').length === count, count, { timeout: 5000 });
  const holdWrites = page => page.evaluate(() => new Promise(acquired => {
    navigator.locks.request('mudu.daily', () => new Promise(release => {
      window.releaseDailyLock = release;
      acquired();
    }));
  }));
  const releaseWrites = page => page.evaluate(() => window.releaseDailyLock());
  const setClinicValues = async (page, clinic, chooseValue) => {
    for (const p of clinic.parameters) {
      const control = page.locator(`[data-param="${p.id}"]`), value = chooseValue(p);
      if (p.kind === 'toggle') await control.setChecked(Boolean(value));
      else if (p.kind === 'select') await control.selectOption(String(value));
      else await control.evaluate((node, value) => {
        node.value = value;
        node.dispatchEvent(new Event('input', { bubbles: true }));
      }, value);
    }
  };
  const legacyAtStep = (step, round = 0, records = step) => ({
    ...initialState(),
    records: getPack(round).arena.slice(0, records).map(item => ({
      id: `daily:${date}:${round}:${item.id}`, caseId: item.id, dimension: item.dimension,
      type: 'arena', correct: true, reasonCorrect: false, date, at: practiceTime.toISOString()
    })),
    daily: { [date]: { round, done: Array.from({ length: step }, (_, i) => i) } }
  });
  const seedPractice = async (page, state) => {
    await page.locator('[data-choice]').first().waitFor();
    await page.evaluate(state => localStorage.setItem('mudu.v1', JSON.stringify(state)), state);
    await page.reload();
  };
  const restorePractice = async (page, state) => {
    await page.goto(url + '#lexicon');
    await page.locator('[data-tab="profile"]').click();
    let buffer;
    if (state) buffer = Buffer.from(JSON.stringify(state));
    else {
      const download = page.waitForEvent('download');
      await page.locator('[data-backup]').click();
      const file = await download;
      buffer = await readFile(await file.path());
    }
    page.once('dialog', dialog => dialog.accept());
    await page.locator('[data-restore]').setInputFiles({ name: 'practice.json', mimeType: 'application/json', buffer });
  };
  await check('语言先入队，重绘后归因仍只保存一次并刷新恢复英文反馈', () => withPractice({}, async page => {
    const [first] = getPack(0).arena;
    const side = answerSide(first, true);
    await page.locator(`[data-choice="${side}"]`).click();
    await holdWrites(page);
    await page.locator('[data-lang="en"]').click();
    await waitForQueuedWrites(page, 1);
    await page.locator(`[data-reason="${first.answerReason}"]`).evaluate(button => {
      button.click();
      window.pendingReason = button.onclick();
    });
    await waitForQueuedWrites(page, 3);
    await page.locator(`[data-choice="${side}"]`).click();
    await releaseWrites(page);
    await page.evaluate(() => window.pendingReason);
    assert.equal(await page.locator('html').getAttribute('lang'), 'en');
    const feedback = await page.locator('.feedback-line > div').innerText({ timeout: 5000 });
    assert.match(feedback, /Judgment aligned[\s\S]*Diagnosis aligned/);
    const saved = await readPractice(page);
    assert.deepEqual(saved.records.map(row => [row.caseId, row.choice, row.correct, row.reasonCorrect]), [[first.id, side, true, true]]);
    await page.reload();
    await page.getByRole('heading', { name: first.title.en, exact: true }).waitFor();
    assert.equal(await page.locator('.feedback-line > div').innerText(), feedback);
    assert.deepEqual(await readPractice(page), saved);
  }));
  await check('同一词条排队期间重复提交只保存一次，后续编辑留在草稿', () => withPractice({}, async page => {
    await page.goto(url + '#lexicon');
    await page.locator('[data-tab="profile"]').click();
    await page.locator('.add-entry summary').click();
    await page.locator('[name="title"]').fill('原始草稿');
    await page.locator('[name="content"]').fill('原始内容');
    await holdWrites(page);
    await page.locator('[data-add] button[type="submit"]').click();
    await page.locator('[data-add]').evaluate(form => { form.requestSubmit(); form.requestSubmit(); });
    await waitForQueuedWrites(page, 1);
    await page.locator('[name="title"]').fill('继续编辑');
    await page.locator('[name="content"]').fill('新草稿内容');
    await releaseWrites(page);
    await page.locator('.lexicon-entry h3').filter({ hasText: '原始草稿' }).waitFor();
    const saved = await readPractice(page);
    assert.deepEqual(saved.lexicon.map(entry => [entry.title.zh, entry.content.zh]), [['原始草稿', '原始内容']]);
    assert.equal(await page.locator('[name="title"]').inputValue(), '继续编辑');
    assert.equal(await page.locator('[name="content"]').inputValue(), '新草稿内容');
    await page.locator('[data-add] button[type="submit"]').click();
    await page.locator('.lexicon-entry h3').filter({ hasText: '继续编辑' }).waitFor();
    assert.equal(await page.locator('[name="title"]').inputValue(), '');
    assert.equal((await readPractice(page)).lexicon.length, 2);
  }));
  await check('改选再选回、离开再返回、换组和跨日都使旧归因失效', () => withPractice({}, async page => {
    const [first] = getPack(0).arena;
    const select = correct => page.locator(`[data-choice="${answerSide(first, correct)}"]`).click();
    const queueReason = () => page.locator(`[data-reason="${first.answerReason}"]`).evaluate(button => {
      window.pendingReason = button.onclick();
    });
    const finishReason = async () => {
      await releaseWrites(page);
      await page.evaluate(() => window.pendingReason);
      assert.deepEqual((await readPractice(page))?.records ?? [], []);
    };
    await select(true);
    await holdWrites(page);
    await queueReason();
    await select(false);
    await select(true);
    await finishReason();

    await holdWrites(page);
    await queueReason();
    await page.locator('nav a[href="#arena"]').click();
    await page.locator('nav a[href="#arena"][aria-current="page"]').waitFor();
    await page.locator('nav a[href="#daily"]').click();
    await page.locator('nav a[href="#daily"][aria-current="page"]').waitFor();
    await finishReason();

    await holdWrites(page);
    await page.locator('[data-shuffle]').click();
    await queueReason();
    await finishReason();
    assert.deepEqual((await readPractice(page)).daily[date], { round: 1, done: [] });
    await assertStep(page, 0, getPack(1).arena[0]);

    await page.locator('[data-choice="A"]').click();
    await holdWrites(page);
    await queueReason();
    await page.clock.setFixedTime(new Date('2026-12-21T12:00:00+08:00'));
    await finishReason();
    await page.locator('.page-heading .eyebrow').filter({ hasText: '2026.12.21' }).waitFor();
  }));
  await check('另一标签恢复同日同题的原样档案也会使排队归因失效', () => withPractice({}, async (page, context) => {
    const before = legacyAtStep(0), [first] = getPack(0).arena;
    await seedPractice(page, before);
    await page.locator(`[data-choice="${answerSide(first, true)}"]`).click();
    const other = await openPractice(context);
    await holdWrites(page);
    await restorePractice(other, before);
    await waitForQueuedWrites(page, 1);
    await page.locator(`[data-reason="${first.answerReason}"]`).evaluate(button => { window.pendingReason = button.onclick(); });
    await waitForQueuedWrites(page, 2);
    await releaseWrites(page);
    await page.evaluate(() => window.pendingReason);
    const saved = await readPractice(page);
    assert.equal(typeof saved.restoreId, 'string');
    assert.deepEqual(validateBackup(saved), before);
    await assertStep(page, 0, first);
    assert.equal(await page.locator('[data-reason]').count(), 0);
  }));
  await check('同一成绩恢复后先收藏，旧继续失效，重绘后的继续只推进一步', () => withPractice({}, async (page, context) => {
    const [first, second] = getPack(0).arena;
    // Keep Web Locks active, but deliver the restore notification only after Continue.
    await page.addInitScript(() => {
      function hold(event) {
        if (event.key !== 'mudu.v1') return;
        event.stopImmediatePropagation();
        window.removeEventListener('storage', hold);
        window.heldRestore = event;
      }
      window.addEventListener('storage', hold);
    });
    await page.reload();
    await page.locator(`[data-choice="${answerSide(first, true)}"]`).click();
    await page.locator(`[data-reason="${first.answerReason}"]`).click();
    await page.locator('.reveal').waitFor();
    const oldNext = await page.locator('[data-next]').elementHandle();
    const before = await readPractice(page);
    assert.equal(before.records.length, 1);
    assert.deepEqual(before.lexicon, []);

    const other = await openPractice(context);
    await restorePractice(other);
    await other.locator('#toast').filter({ hasText: '已恢复' }).waitFor();
    await page.waitForFunction(() => window.heldRestore);
    const restored = await readPractice(page);
    assert.equal(typeof restored.restoreId, 'string');
    assert.deepEqual(validateBackup(restored), before);

    await page.locator('[data-save]').click();
    await page.locator('[data-save]:disabled').waitFor();
    const saved = await readPractice(page);
    assert.deepEqual(saved.lexicon.map(entry => entry.id), [first.id]);
    assert.deepEqual(saved.records, before.records);
    assert.equal(saved.restoreId, restored.restoreId);
    assert.equal(await oldNext.evaluate(button => button.isConnected), true);
    await oldNext.click();
    await page.evaluate(() => navigator.locks.request('mudu.daily', () => {}));
    assert.deepEqual(await readPractice(page), saved);
    await assertStep(page, 0, first);
    assert.equal(await oldNext.evaluate(button => button.isConnected), false);
    await page.evaluate(() => window.dispatchEvent(window.heldRestore));
    await page.locator('[data-next]').evaluate(button => { button.click(); return button.onclick(); });
    await assertStep(page, 1, second);
    assert.deepEqual(await readPractice(page), { ...saved, daily: { [date]: { round: 0, done: [0] } } });
  }));
  await check('揭晓后继续前刷新，恢复首次反馈且只保留一条成绩', () => withPractice({ viewport: { width: 1440, height: 900 } }, async (page, context) => {
    const [first, second] = getPack(0).arena;
    const stale = await openPractice(context);
    await stale.locator(`[data-choice="${answerSide(first, false)}"]`).click();
    await stale.locator('[data-reason]').first().evaluate(button => {
      window.submitStaleReason = () => button.onclick();
    });
    const side = answerSide(first, true);
    await page.locator(`[data-choice="${side}"]`).click();
    // Queue both answers before either tab can save or receive a storage event.
    await holdWrites(page);
    await page.locator(`[data-reason="${first.answerReason}"]`).evaluate(button => button.click());
    await waitForQueuedWrites(page, 1);
    await stale.locator(`[data-reason="${(first.answerReason + 1) % first.reasons.length}"]`).evaluate(button => button.click());
    await waitForQueuedWrites(page, 2);
    await releaseWrites(page);
    const feedback = await page.locator('.feedback-line > div').innerText();
    assert.match(feedback, /判断一致/);
    assert.match(feedback, /归因准确/);
    const saved = await readPractice(page);
    assert.equal(saved.records.length, 1);
    assert.deepEqual(saved.records.map(({ caseId, choice, correct, reasonCorrect }) => ({ caseId, choice, correct, reasonCorrect })), [
      { caseId: first.id, choice: side, correct: true, reasonCorrect: true }
    ]);

    await stale.locator('.reveal').waitFor({ timeout: 5000 });
    await stale.evaluate(() => window.submitStaleReason());
    assert.equal(await stale.locator('.feedback-line > div').innerText(), feedback);
    await page.reload();
    await assertStep(page, 0, first);
    await page.locator('.reveal').waitFor({ timeout: 5000 });
    assert.equal(await page.locator('.feedback-line > div').innerText(), feedback);
    assert.equal(await page.locator(`[data-choice="${side}"]`).getAttribute('aria-pressed'), 'true');
    assert.equal(await page.locator('[data-choice]:disabled').count(), 2);
    assert.equal(await page.locator('[data-reason]').count(), 0);
    assert.deepEqual(await readPractice(page), saved);
    await page.locator('[data-next]').click();
    await assertStep(page, 1, second);
    assert.deepEqual((await readPractice(page)).records, saved.records);
  }));
  await check('继续后刷新保持第二题，重复继续只推进一步，四步小结按首次成绩统计', () => withPractice({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }, async page => {
    const { arena, clinic } = getPack(0);
    for (const [i, item] of arena.entries()) {
      await assertStep(page, i, item);
      assert.equal(await page.locator('.reveal').count(), 0);
      await page.locator(`[data-choice="${answerSide(item, i !== 1)}"]`).tap();
      await page.locator(`[data-reason="${i === 2 ? item.answerReason : (item.answerReason + 1) % item.reasons.length}"]`).tap();
      if (i === 0) {
        await page.locator('[data-save]').tap();
        await page.locator('[data-next]').evaluate(button => { button.click(); button.onclick(); });
        await assertStep(page, 1, arena[1]);
        assert.deepEqual((await readPractice(page)).daily[date].done, [0]);
        await page.reload();
        await assertStep(page, 1, arena[1]);
        const state = await readPractice(page);
        assert.deepEqual(state.daily[date].done, [0]);
        assert.equal(state.records.length, 1);
      } else await page.locator('[data-next]').tap();
    }
    await assertStep(page, 3, clinic);
    await setClinicValues(page, clinic, p => p.target[0]);
    await page.locator('[data-submit]').tap();
    assert.match(await page.locator('.score-number').innerText(), /^100/);
    await page.locator('[data-advance]').tap();
    await assertStep(page, 4);
    const completed = await readPractice(page);
    assert.deepEqual(completed.daily[date].done, [0, 1, 2, 3]);
    assert.deepEqual(completed.records.map(row => [row.caseId, row.correct, row.reasonCorrect]), [
      [arena[0].id, true, false], [arena[1].id, false, false], [arena[2].id, true, true], [clinic.id, true, true]
    ]);
    assert.deepEqual(await page.locator('.summary-stats strong').allTextContents(), ['67%', '01', '01']);
    await page.reload();
    await assertStep(page, 4);
    assert.deepEqual(await page.locator('.summary-stats strong').allTextContents(), ['67%', '01', '01']);
    assert.deepEqual(await readPractice(page), completed);
  }));
  await check('旧记录恢复结果和继续入口，保留既有进度且不补写作答选项', () => withPractice({}, async page => {
    const round = 2, { arena } = getPack(round);
    const legacy = legacyAtStep(1, round, 2);
    await page.addInitScript(() => Object.defineProperty(navigator, 'locks', { value: undefined }));
    await seedPractice(page, legacy);
    await assertStep(page, 1, arena[1]);
    assert.match(await page.locator('.feedback-line > div').innerText(), /判断一致[\s\S]*归因仍需校准/);
    assert.equal(await page.locator('.blindspot-note').count(), 1);
    assert.equal(await page.locator('[data-choice][aria-pressed="true"]').count(), 0);
    assert.equal(await page.locator('[data-choice]:disabled').count(), 2);
    assert.equal(await page.locator('[data-reason]').count(), 0);
    assert.equal(await page.getByText('旧记录只保存了判断和归因结果。').count(), 1);
    assert.deepEqual(await readPractice(page), legacy);
    await page.locator('[data-next]').click();
    await assertStep(page, 2, arena[2]);
    const state = await readPractice(page);
    assert.deepEqual(state.daily[date], { round, done: [0, 1] });
    assert.deepEqual(state.records, legacy.records);
  }));
  await check('诊所锁等待期间编辑不会改变已提交快照或让旧继续生效', () => withPractice({}, async page => {
    const { clinic } = getPack(0);
    const target = p => p.target[0];
    const offTarget = p => p.target[0] - p.min > p.max - p.target[1] ? p.min : p.max;
    await seedPractice(page, legacyAtStep(3));
    await assertStep(page, 3, clinic);
    await setClinicValues(page, clinic, target);
    await holdWrites(page);
    await page.locator('[data-submit]').click();
    await waitForQueuedWrites(page, 1);
    await setClinicValues(page, clinic, offTarget);
    await releaseWrites(page);
    await page.evaluate(() => navigator.locks.request('mudu.daily', () => {}));
    assert.deepEqual((await readPractice(page)).records.filter(row => row.type === 'clinic').map(row => row.correct), [true]);
    assert.equal(await page.locator('.score-number').count(), 0);
    assert.equal(await page.locator('[data-advance]').isVisible(), false);

    await page.locator('[data-submit]').click();
    const score = parseInt(await page.locator('.score-number').innerText(), 10);
    assert.ok(score < 80);
    const submitted = await readPractice(page);
    assert.deepEqual(submitted.records.filter(row => row.type === 'clinic').map(row => row.correct), [false]);
    await holdWrites(page);
    await page.locator('[data-advance]').evaluate(button => { window.pendingClinic = button.onclick(); });
    await waitForQueuedWrites(page, 1);
    await setClinicValues(page, clinic, target);
    assert.equal(await page.locator('[data-advance]').isVisible(), false);
    await releaseWrites(page);
    await page.evaluate(() => window.pendingClinic);
    await assertStep(page, 3, clinic);
    assert.deepEqual(await readPractice(page), submitted);
    await page.locator('[data-submit]').click();
    assert.match(await page.locator('.score-number').innerText(), /^100/);
    await page.locator('[data-advance]').click();
    await assertStep(page, 4);
    assert.deepEqual((await readPractice(page)).records.filter(row => row.type === 'clinic').map(row => row.correct), [true]);
  }));
  await check('另一标签页从档案恢复未作答诊所时，旧揭晓和排队继续一起失效', () => withPractice({}, async (page, context) => {
    const { clinic } = getPack(0), before = legacyAtStep(3);
    await seedPractice(page, before);
    await setClinicValues(page, clinic, p => p.target[0]);
    await page.locator('[data-submit]').click();
    await page.locator('.score-number').waitFor();
    const other = await openPractice(context);
    await holdWrites(page);
    await restorePractice(other, before);
    await waitForQueuedWrites(page, 1);
    await page.locator('[data-advance]').evaluate(button => { window.pendingClinic = button.onclick(); });
    await waitForQueuedWrites(page, 2);
    await releaseWrites(page);
    await other.locator('#toast').filter({ hasText: '已恢复' }).waitFor();
    await page.evaluate(() => window.pendingClinic);
    await assertStep(page, 3, clinic);
    await page.locator('[data-advance]').waitFor({ state: 'hidden' });
    assert.equal(await page.locator('.score-number').count(), 0);
    assert.equal(await page.locator('[data-expert]').isVisible(), false);
    assert.equal(await page.locator('[data-advance]').isVisible(), false);
    assert.deepEqual(validateBackup(await readPractice(page)), before);
  }));
  await check('不同标签页的每日作答、语言、自由练习和收藏共用存储锁', () => withPractice({}, async (page, context) => {
    const language = await openPractice(context), free = await openPractice(context), lexicon = await openPractice(context);
    const [first] = getPack(0).arena;
    await free.goto(url + '#arena');
    await lexicon.goto(url + '#lexicon');
    await page.locator(`[data-choice="${answerSide(first, true)}"]`).click();
    await free.locator('[data-choice="A"]').click();
    await holdWrites(page);
    await page.locator(`[data-reason="${first.answerReason}"]`).evaluate(button => button.click());
    await waitForQueuedWrites(page, 1);
    await language.locator('[data-lang="en"]').evaluate(button => button.click());
    await waitForQueuedWrites(page, 2);
    await free.locator('[data-reason]').first().evaluate(button => button.click());
    await waitForQueuedWrites(page, 3);
    await lexicon.locator('[data-save]').evaluate(button => button.click());
    await waitForQueuedWrites(page, 4);
    assert.equal(await readPractice(page), null);
    await releaseWrites(page);
    await page.waitForFunction(() => {
      const state = JSON.parse(localStorage.getItem('mudu.v1'));
      return state?.records.length === 2 && state.lexicon.length === 1;
    }, null, { timeout: 5000 });
    const saved = await readPractice(page);
    assert.equal(saved.language, 'en');
    assert.equal(saved.records[0].id, `daily:${date}:0:${first.id}`);
    assert.equal(saved.records[0].correct, true);
    assert.match(saved.records[1].id, /^free:/);
    assert.equal(saved.lexicon[0].category, 'palette');
  }));
  await check('无 Web Locks 时读取另一标签已恢复的数据再判断旧继续', () => withPractice({}, async (page, context) => {
    const { clinic } = getPack(0), before = legacyAtStep(3);
    await context.addInitScript(() => Object.defineProperty(navigator, 'locks', { value: undefined }));
    // Let the stale tab attempt Continue before processing any storage notification.
    await page.addInitScript(() => window.addEventListener('storage', event => event.stopImmediatePropagation()));
    await seedPractice(page, before);
    await page.locator('[data-submit]').click();
    await page.locator('.score-number').waitFor();
    const other = await openPractice(context);
    await restorePractice(other, before);
    await other.locator('#toast').filter({ hasText: '已恢复' }).waitFor();
    assert.equal(await page.locator('[data-advance]').isVisible(), true);
    await page.locator('[data-advance]').click();
    await assertStep(page, 3, clinic);
    assert.equal(await page.locator('[data-advance]').isVisible(), false);
    assert.deepEqual(validateBackup(await readPractice(page)), before);
  }));
  await check('减少动态效果偏好与手动教学重播',async()=>{
    await page.emulateMedia({reducedMotion:'reduce'}); await go('motion');
    assert.equal(await page.locator('[data-animate]').first().evaluate(node=>node.getAnimations().length),0);
    await page.locator('[data-replay]').click(); assert.ok(await page.locator('[data-animate]').first().evaluate(node=>node.getAnimations().length)>0);
  });
  await check('中英文页脚展示图片许可范围和版权反馈入口', async () => {
    await page.setViewportSize({ width: 390, height: 844 });
    await go('daily');
    const notice = page.locator('.copyright-notice');
    for (const [language, wording] of [['zh', /原创案例插画采用 MIT.*版权及许可声明/], ['en', /original case illustrations are licensed under MIT.*copyright and license notices/]]) {
      await lang(language);
      assert.ok(await notice.isVisible());
      assert.match(await notice.innerText(), wording);
      assert.equal(await notice.getByRole('link').getAttribute('href'), 'https://github.com/clawbotai/mudu/issues/new?template=copyright.yml');
      assert.ok(await notice.evaluate(node => node.scrollWidth <= node.clientWidth));
    }
  });
  await check('全程无页面错误、控制台错误、404 或外部网络请求',()=>{assert.deepEqual(errors,[]);assert.deepEqual(external,[]);});
} finally {
  if(browser) await browser.close(); await new Promise(resolve=>server.close(resolve)); await rm(work,{recursive:true,force:true});
}
console.log(`\n浏览器验收：${passed} 项通过，${failed} 项失败。`); process.exitCode=failed?1:0;
