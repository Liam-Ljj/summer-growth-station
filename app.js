const V2_KEY = 'summer-workbench-v2';
const V1_KEY = 'summer-workbench-v1';
const $ = (selector) => document.querySelector(selector);
const localDay = () => new Date().toLocaleDateString('en-CA');
let todayKey = localDay();
let parentActive = false;
let activeTask = null;
let previewUrl = '';

const DEFAULT_REWARDS = [
  ['🎮', '蛋仔派对加时 10 分钟', 150], ['🕹️', '蛋仔派对加时 30 分钟', 350],
  ['📺', '看电视 20 分钟', 300], ['🍦', '吃一次冰淇淋', 450],
  ['🍿', '买一次零食', 450], ['🔴', '玩弹珠一次', 500],
  ['🎬', '看一场电影', 900], ['🍢', '吃一次烧烤', 1200]
].map(([icon, title, cost], index) => ({ id: `reward-${index}`, icon, title, cost }));
const POEMS = [['《山行》', '朗读 3 遍，背诵并默写 1 遍。'], ['《小池》', '背诵全诗，圈出最喜欢的一句。'], ['《江雪》', '朗读有节奏，背给家人听。'], ['《绝句》', '背诵并说说诗里看到了什么。']];
const SCIENCE = ['观察今天的云，画下它的样子并写一句发现。', '用绿豆做发芽观察，记录今天的变化。', '比较阴凉和阳光下冰块融化的速度。', '观察一天里影子的长短变化。'];

function taskList() {
  const day = new Date().getDay();
  const poem = POEMS[day % POEMS.length];
  const language = day === 0 ? ['语文复习日', '复习本周看图写话或阅读理解，整理一处进步。', 20] : ([1, 3, 5].includes(day) ? ['看图写话', '观察图片的时间、地点、人物和心情，写 200 字左右。', 25] : ['阅读理解', '通读文章，圈画关键词，用完整句回答问题。', 20]);
  const maths = [
    ['数学应用题', '完成 2–3 道应用题，用三色笔标已知、问题和隐藏信息。'],
    ['数学思维题', '完成 1 道鸡兔同笼、行程或盈亏题，写清解题过程。'],
    ['生活中的数学', '任选购物找零、测量面积或一周气温统计，留下计算过程。'],
    ['趣味数学', '完成一轮 24 点、数独或数学谜题，再讲给家长听。']
  ][day % 4];
  return [
    { id: 'poem', icon: '📖', category: '语文', title: `古诗背诵 ${poem[0]}`, detail: poem[1], min: 10 },
    { id: 'writing', icon: '✍️', category: '语文', title: '五上同步练字', detail: '字帖 2–3 页，坐姿端正，书写工整。', min: 20 },
    { id: 'language', icon: '📝', category: '语文', title: language[0], detail: language[1], min: language[2] },
    { id: 'calculation', icon: '➗', category: '数学', title: '计算训练', detail: '口算＋笔算 20 分钟，掐时间完成并订正。', min: 20 },
    { id: 'maths', icon: '✦', category: '数学', title: maths[0], detail: `${maths[1]} 费曼挑战：用自己的话说出为什么这样做。`, min: 25 },
    { id: 'english', icon: 'Aa', category: '英语', title: '每日英语', detail: '背 5–10 个单词，课文跟读，再听力训练 15 分钟。', min: 30 },
    { id: 'sport', icon: '🏃', category: '运动', title: '每日运动', detail: '跳绳 20 分钟＋傍晚散步 30 分钟以上。', min: 50 },
    { id: 'reading', icon: '📚', category: '阅读', title: '深度阅读与绘本', detail: '精读批注、摘抄好词好句；晚间共读绘本。', min: 40, reading: true },
    { id: 'science', icon: '🔎', category: '科普', title: '每日一科普', detail: SCIENCE[day % SCIENCE.length], min: 10 },
    { id: 'chore', icon: '🧹', category: '家务', title: '今日家务任选一项', detail: '洗碗 / 整理玩具 / 洗衣服 / 拖地，完成后拍照。', min: 10 }
  ];
}

