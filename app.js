// 流媒体片单 · 静态版（与空间看板同款浅色界面）
// 数据来自 releases.json（由原看板导出，214 条）；海报来自 Wikipedia；
// 收藏存在浏览器 localStorage 里，不会上传到任何地方。

const TYPE_LABEL = { streaming: '流媒体', digital: '数字版', bluray: '蓝光' };
const TYPE_BADGE_LABEL = { streaming: '流媒体', digital: '数字版 · 购买/租赁', bluray: '蓝光发行' };
const TYPE_BADGE_COLOR = { streaming: '#e50914', digital: '#16a34a', bluray: '#2563eb' };
const PLATFORM_FALLBACK_COLOR = { streaming: '#16a34a', digital: '#16a34a', bluray: '#2563eb' };
const TYPE_ORDER = ['streaming', 'digital', 'bluray'];
const KIND_LABEL = { movie: '电影', series: '剧集' };
const MONTH_LABEL = {
  '2026-10': '2026年10月', '2026-11': '2026年11月', '2026-12': '2026年12月',
  '2027-01': '2027年1月', '2027-02': '2027年2月',
};
const WEEKDAY = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
const VENDOR_ORDER = ['Netflix', 'Prime Video', 'Disney+', 'Hulu', 'HBO Max', 'Apple TV+', 'Apple TV', 'Paramount+', 'Peacock', 'AMC+', 'Starz', 'MGM+', 'Shudder', 'Sundance Now', '其他'];
const VENDOR_COLOR = {
  'Netflix': '#e50914', 'Prime Video': '#00a8e1', 'Disney+': '#113ccf',
  'Hulu': '#1ce783', 'HBO Max': '#8b5cf6', 'Apple TV+': '#6b7280', 'Apple TV': '#6b7280',
  'Paramount+': '#0064ff', 'Peacock': '#0099ff', 'AMC+': '#7c3aed',
  'Starz': '#111827', 'MGM+': '#b45309', 'Shudder': '#dc2626',
  'Sundance Now': '#0d9488', '其他': '#9ca3af',
};

const state = { month: 'all', type: 'all', platform: 'all', kind: 'all', query: '', starOnly: false };
let releases = [];
let starred = new Set(JSON.parse(localStorage.getItem('streaming-board-stars') || '[]'));

const $ = (sel) => document.querySelector(sel);
const monthRow = $('#monthRow');
const typeRow = $('#typeRow');
const platformRow = $('#platformRow');
const kindRow = $('#kindRow');
const timeline = $('#timeline');
const highlightsSec = $('#highlights');
const highlightGrid = $('#highlightGrid');
const emptyState = $('#emptyState');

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

function platformColor(r) {
  return VENDOR_COLOR[vendorsOf(r)[0]] || '#9ca3af';
}

function fmtDate(iso) {
  const [y, m, d] = iso.split('-').map(Number);
  return `${m}月${d}日`;
}

function weekdayOf(iso) {
  return WEEKDAY[new Date(iso + 'T12:00:00').getDay()];
}

function daysUntil(iso) {
  const [y, m, d] = iso.split('-').map(Number);
  const target = new Date(y, m - 1, d);
  const now = new Date();
  now.setHours(0, 0, 0, 0);
  return Math.round((target - now) / 86400000);
}

// 想看列表里的倒计时文案
function countdownText(iso) {
  const n = daysUntil(iso);
  if (n > 0) return { text: `还有 ${n} 天上线`, cls: 'soon' };
  if (n === 0) return { text: '今天上线', cls: 'today' };
  return { text: `已上线 ${-n} 天`, cls: 'past' };
}

// 最值得期待卡片上的“X 天后”
function highlightCountdown(iso) {
  const n = daysUntil(iso);
  if (n > 0) return { text: `${n} 天后`, cls: 'soon' };
  if (n === 0) return { text: '今天上线', cls: 'today' };
  return { text: `已上线 ${-n} 天`, cls: 'past' };
}

function chip(label, active, onClick, dotColor) {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = 'chip-btn' + (active ? ' active' : '');
  if (dotColor) {
    const dot = document.createElement('span');
    dot.className = 'dot';
    dot.style.background = dotColor;
    b.appendChild(dot);
  }
  b.appendChild(document.createTextNode(label));
  b.addEventListener('click', onClick);
  return b;
}

