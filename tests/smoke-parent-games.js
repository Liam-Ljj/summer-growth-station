const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '..');
const proof = '/tmp/summer-growth-proof.png';
fs.writeFileSync(proof, Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAusB9Y9JY3wAAAAASUVORK5CYII=', 'base64'));
const appSource = fs.readFileSync(path.join(ROOT, 'app.js'), 'utf8');
const wordMap = Object.fromEntries((appSource.match(/const WORD_TRAIN_BANK = `([\s\S]*?)`;/)[1].trim().split('\n')).map(line => line.split('|')).map(([word, hint]) => [hint, word]));
const ketMap = Object.fromEntries((appSource.match(/const KET_WORDS = `([\s\S]*?)`\.trim\(\)/)[1].trim().split('\n')).map(line => line.split('|')).map(([en, zh]) => [zh, en]));
const today = new Date().toLocaleDateString('en-CA');
const wait = page => page.waitForTimeout(380);
const state = async page => page.evaluate(() => JSON.parse(localStorage.getItem('summer-workbench-v2')));
const setState = async (page, patch) => page.evaluate(patch => { const key = 'summer-workbench-v2'; const data = JSON.parse(localStorage.getItem(key)); Object.assign(data, patch); localStorage.setItem(key, JSON.stringify(data)); }, patch);
const confirmOnce = async (page, accept) => page.once('dialog', dialog => accept ? dialog.accept() : dialog.dismiss());

async function answerWord(page, correct) {
  const hint = (await page.locator('#wordTrainPrompt').textContent()).match(/：“(.+)”？/)[1]; const answer = wordMap[hint];
  const buttons = page.locator('#wordTrainOptions button'); const count = await buttons.count();
  for (let i = 0; i < count; i++) if ((await buttons.nth(i).textContent()) === answer === correct) { await buttons.nth(i).click(); await wait(page); return; }
  throw Error('word option not found');
}
async function answerGoose(page, correct) {
  const answer = ketMap[(await page.locator('#gooseTarget').textContent()).trim()]; const buttons = page.locator('#gooseOptions button'); const count = await buttons.count();
  for (let i = 0; i < count; i++) if ((await buttons.nth(i).textContent()) === answer === correct) { await buttons.nth(i).click(); await wait(page); return; }
  throw Error('goose option not found');
}
function solveMath(question) {
  if (question.includes('?/')) return Number(question.match(/^(\d+)\/(\d+) \+ (\d+)\//)[1]) + Number(question.match(/^(\d+)\/(\d+) \+ (\d+)\//)[3]);
  return Function(`return ${question.replace('= ?', '').replace('−', '-').replace('×', '*').replace('÷', '/')}`)();
}
async function answerMath(page, correct) {
  const answer = solveMath((await page.locator('#mathQuestion').textContent()).trim()); await page.locator('#mathAnswer').fill(String(correct ? answer : answer + 1)); await page.locator('#checkMath').click(); await wait(page);
}
async function winEasyMine(page) {
  await page.locator('#mineLevel').selectOption('easy');
  await page.evaluate(() => { const old = Math.random; let index = 0; Math.random = () => index < 5 ? (index++ + .1) / 36 : old(); startMine(); Math.random = old; });
  for (let index = 5; index < 36; index++) await page.locator('.mine-cell').nth(index).click();
}

(async () => {
  const browser = await chromium.launch({ headless: true, executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' });
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true }); const errors = []; page.on('pageerror', error => errors.push(error.message));
  await page.goto('http://127.0.0.1:4174/', { waitUntil: 'networkidle' });
  await page.locator('#newParentCode').fill('1234'); await page.locator('#parentSetupForm button[type="submit"]').click(); await page.locator('#exitParentBtn').click();
  assert.equal(await page.locator('#historyPanel').isVisible(), false); assert.equal(await page.locator('.evidence-photo').count(), 0);
  await page.locator('.task-card').filter({ hasText: '计算训练' }).locator('.task-action').click(); await page.setInputFiles('#albumPhoto', proof); await page.locator('#submitForm button[type="submit"]').click(); await page.locator('#submitDialog').waitFor({ state: 'hidden' });
  assert.equal(await page.locator('.evidence-photo').count(), 0);
  await page.locator('#evidenceParentBtn').click(); await page.locator('#parentCodeInput').fill('0000'); await page.locator('#parentForm button[type="submit"]').click(); assert.match(await page.locator('#parentError').textContent(), /不正确/); assert.equal(await page.locator('#historyPanel').isVisible(), false); console.log('RED: wrong parent code kept evidence hidden.');
  await page.locator('#parentCodeInput').fill('1234'); await page.locator('#parentForm button[type="submit"]').click(); await page.locator('#historyPanel').waitFor({ state: 'visible' }); assert.equal(await page.locator('[data-history-range="today"]').evaluate(el => el.classList.contains('active')), true); assert.equal(await page.locator('.evidence-photo').count(), 1);
  await page.locator('.evidence-photo').click(); await page.locator('#photoDialog').waitFor({ state: 'visible' }); await page.waitForFunction(() => document.querySelector('#fullPhoto').getAttribute('src')?.startsWith('blob:')); await page.locator('#photoDialog [data-close]').click();
  const evidenceId = (await state(page)).evidenceLog[0].id; await confirmOnce(page, true); await page.locator('[data-audit="violation"]').click();
  assert.equal((await state(page)).points, -20);
  await confirmOnce(page, false); await page.locator('[data-audit="reset"]').click(); assert.equal((await state(page)).evidenceLog.length, 1); console.log('RED: cancelled reset kept task and photo.');
  await confirmOnce(page, true); await page.locator('[data-audit="reset"]').click(); await page.waitForTimeout(100); const afterReset = await state(page); assert.equal(afterReset.points, 0); assert.equal(afterReset.evidenceLog.length, 0); assert.equal(Object.keys(afterReset.daily).length, 0); assert.equal(await page.evaluate(id => new Promise((resolve, reject) => { const request = indexedDB.open('summer-workbench-evidence'); request.onsuccess = () => { const get = request.result.transaction('evidence').objectStore('evidence').get(id); get.onsuccess = () => resolve(get.result); get.onerror = () => reject(get.error); }; request.onerror = () => reject(request.error); }), evidenceId), undefined); console.log('GREEN: confirmed reset removed metadata, blob, submission points, and penalty.');
  const past = { id: 'past-proof', taskId: 'calculation', title: '旧打卡', minutes: 20, day: '2020-01-01', at: Date.parse('2020-01-01T08:00:00'), status: 'pending' }; await setState(page, { evidenceLog: [past] }); await page.reload({ waitUntil: 'networkidle' }); await page.locator('#evidenceParentBtn').click(); await page.locator('#parentCodeInput').fill('1234'); await page.locator('#parentForm button[type="submit"]').click(); await page.locator('#historyDate').fill('2020-01-01'); assert.equal(await page.locator('[data-audit="reset"]').count(), 0);
  await answerWord(page, true); assert.equal((await state(page)).gameDaily.word, .5); await answerMath(page, true); assert.equal((await state(page)).gameDaily.math, .5); await answerGoose(page, true); assert.equal((await state(page)).gameDaily.goose, .5);
  await setState(page, { points: 100, gameDaily: { day: today, word: -9.5, math: -9.5, goose: -9.5, mines: 19, wheelSpins: 0 } }); await page.reload({ waitUntil: 'networkidle' });
  await answerWord(page, false); await answerMath(page, false); await answerGoose(page, false); let ledger = (await state(page)).gameDaily; assert.equal(ledger.word, -10); assert.equal(ledger.math, -10); assert.equal(ledger.goose, -10);
  await winEasyMine(page); assert.equal((await state(page)).gameDaily.mines, 20); await winEasyMine(page); assert.equal((await state(page)).gameDaily.mines, 20);
  for (let i = 0; i < 10; i++) await page.locator('#spinWheel').click(); ledger = (await state(page)).gameDaily; assert.equal(ledger.wheelSpins, 10); assert.equal(await page.locator('#spinWheel').isDisabled(), true); console.log('RED: 11th wheel spin disabled after 5 free + 5 paid spins.');
  await setState(page, { points: 0, gameDaily: { day: today, word: 0, math: 0, goose: 0, mines: 0, wheelSpins: 5 } }); await page.reload({ waitUntil: 'networkidle' }); assert.equal(await page.locator('#spinWheel').isDisabled(), true); console.log('RED: paid wheel spin disabled when balance is below 10.');
  assert.deepEqual(errors, []); await page.screenshot({ path: '/tmp/summer-growth-parent-games-mobile.png', fullPage: true }); console.log('Parent visibility/reset, game limits, mine rewards, and 5-free-plus-5-paid wheel smoke test passed.'); await browser.close();
})().catch(error => { console.error(error); process.exit(1); });