function blankState() {
  return { version: 2, points: 0, activeDay: todayKey, streak: 1, daily: {}, dailyBonus: 0, evidenceLog: [], activity: [], claims: [], rewards: DEFAULT_REWARDS, parentCode: '', legacyTasks: [] };
}
function loadState() {
  try {
    const saved = JSON.parse(localStorage.getItem(V2_KEY));
    if (saved?.version === 2) return { ...blankState(), ...saved, rewards: saved.rewards?.length ? saved.rewards : DEFAULT_REWARDS };
    const old = JSON.parse(localStorage.getItem(V1_KEY));
    if (old) {
      const migrated = blankState();
      migrated.points = Number(old.points) || 0;
      migrated.legacyTasks = old.customTasks || [];
      migrated.claims = (old.history || []).map((item, index) => ({ id: `legacy-${index}`, title: item.title || '旧版兑换', icon: item.icon || '🎁', cost: Number(item.cost) || 0, date: item.date || '旧版记录', status: 'legacy' }));
      migrated.activity.unshift({ type: 'migration', text: '已保留旧版积分、任务与兑换记录', at: Date.now() });
      return migrated;
    }
  } catch { /* Invalid old data starts a new local ledger. */ }
  return blankState();
}
let state = loadState();
function save() { localStorage.setItem(V2_KEY, JSON.stringify(state)); }
function refreshDay() {
  todayKey = localDay();
  if (state.activeDay === todayKey) return;
  const yesterday = new Date(Date.now() - 86400000).toLocaleDateString('en-CA');
  state.streak = state.activeDay === yesterday ? state.streak + 1 : 1;
  state.activeDay = todayKey; state.daily = {}; state.dailyBonus = 0; save();
}

let dbPromise;
function evidenceDB() {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve, reject) => {
    const request = indexedDB.open('summer-workbench-evidence', 1);
    request.onupgradeneeded = () => request.result.createObjectStore('evidence', { keyPath: 'id' });
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
  return dbPromise;
}
async function saveEvidence(record) {
  const db = await evidenceDB();
  await new Promise((resolve, reject) => { const tx = db.transaction('evidence', 'readwrite'); tx.objectStore('evidence').put(record); tx.oncomplete = resolve; tx.onerror = () => reject(tx.error); });
}
async function getEvidence(id) {
  const db = await evidenceDB();
  return new Promise((resolve, reject) => { const request = db.transaction('evidence').objectStore('evidence').get(id); request.onsuccess = () => resolve(request.result); request.onerror = () => reject(request.error); });
}

function validToday() { return Object.values(state.daily).filter(item => item.status !== 'violation'); }
function bonusFor(count) { if (count === 10) return 30; if (count === 9) return 20; if (count === 8) return 10; if (count === 7) return 5; return 0; }
function syncBonus() {
  const next = bonusFor(validToday().length); const difference = next - state.dailyBonus;
  if (!difference) return;
  state.points += difference; state.dailyBonus = next;
  state.activity.unshift({ type: 'bonus', text: difference > 0 ? `今日达成档位奖励 +${difference}` : `完成率变动，档位奖励 ${difference}`, at: Date.now() });
}
function formatDate() { $('#dateText').textContent = new Date().toLocaleDateString('zh-CN', { month: 'long', day: 'numeric', weekday: 'long' }); }
function statusText(item) { return item.status === 'violation' ? '已标违规' : item.status === 'checked' ? '家长已查看' : '待抽查'; }