function renderControls() {
  monthRow.innerHTML = '';
  typeRow.innerHTML = '';
  platformRow.innerHTML = '';
  kindRow.innerHTML = '';
  const months = [...new Set(releases.map((r) => r.premiere_date.slice(0, 7)))].sort();
  monthRow.appendChild(chip('全部月份', state.month === 'all', () => { state.month = 'all'; render(); }));
  months.forEach((m) => {
    monthRow.appendChild(chip(MONTH_LABEL[m] || m, state.month === m, () => { state.month = m; render(); }));
  });
  typeRow.appendChild(chip('全部', state.type === 'all', () => { state.type = 'all'; render(); }));
  TYPE_ORDER.forEach((t) => {
    typeRow.appendChild(chip(TYPE_LABEL[t], state.type === t, () => { state.type = t; render(); }));
  });
  const present = new Set();
  releases.forEach((r) => vendorsOf(r).forEach((v) => present.add(v)));
  platformRow.appendChild(chip('全部', state.platform === 'all', () => { state.platform = 'all'; render(); }));
  VENDOR_ORDER.filter((v) => present.has(v)).forEach((v) => {
    platformRow.appendChild(chip(v, state.platform === v, () => { state.platform = v; render(); }, VENDOR_COLOR[v]));
  });
  kindRow.appendChild(chip('全部', state.kind === 'all' && !state.starOnly, () => { state.kind = 'all'; state.starOnly = false; render(); }));
  kindRow.appendChild(chip('电影', state.kind === 'movie' && !state.starOnly, () => { state.kind = 'movie'; state.starOnly = false; render(); }));
  kindRow.appendChild(chip('剧集', state.kind === 'series' && !state.starOnly, () => { state.kind = 'series'; state.starOnly = false; render(); }));
  kindRow.appendChild(chip('★ 我的想看', state.starOnly, () => { state.starOnly = !state.starOnly; render(); }));
}

function filtered() {
  const q = state.query.trim().toLowerCase();
  return releases.filter((r) => {
    if (state.month !== 'all' && !r.premiere_date.startsWith(state.month)) return false;
    if (state.type !== 'all' && r.release_type !== state.type) return false;
    if (state.platform !== 'all' && !vendorsOf(r).includes(state.platform)) return false;
    if (!state.starOnly && state.kind !== 'all' && r.kind !== state.kind) return false;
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

  // 最值得期待：highlight 的片子（想看视图里不单独分区）
  const hot = list.filter((r) => r.highlight);
  if (!state.starOnly && hot.length) {
    highlightsSec.hidden = false;
    highlightGrid.innerHTML = '';
    hot.forEach((r) => highlightGrid.appendChild(card(r, 'highlight')));
  } else {
    highlightsSec.hidden = true;
    highlightGrid.innerHTML = '';
  }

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
    const grid = document.createElement('div');
    grid.className = 'grid';
    byDay[date].forEach((r) => grid.appendChild(card(r, state.starOnly ? 'starred' : 'normal')));
    day.appendChild(grid);
    timeline.appendChild(day);
  });
}

function card(r, mode) {
  const el = document.createElement('article');
  el.className = 'card';
  el.style.borderTopColor = platformColor(r);

  if (r.poster_url) {
    const img = document.createElement('img');
    img.className = 'poster';
    img.src = r.poster_url;
    img.alt = r.title + ' 海报';
    img.loading = 'lazy';
    img.onerror = () => { img.replaceWith(posterFallback(r)); };
    el.appendChild(img);
  } else {
    el.appendChild(posterFallback(r));
  }

  const body = document.createElement('div');
  body.className = 'card-body';

  // 三枚标注：类型（实底）/ 片商（描边）/ 种类（灰底），与空间看板一致
  const badges = document.createElement('div');
  badges.className = 'badges';
  const typeBadge = document.createElement('span');
  typeBadge.className = 'badge badge-type';
  typeBadge.style.background = TYPE_BADGE_COLOR[r.release_type] || '#16a34a';
  typeBadge.textContent = TYPE_BADGE_LABEL[r.release_type] || '流媒体';
  badges.appendChild(typeBadge);
  const platBadge = document.createElement('span');
  platBadge.className = 'badge badge-platform';
  const vs = vendorsOf(r);
  const pc = (vs.length === 1 && vs[0] !== '其他') ? platformColor(r) : (PLATFORM_FALLBACK_COLOR[r.release_type] || '#16a34a');
  platBadge.style.color = pc;
  platBadge.style.borderColor = pc;
  platBadge.textContent = r.platform || vs[0];
  badges.appendChild(platBadge);
  const kindBadge = document.createElement('span');
  kindBadge.className = 'badge badge-kind';
  kindBadge.textContent = KIND_LABEL[r.kind] || (r.kind === 'series' ? '剧集' : '电影');
  badges.appendChild(kindBadge);
  body.appendChild(badges);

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

  const date = document.createElement('p');
  date.className = 'card-date';
  date.textContent = `${fmtDate(r.premiere_date)} ${weekdayOf(r.premiere_date)}`;
  const cd = mode === 'highlight' ? highlightCountdown(r.premiere_date)
    : mode === 'starred' ? countdownText(r.premiere_date) : null;
  if (cd) {
    const s = document.createElement('span');
    s.className = 'cd ' + cd.cls;
    s.textContent = cd.text;
    date.appendChild(s);
  }
  body.appendChild(date);

  if (r.rating) {
    const rt = document.createElement('p');
    rt.className = 'rating';
    rt.textContent = `★ ${r.rating}${r.rating_source ? ' · ' + r.rating_source : ''}`;
    body.appendChild(rt);
  }
  if (r.synopsis) {
    const s = document.createElement('p');
    s.className = 'synopsis';
    s.textContent = r.synopsis;
    body.appendChild(s);
  }
  if (r.credits) {
    const c = document.createElement('p');
    c.className = 'credits';
    c.textContent = r.credits;
    body.appendChild(c);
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

function posterFallback(r) {
  const d = document.createElement('div');
  d.className = 'poster-fallback';
  d.textContent = (r.title || '?').trim().charAt(0);
  return d;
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
$('#refreshBtn').addEventListener('click', load);

load();
