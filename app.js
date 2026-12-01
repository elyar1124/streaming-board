// 流媒体片单 · 静态版
// 数据来自 releases.json（由原看板导出，214 条，更新于 2026-12-01）。
// 收藏存在浏览器 localStorage 里，不会上传到任何地方。

const TYPE_LABEL = { streaming: '流媒体', digital: '数字版', bluray: '蓝光' };
const TYPE_ORDER = ['streaming', 'digital', 'bluray'];
const MONTH_LABEL = {
  '2026-10': '2026年10月', '2026-11': '2026年11月', '2026-12': '2026年12月',
  '2027-01': '2027年1月', '2027-02': '2027年2月',
};
const WEEKDAY = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];

const state = { month: 'all', type: 'all', platform: 'all', query: '', starOnly: false };
let releases = [];
let starred = new Set(JSON.parse(localStorage.getItem('streaming-board-stars') || '[]'));

const $ = (sel) => document.querySelector(sel);
const monthRow = $('#monthRow');
const typeRow = $('#typeRow');
const platformRow = $('#platformRow');
const timeline = $('#timeline');
const emptyState = $('#emptyState');

// 从 platform 文本里归纳出片商（数字版商店、蓝光碟片等归为“其他”）
function vendorsOf(r) {
  const p = r.platform || '';
  const found = [];
  if (p.includes('Netflix')) found.push('Netflix');
  if (p.includes('Prime Video')) found.push('Prime Video');
  if (p.includes('Disney+')) found.push('Disney+');
  if (p.includes('Hulu')) found.push('Hulu');
  if (p.includes('HBO Max')) found.push('HBO Max');
  if (p.includes('Apple TV+')) found.push('Apple TV+');
  else if (p.includes('Apple TV')) found.push('Apple TV');
  if (p.includes('Paramount+')) found.push('Paramount+');
  if (p.includes('Peacock')) found.push('Peacock');
  if (p.includes('AMC+')) found.push('AMC+');
  if (p.includes('Starz')) found.push('Starz');
  if (p.includes('MGM+')) found.push('MGM+');
  if (p.includes('Shudder')) found.push('Shudder');
  if (p.includes('Sundance Now')) found.push('Sundance Now');
  return found.length ? found : ['其他'];
}

const VENDOR_ORDER = ['Netflix', 'Prime Video', 'Disney+', 'Hulu', 'HBO Max', 'Apple TV+', 'Apple TV', 'Paramount+', 'Peacock', 'AMC+', 'Starz', 'MGM+', 'Shudder', 'Sundance Now', '其他'];

function daysUntil(iso) {
  const [y, m, d] = iso.split('-').map(Number);
  const target = new Date(y, m - 1, d);
  const now = new Date();
  now.setHours(0, 0, 0, 0);
  return Math.round((target - now) / 86400000);
}

function countdownText(iso) {
  const n = daysUntil(iso);
  if (n > 0) return `还有 ${n} 天上线`;
  if (n === 0) return '今天上线';
  return `已上线 ${-n} 天`;
}

function fmtDate(iso) {
  const [y, m, d] = iso.split('-').map(Number);
  return `${m}月${d}日`;
}

function weekdayOf(iso) {
  return WEEKDAY[new Date(iso + 'T12:00:00').getDay()];
}

function chip(label, active, onClick, role) {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = 'chip-btn' + (active ? ' active' : '');
  b.textContent = label;
  if (role) b.setAttribute('role', role);
  b.addEventListener('click', onClick);
  return b;
}

function renderControls() {
  monthRow.innerHTML = '';
  typeRow.innerHTML = '';
  platformRow.innerHTML = '';
  const months = [...new Set(releases.map((r) => r.premiere_date.slice(0, 7)))].sort();
  monthRow.appendChild(chip('全部月份', state.month === 'all', () => { state.month = 'all'; render(); }, 'tab'));
  months.forEach((m) => {
    monthRow.appendChild(chip(MONTH_LABEL[m] || m, state.month === m, () => { state.month = m; render(); }, 'tab'));
  });
  typeRow.appendChild(chip('全部类型', state.type === 'all', () => { state.type = 'all'; render(); }, 'tab'));
  TYPE_ORDER.forEach((t) => {
    typeRow.appendChild(chip(TYPE_LABEL[t], state.type === t, () => { state.type = t; render(); }, 'tab'));
  });
  const present = new Set();
  releases.forEach((r) => vendorsOf(r).forEach((v) => present.add(v)));
  platformRow.appendChild(chip('全部片商', state.platform === 'all', () => { state.platform = 'all'; render(); }, 'tab'));
  VENDOR_ORDER.filter((v) => present.has(v)).forEach((v) => {
    platformRow.appendChild(chip(v, state.platform === v, () => { state.platform = v; render(); }, 'tab'));
  });
}