function renderTasks() {
  const root = $('#taskGrid'); root.textContent = '';
  taskList().forEach(task => {
    const submission = state.daily[task.id];
    const card = document.createElement('article'); card.className = `task-card${submission ? ' done' : ''}${submission?.status === 'violation' ? ' violation' : ''}`;
    const label = submission ? (submission.status === 'violation' ? '查看凭证' : '已提交') : '拍照打卡';
    card.innerHTML = `<span class="task-icon">${task.icon}</span><div class="task-copy"><div class="task-meta"><span>${task.category}</span><span>至少 ${task.min} 分钟</span></div><h3>${task.title}</h3><p>${task.detail}</p></div><button class="task-action">${label}</button>`;
    card.querySelector('.task-action').addEventListener('click', () => submission ? document.getElementById('evidence').scrollIntoView({ behavior: 'smooth' }) : openSubmit(task));
    root.append(card);
  });
}
function renderStats() {
  const done = validToday(); const minutes = done.reduce((sum, item) => sum + item.minutes, 0); const rate = done.length * 10;
  $('#pointsValue').textContent = state.points; $('#walletValue').textContent = state.points;
  $('#doneCount').textContent = `${done.length}/10`; $('#minutesCount').textContent = minutes; $('#rateCount').textContent = `${rate}%`;
  $('#progressText').textContent = done.length ? `今天已点亮 ${done.length} 张成长卡，继续保持！` : '拍下真实凭证，点亮第一张成长卡吧。';
  $('#pointsProgress').style.width = `${rate}%`;
  $('#pointsHint').textContent = rate < 60 ? `再完成 ${6 - done.length} 项，达成 60% 基础目标` : `今日完成率 ${rate}%${state.dailyBonus ? `，已得档位奖励 +${state.dailyBonus}` : '，再多完成一项有额外奖励'}`;
  const tier = rate < 60 ? '完成 6 项（60%）即可达成今日基础目标。' : `已达 ${rate}%：${state.dailyBonus ? `档位奖励 +${state.dailyBonus} 分已计入。` : '继续挑战 70% 档位奖励！'}`;
  $('#tierBanner').textContent = `今日完成率 ${rate}% · ${tier} 70% +5｜80% +10｜90% +20｜100% +30`;
}
function renderEvidence() {
  const root = $('#evidenceList'); root.textContent = '';
  const items = [...state.evidenceLog].sort((a, b) => b.at - a.at);
  if (!items.length) { root.innerHTML = '<div class="parent-hint">还没有凭证。完成任务后，照片会自动保存在这里。</div>'; return; }
  items.forEach(item => {
    const node = document.createElement('article'); node.className = 'evidence-item'; node.dataset.evidenceId = item.id;
    node.innerHTML = `<img alt="${item.title} 凭证"/><div class="evidence-copy"><span class="status ${item.status === 'violation' ? 'violation' : ''}">${statusText(item)}</span><h3>${item.title}</h3><p>${item.dateLabel} · ${item.minutes} 分钟${item.reading ? ` · 第 ${item.pageStart}–${item.pageEnd} 页` : ''}</p><p>${new Date(item.at).toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' })}</p></div>`;
    if (parentActive) {
      const actions = document.createElement('div'); actions.className = 'audit-actions';
      if (item.status === 'violation') actions.innerHTML = '<button data-audit="undo">撤销处罚 +30</button>';
      else actions.innerHTML = '<button data-audit="check">标记已查看</button><button class="bad" data-audit="violation">虚假凭证 -30</button>';
      actions.addEventListener('click', event => { const action = event.target.dataset.audit; if (action) audit(item.id, action); }); node.querySelector('.evidence-copy').append(actions);
    }
    root.append(node);
    getEvidence(item.id).then(record => { const image = node.querySelector('img'); if (record?.blob) image.src = URL.createObjectURL(record.blob); else image.alt = '本机照片已丢失'; }).catch(() => { node.querySelector('img').alt = '无法读取本机照片'; });
  });
  $('#parentHint').classList.toggle('parent-active', parentActive);
  $('#parentHint').textContent = parentActive ? '家长模式已开启：可标记真实凭证或处罚虚假凭证。处罚每笔只能执行一次。' : '提交后自动得分，照片会留在此处等待抽查。';
}
function audit(id, action) {
  const item = state.evidenceLog.find(record => record.id === id); if (!item) return;
  if (action === 'violation' && confirm(`确认“${item.title}”是虚假凭证吗？将额外扣 30 分。`)) { item.status = 'violation'; if (state.daily[item.taskId]) state.daily[item.taskId].status = 'violation'; state.points -= 30; state.activity.unshift({ type: 'penalty', text: `${item.title} 虚假凭证 -30`, at: Date.now() }); syncBonus(); save(); render(); }
  if (action === 'undo' && confirm(`撤销“${item.title}”的处罚并返还 30 分吗？`)) { item.status = 'checked'; if (state.daily[item.taskId]) state.daily[item.taskId].status = 'checked'; state.points += 30; state.activity.unshift({ type: 'undo', text: `${item.title} 撤销处罚 +30`, at: Date.now() }); syncBonus(); save(); render(); }
  if (action === 'check') { item.status = 'checked'; if (state.daily[item.taskId]) state.daily[item.taskId].status = 'checked'; save(); render(); }
}

function renderRewards() {
  const root = $('#rewardList'); root.textContent = '';
  state.rewards.forEach(reward => {
    const node = document.createElement('article'); node.className = 'reward-card';
    node.innerHTML = `<span class="reward-icon">${reward.icon || '🎁'}</span><h3>${reward.title}</h3><p>${reward.cost} 成长积分</p><button class="redeem-btn" ${state.points < reward.cost ? 'disabled' : ''}>申请兑换</button>`;
    node.querySelector('button').addEventListener('click', () => claimReward(reward)); root.append(node);
  });
  const history = $('#rewardHistory'); history.textContent = '';
  if (!state.claims.length) history.innerHTML = '<li>攒够积分后，就可以申请喜欢的奖励。</li>';
  else state.claims.slice(0, 8).forEach(claim => { const li = document.createElement('li'); li.innerHTML = `${claim.date} · ${claim.icon} ${claim.title}（-${claim.cost}）· ${claim.status === 'pending' ? '待家长兑现' : claim.status === 'fulfilled' ? '已兑现' : claim.status === 'revoked' ? '已撤销返分' : '旧版记录'}`; if (parentActive && claim.status === 'pending') { const fulfill = document.createElement('button'); fulfill.className = 'text-btn'; fulfill.textContent = '标已兑现'; fulfill.onclick = () => updateClaim(claim.id, 'fulfilled'); const revoke = document.createElement('button'); revoke.className = 'text-btn'; revoke.textContent = '撤销返分'; revoke.onclick = () => updateClaim(claim.id, 'revoked'); li.append(' ', fulfill, revoke); } history.append(li); });
}
function claimReward(reward) {
  if (state.points < reward.cost || !confirm(`用 ${reward.cost} 积分申请“${reward.title}”吗？`)) return;
  state.points -= reward.cost; state.claims.unshift({ id: `claim-${Date.now()}`, icon: reward.icon, title: reward.title, cost: reward.cost, date: new Date().toLocaleDateString('zh-CN', { month: 'numeric', day: 'numeric' }), status: 'pending' }); state.activity.unshift({ type: 'claim', text: `申请兑换 ${reward.title} -${reward.cost}`, at: Date.now() }); save(); render();
}
function updateClaim(id, next) { const claim = state.claims.find(item => item.id === id); if (!claim) return; if (next === 'revoked') state.points += claim.cost; claim.status = next; state.activity.unshift({ type: 'claim', text: `${next === 'fulfilled' ? '已兑现' : '撤销返分'}：${claim.title}`, at: Date.now() }); save(); render(); }
function render() { refreshDay(); renderTasks(); renderStats(); renderEvidence(); renderRewards(); }

function openSubmit(task) {
  activeTask = task; $('#submitTitle').textContent = `提交：${task.title}`; $('#submitDetail').textContent = `${task.detail}（至少 ${task.min} 分钟）`;
  $('#actualMinutes').value = task.min; $('#actualMinutes').min = task.min; $('#readingFields').hidden = !task.reading; $('#pageStart').required = Boolean(task.reading); $('#pageEnd').required = Boolean(task.reading); $('#proofPhoto').value = ''; $('#photoPreview').hidden = true; $('#submitError').textContent = ''; $('#submitDialog').showModal();
}
$('#proofPhoto').addEventListener('change', () => { const file = $('#proofPhoto').files[0]; if (!file) return; if (previewUrl) URL.revokeObjectURL(previewUrl); previewUrl = URL.createObjectURL(file); $('#photoPreview').src = previewUrl; $('#photoPreview').hidden = false; });
$('#submitForm').addEventListener('submit', async event => {
  event.preventDefault(); const error = $('#submitError'); const minutes = Number($('#actualMinutes').value); const file = $('#proofPhoto').files[0];
  if (!activeTask || state.daily[activeTask.id]) { error.textContent = '这张成长卡已经提交过了。'; return; }
  if (!file) { error.textContent = '请先拍照或选择一张真实凭证。'; return; }
  if (!file.type.startsWith('image/')) { error.textContent = '只能上传图片格式的凭证。'; return; }
  if (minutes < activeTask.min) { error.textContent = `实际时长不足，请至少填写 ${activeTask.min} 分钟。`; return; }
  const start = Number($('#pageStart').value), end = Number($('#pageEnd').value);
  if (activeTask.reading && (!start || !end || end < start)) { error.textContent = '请填写正确的起止页码。'; return; }
  const id = `evidence-${Date.now()}`; const submit = event.submitter; submit.disabled = true; submit.textContent = '正在保存照片…';
  try {
    await saveEvidence({ id, blob: file, name: file.name, type: file.type, at: Date.now() });
    const record = { id, taskId: activeTask.id, title: activeTask.title, minutes, reading: Boolean(activeTask.reading), pageStart: activeTask.reading ? start : null, pageEnd: activeTask.reading ? end : null, dateLabel: new Date().toLocaleDateString('zh-CN', { month: 'numeric', day: 'numeric' }), at: Date.now(), status: 'pending' };
    state.daily[activeTask.id] = record; state.evidenceLog.unshift(record); state.points += 10; state.activity.unshift({ type: 'submit', text: `${activeTask.title} 提交凭证 +10`, at: record.at }); syncBonus(); save(); $('#submitDialog').close(); render();
  } catch { error.textContent = '照片没有保存成功，暂时不能得分。请检查手机存储空间后重试。'; }
  submit.disabled = false; submit.textContent = '提交并得分';
});