function filtered() {
  const q = state.query.trim().toLowerCase();
  return releases.filter((r) => {
    if (state.month !== 'all' && !r.premiere_date.startsWith(state.month)) return false;
    if (state.type !== 'all' && r.release_type !== state.type) return false;
    if (state.platform !== 'all' && !vendorsOf(r).includes(state.platform)) return false;
    if (state.starOnly && !starred.has(String(r.id))) return false;
    if (q) {
      const hay = [r.title, r.title_original, r.credits, r.synopsis, r.platform].filter(Boolean).join(' ').toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
}

function render() {
  renderControls();
  const list = filtered();
  const counts = { streaming: 0, digital: 0, bluray: 0 };
  releases.forEach((r) => { counts[r.release_type] = (counts[r.release_type] || 0) + 1; });
  $('#statLine').textContent =
    `共 ${releases.length} 部 · 流媒体 ${counts.streaming || 0} · 数字版 ${counts.digital || 0} · 蓝光 ${counts.bluray || 0}`;

  timeline.innerHTML = '';
  emptyState.hidden = list.length > 0;
  if (!list.length) return;

  const byDay = {};
  list.forEach((r) => { (byDay[r.premiere_date] = byDay[r.premiere_date] || []).push(r); });
  Object.keys(byDay).sort().forEach((date) => {
    const day = document.createElement('div');
    day.className = 'day';
    const h = document.createElement('h2');
    h.innerHTML = `${fmtDate(date)} <span class="weekday">${weekdayOf(date)} · ${byDay[date].length} 部</span>`;
    day.appendChild(h);
    byDay[date].forEach((r) => day.appendChild(card(r)));
    timeline.appendChild(day);
  });
}

function card(r) {
  const el = document.createElement('article');
  el.className = 'card' + (r.highlight ? ' highlight' : '');
  const body = document.createElement('div');
  body.className = 'card-body';

  const title = document.createElement('h3');
  title.className = 'card-title';
  title.textContent = r.title;
  if (r.title_original && r.title_original !== r.title) {
    const orig = document.createElement('span');
    orig.className = 'orig';
    orig.textContent = r.title_original;
    title.appendChild(orig);
  }
  body.appendChild(title);

  const badges = document.createElement('div');
  badges.className = 'badges';
  const typeBadge = document.createElement('span');
  typeBadge.className = 'badge ' + r.release_type;
  typeBadge.textContent = TYPE_LABEL[r.release_type] || r.release_type;
  badges.appendChild(typeBadge);
  if (r.highlight) {
    const hot = document.createElement('span');
    hot.className = 'badge hot';
    hot.textContent = '★ 推荐';
    badges.appendChild(hot);
  }
  if (state.starOnly) {
    const cd = document.createElement('span');
    cd.className = 'badge countdown';
    cd.textContent = countdownText(r.premiere_date);
    badges.appendChild(cd);
  }
  const kind = document.createElement('span');
  kind.className = 'badge';
  kind.textContent = r.kind === 'series' ? '剧集' : '电影';
  badges.appendChild(kind);
  const plat = document.createElement('span');
  plat.className = 'badge';
  plat.textContent = r.platform;
  badges.appendChild(plat);
  body.appendChild(badges);

  if (r.credits) {
    const c = document.createElement('p');
    c.className = 'credits';
    c.textContent = r.credits;
    body.appendChild(c);
  }
  if (r.synopsis) {
    const s = document.createElement('p');
    s.className = 'synopsis';
    s.textContent = r.synopsis;
    body.appendChild(s);
  }
  if (r.source_name) {
    const src = document.createElement('p');
    src.className = 'source';
    src.textContent = '来源：';
    if (r.source_url) {
      const a = document.createElement('a');
      a.href = r.source_url;
      a.target = '_blank';
      a.rel = 'noopener';
      a.textContent = r.source_name;
      src.appendChild(a);
    } else {
      src.appendChild(document.createTextNode(r.source_name));
    }
    body.appendChild(src);
  }

  const star = document.createElement('button');
  star.type = 'button';
  star.className = 'star-btn' + (starred.has(String(r.id)) ? ' starred' : '');
  star.textContent = starred.has(String(r.id)) ? '★' : '☆';
  star.title = starred.has(String(r.id)) ? '取消收藏' : '收藏';
  star.setAttribute('aria-label', (starred.has(String(r.id)) ? '取消收藏 ' : '收藏 ') + r.title);
  star.addEventListener('click', () => {
    const key = String(r.id);
    if (starred.has(key)) starred.delete(key); else starred.add(key);
    localStorage.setItem('streaming-board-stars', JSON.stringify([...starred]));
    render();
  });

  el.appendChild(body);
  el.appendChild(star);
  return el;
}

async function load() {
  try {
    const res = await fetch('releases.json');
    releases = await res.json();
  } catch (e) {
    $('#statLine').textContent = '数据加载失败，请用本地服务器打开（不要直接双击文件）。';
    return;
  }
  render();
}

$('#search').addEventListener('input', (e) => { state.query = e.target.value; render(); });
$('#starOnly').addEventListener('change', (e) => { state.starOnly = e.target.checked; render(); });
$('#refreshBtn').addEventListener('click', load);

load();