function openParent() { if (parentActive) { parentActive = false; render(); return; } $('#parentCodeInput').value = ''; $('#parentError').textContent = ''; $('#parentDialog').showModal(); }
$('#parentBtn').addEventListener('click', openParent); $('#evidenceParentBtn').addEventListener('click', openParent);
$('#parentSetupForm').addEventListener('submit', event => { event.preventDefault(); const code = $('#newParentCode').value; if (!/^\d{4}$/.test(code)) { $('#setupError').textContent = '请输入 4 位数字口令。'; return; } state.parentCode = code; parentActive = true; save(); $('#parentSetupDialog').close(); render(); });
$('#parentForm').addEventListener('submit', event => { event.preventDefault(); if ($('#parentCodeInput').value !== state.parentCode) { $('#parentError').textContent = '口令不正确，请重试。'; return; } parentActive = true; $('#parentDialog').close(); render(); });
$('#rewardManageBtn').addEventListener('click', () => { if (!parentActive) { $('#parentDialog').showModal(); return; } renderRewardEditor(); $('#rewardDialog').showModal(); });
function renderRewardEditor() {
  const root = $('#rewardEditor'); root.textContent = '';
  state.rewards.forEach(reward => addRewardRow(reward));
}
function addRewardRow(reward = { icon: '🎁', title: '', cost: 100, id: `reward-${Date.now()}-${Math.random()}` }) {
  const row = document.createElement('div'); row.className = 'reward-row'; row.dataset.id = reward.id;
  row.innerHTML = `<input aria-label="图标" value="${reward.icon || '🎁'}" maxlength="3"><input aria-label="奖励名称" value="${reward.title}" maxlength="24" required><input aria-label="积分价格" type="number" min="1" value="${reward.cost}" required><button type="button" aria-label="删除奖励">×</button>`;
  row.querySelector('button').onclick = () => row.remove(); $('#rewardEditor').append(row);
}
$('#addRewardRow').addEventListener('click', () => addRewardRow());
$('#rewardForm').addEventListener('submit', event => { event.preventDefault(); const rows = [...document.querySelectorAll('.reward-row')]; const rewards = rows.map(row => { const inputs = row.querySelectorAll('input'); return { id: row.dataset.id, icon: inputs[0].value.trim() || '🎁', title: inputs[1].value.trim(), cost: Number(inputs[2].value) }; }).filter(item => item.title && item.cost > 0); if (!rewards.length) return; state.rewards = rewards; save(); $('#rewardDialog').close(); render(); });

$('#infoBtn').addEventListener('click', () => $('#infoDialog').showModal());
document.querySelectorAll('[data-close]').forEach(button => button.addEventListener('click', () => button.closest('dialog').close()));
const navButtons = [...document.querySelectorAll('.nav-item')]; navButtons.forEach(button => button.addEventListener('click', () => { document.getElementById(button.dataset.section).scrollIntoView({ behavior: 'smooth', block: 'start' }); navButtons.forEach(item => item.classList.toggle('active', item === button)); }));

let math = { a: 8, b: 7 }; function newMath() { math = { a: Math.floor(Math.random() * 10) + 5, b: Math.floor(Math.random() * 9) + 2 }; $('#mathQuestion').textContent = `${math.a} + ${math.b} = ?`; $('#mathAnswer').value = ''; }
$('#checkMath').addEventListener('click', () => { $('#mathResult').textContent = Number($('#mathAnswer').value) === math.a + math.b ? '答对啦！下一关来啦 ✨' : '再想一想，可以用凑十法哦。'; if (Number($('#mathAnswer').value) === math.a + math.b) setTimeout(newMath, 350); });
['花园', '小狗', '书包'].forEach(word => { const button = document.createElement('button'); button.textContent = word; button.onclick = () => $('#wordTrainResult').textContent = word === '花园' ? '火车开动！“花园”答对啦 🎉' : '这个词语和“花”不搭，再试试。'; $('#wordTrainOptions').append(button); });
const gooseWords = [{ zh: '苹果', en: 'apple' }, { zh: '小猫', en: 'cat' }, { zh: '书', en: 'book' }, { zh: '狗', en: 'dog' }]; let gooseIndex = 0, gooseScore = 0;
function renderGoose() { const target = gooseWords[gooseIndex]; $('#gooseTarget').textContent = target.zh; const root = $('#gooseOptions'); root.textContent = ''; [...gooseWords].sort(() => Math.random() - .5).forEach(word => { const button = document.createElement('button'); button.textContent = word.en; button.onclick = () => { if (word.en === target.en) { gooseScore++; $('#gooseScore').textContent = `得分 ${gooseScore}`; $('#gooseResult').textContent = '抓到大鹅啦！Great! 🪿'; gooseIndex = (gooseIndex + 1) % gooseWords.length; setTimeout(renderGoose, 350); } else $('#gooseResult').textContent = '大鹅跑开啦，再看看中文提示！'; }; root.append(button); }); }
let mineCells = [], mineOver = false;
function startMine() { const normal = $('#mineLevel').value === 'normal'; const mines = new Set(); while (mines.size < (normal ? 8 : 5)) mines.add(Math.floor(Math.random() * 36)); mineCells = Array.from({ length: 36 }, (_, index) => ({ mine: mines.has(index), open: false })); mineOver = false; $('#mineStatus').textContent = '点一个格子开始'; renderMine(); }
function renderMine() { const root = $('#mineBoard'); root.textContent = ''; mineCells.forEach((cell, index) => { const button = document.createElement('button'); button.className = `mine-cell${cell.open ? ' open' : ''}${cell.open && cell.mine ? ' mine' : ''}`; button.textContent = cell.open ? (cell.mine ? '💣' : nearbyMines(index) || '') : ''; button.disabled = mineOver || cell.open; button.onclick = () => openMine(index); root.append(button); }); }
function nearbyMines(index) { const row = Math.floor(index / 6), col = index % 6; let count = 0; for (let r = row - 1; r <= row + 1; r++) for (let c = col - 1; c <= col + 1; c++) if (r >= 0 && r < 6 && c >= 0 && c < 6 && mineCells[r * 6 + c].mine) count++; return count; }
function openMine(index) { const cell = mineCells[index]; cell.open = true; if (cell.mine) { mineOver = true; mineCells.forEach(item => { if (item.mine) item.open = true; }); $('#mineStatus').textContent = '踩到地雷啦，重来一次！'; } else { const openCount = mineCells.filter(item => item.open && !item.mine).length; if (openCount === 36 - mineCells.filter(item => item.mine).length) { mineOver = true; $('#mineStatus').textContent = '全部安全，太厉害了！'; } else $('#mineStatus').textContent = '继续找安全格子'; } renderMine(); }
$('#mineLevel').addEventListener('change', startMine); $('#restartMine').addEventListener('click', startMine);

formatDate(); render(); newMath(); renderGoose(); startMine();
if (!state.parentCode) requestAnimationFrame(() => $('#parentSetupDialog').showModal());
if ('serviceWorker' in navigator) window.addEventListener('load', () => navigator.serviceWorker.register('./sw.js').catch(() => {}));
