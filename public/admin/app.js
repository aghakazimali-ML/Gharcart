// GharCart admin app. Every value from a customer goes through esc() before it reaches the page.
const app = document.querySelector('#app');
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const rs = n => 'Rs ' + Math.round(n).toLocaleString('en-US');
const LABEL = { new: 'New', progress: 'In progress', completed: 'Completed', cancelled: 'Cancelled' };
const PK = 5 * 3600e3; // Pakistan time is UTC+5 all year
const pkDay = t => new Date(new Date(t).getTime() + PK).toISOString().slice(0, 10);
const when = t => new Date(t).toLocaleString('en-GB', { timeZone: 'Asia/Karachi', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });
const ago = t => {
  const m = Math.round((Date.now() - new Date(t)) / 60000);
  return m < 1 ? 'just now' : m < 60 ? `${m} min ago` : m < 1440 ? `${Math.round(m / 60)} h ago` : when(t);
};
// WhatsApp formatting: *bold*, one detail per line.
const confirmText = o => [
  `Assalam o Alaikum ${o.name},`,
  `Thank you for ordering from *GharCart*. Please check your order details:`,
  '',
  `*Order:* ${o.id}`,
  '',
  '*Items:*',
  ...o.items.map(i => `• ${i.qty} × ${i.name} = ${rs(i.price * i.qty)}`),
  '',
  `*Total:* ${rs(o.total)}`,
  '*Delivery:* Free',
  '*Payment:* Cash on delivery',
  '',
  '*Address:*',
  `${o.address}, ${o.city}${o.postal ? ' ' + o.postal : ''}`,
  '',
  'Reply *YES* to confirm, or tell us if anything needs to change.',
].join('\n');

const state = { orders: [], push: null, tab: 'orders', filter: 'new', q: '', open: location.hash.slice(1), week: 0, period: 'week', busy: false };

async function api(path, body) {
  const res = await fetch('/api/admin/' + path, body ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) } : { cache: 'no-store' });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw Object.assign(new Error(data.error || 'Something went wrong. Please try again.'), { status: res.status });
  return data;
}

async function load() {
  try {
    const data = await api('orders');
    state.orders = data.orders;
    state.push = data.push;
    state.ready = true;
    render();
    saveAppPush().catch(err => toast(err.message));
  } catch (e) {
    if (e.status === 401) return login();
    if (e.status === 503) return app.innerHTML = `<main class="center"><h1>Admin app is off</h1><p>${esc(e.message)}</p></main>`;
    toast(e.message);
  }
}

function login(msg = '') {
  app.innerHTML = `<main class="center"><form class="login" id="login">
    <img src="/admin/icon-192.png" alt="" width="64" height="64"><h1>GharCart Admin</h1>
    <label for="pw">Password</label><input id="pw" name="password" type="password" autocomplete="current-password" required>
    <p class="error" role="alert">${esc(msg)}</p><button class="btn">Sign in</button></form></main>`;
  const form = app.querySelector('#login');
  form.pw.focus();
  form.onsubmit = async e => {
    e.preventDefault();
    try { await api('login', { password: form.pw.value }); load(); } catch (err) { login(err.message); }
  };
}

// ---- Screens ----
const counts = () => Object.fromEntries(Object.keys(LABEL).map(s => [s, state.orders.filter(o => o.status === s).length]));
const pill = s => `<span class="pill ${s}">${LABEL[s]}</span>`;
const matches = (o, q) => !q || [o.id, o.name, o.phone, o.city, o.address].join(' ').toLowerCase().includes(q.toLowerCase().replace(/^0/, '92'));

function ordersView() {
  const c = counts();
  const list = state.orders.filter(o => (state.filter === 'all' || o.status === state.filter) && matches(o, state.q));
  return `<div class="filters" role="tablist" aria-label="Order status">
    ${[...Object.keys(LABEL), 'all'].map(s => `<button role="tab" aria-selected="${state.filter === s}" data-filter="${s}">${s === 'all' ? 'All' : LABEL[s]} <b>${s === 'all' ? state.orders.length : c[s]}</b></button>`).join('')}
  </div>
  <input class="search" type="search" placeholder="Search name, phone, city or order ID" value="${esc(state.q)}" data-search aria-label="Search orders">
  <ul class="orders">${list.map(card).join('') || `<li class="empty">${state.q ? 'No orders match your search.' : `No ${state.filter === 'all' ? '' : LABEL[state.filter].toLowerCase() + ' '}orders.`}</li>`}</ul>`;
}

function card(o) {
  const open = state.open === o.id;
  const next = { new: ['progress', 'Start order'], progress: ['completed', 'Mark completed'] }[o.status];
  return `<li class="order ${open ? 'open' : ''}" id="${esc(o.id)}">
  <button class="summary" data-open="${esc(o.id)}" aria-expanded="${open}">
    <span class="row"><strong>${esc(o.name)}</strong><strong>${rs(o.total)}</strong></span>
    <span class="row muted"><span>${esc(o.id)} · ${esc(o.city)}</span><span>${ago(o.at)}</span></span>
    <span class="row"><span class="muted small">${o.items.map(i => `${i.qty} × ${esc(i.name)}`).join(', ')}</span>${pill(o.status)}</span>
  </button>
  ${open ? `<div class="details">
    <dl>
      <div><dt>Phone</dt><dd><a href="tel:+${esc(o.phone)}">+${esc(o.phone)}</a></dd></div>
      <div><dt>Address</dt><dd>${esc(o.address)}, ${esc(o.city)} ${esc(o.postal)}</dd></div>
      ${o.note ? `<div><dt>Note</dt><dd>${esc(o.note)}</dd></div>` : ''}
      <div><dt>Items</dt><dd>${o.items.map(i => `${i.qty} × ${esc(i.name)} <span class="muted">(${rs(i.price)} each)</span>`).join('<br>')}</dd></div>
      <div><dt>Total</dt><dd><strong>${rs(o.total)}</strong>, cash on delivery</dd></div>
      <div><dt>Placed</dt><dd>${when(o.at)}</dd></div>
      <div><dt>WhatsApp alert</dt><dd>${esc(o.alert)}</dd></div>
      ${o.history.length ? `<div><dt>History</dt><dd>${o.history.map(h => `${LABEL[h.status]} · ${when(h.at)}`).join('<br>')}</dd></div>` : ''}
    </dl>
    <div class="actions">
      <a class="btn wa" target="_blank" rel="noopener" href="https://wa.me/${esc(o.phone)}?text=${encodeURIComponent(confirmText(o))}">Confirm on WhatsApp</a>
      ${next ? `<button class="btn" data-status="${next[0]}" data-id="${esc(o.id)}">${next[1]}</button>` : ''}
      ${o.status !== 'cancelled' && o.status !== 'completed' ? `<button class="btn ghost danger" data-status="cancelled" data-id="${esc(o.id)}">Cancel order</button>` : ''}
      ${o.status !== 'new' ? `<button class="btn ghost" data-status="${o.status === 'completed' ? 'progress' : 'new'}" data-id="${esc(o.id)}">Move back to ${o.status === 'completed' ? 'In progress' : 'New'}</button>` : ''}
    </div>
  </div>` : ''}</li>`;
}

function customersView() {
  const byPhone = new Map();
  for (const o of state.orders) { // newest first, so the first order seen has the latest name and address
    const c = byPhone.get(o.phone) || { phone: o.phone, name: o.name, city: o.city, address: o.address, last: o.at, orders: 0, spent: 0, open: 0, cancelled: 0 };
    c.orders++;
    if (o.status === 'completed') c.spent += o.total;
    if (o.status === 'new' || o.status === 'progress') c.open++;
    if (o.status === 'cancelled') c.cancelled++;
    byPhone.set(o.phone, c);
  }
  const list = [...byPhone.values()].filter(c => matches(c, state.q));
  return `<input class="search" type="search" placeholder="Search name, phone or city" value="${esc(state.q)}" data-search aria-label="Search customers">
  <p class="muted small">${byPhone.size} customers</p>
  <ul class="customers">${list.map(c => `<li>
    <div class="row"><strong>${esc(c.name)}</strong><span class="muted small">Last order ${ago(c.last)}</span></div>
    <p class="muted small">${esc(c.address)}, ${esc(c.city)}</p>
    <p class="small">${c.orders} order${c.orders > 1 ? 's' : ''} · ${rs(c.spent)} completed${c.open ? ` · ${c.open} open` : ''}${c.cancelled ? ` · ${c.cancelled} cancelled` : ''}</p>
    <div class="actions"><a class="btn ghost small" href="tel:+${esc(c.phone)}">Call +${esc(c.phone)}</a><a class="btn ghost small" target="_blank" rel="noopener" href="https://wa.me/${esc(c.phone)}">WhatsApp</a><button class="btn ghost small" data-orders-of="${esc(c.phone)}">See orders</button></div>
  </li>`).join('') || '<li class="empty">No customers yet.</li>'}</ul>`;
}

// Weeks run Monday to Sunday and months from the 1st, both in Pakistan time.
function periodRange(offset) {
  const now = new Date(Date.now() + PK), y = now.getUTCFullYear(), m = now.getUTCMonth();
  if (state.period === 'month') return [Date.UTC(y, m + offset, 1) - PK, Date.UTC(y, m + offset + 1, 1) - PK];
  const monday = Date.UTC(y, m, now.getUTCDate() - (now.getUTCDay() + 6) % 7 + offset * 7) - PK;
  return [monday, monday + 7 * 864e5];
}
function stats(offset) {
  const [from, to] = periodRange(offset);
  const list = state.orders.filter(o => { const t = new Date(o.at).getTime(); return t >= from && t < to; });
  const by = s => list.filter(o => o.status === s);
  const sum = l => l.reduce((n, o) => n + o.total, 0);
  // A customer is one phone number; "new" means their first ever order falls in this period.
  const first = {};
  for (const o of state.orders) { const t = new Date(o.at).getTime(); if (!(o.phone in first) || t < first[o.phone]) first[o.phone] = t; }
  const phones = new Set(list.map(o => o.phone));
  const fresh = [...phones].filter(p => first[p] >= from && first[p] < to).length;
  return { from, to, list, placed: list.length, customers: phones.size, fresh, completed: by('completed'), pending: [...by('new'), ...by('progress')], cancelled: by('cancelled'), sales: sum(by('completed')), pendingValue: sum([...by('new'), ...by('progress')]) };
}
function reportsView() {
  const month = state.period === 'month', n = state.week;
  const w = stats(n), prev = stats(n - 1);
  const fmt = t => new Date(t + PK).toLocaleDateString('en-GB', { timeZone: 'UTC', day: 'numeric', month: 'short' });
  const label = month
    ? (n === 0 ? 'This month' : n === -1 ? 'Last month' : new Date(w.from + PK).toLocaleDateString('en-GB', { timeZone: 'UTC', month: 'long', year: 'numeric' }))
    : (n === 0 ? 'This week' : n === -1 ? 'Last week' : `${-n} weeks ago`);
  const unit = month ? 'month' : 'week';
  const rate = w.placed ? Math.round(w.completed.length / w.placed * 100) : 0;
  const change = (a, b) => b ? `${a >= b ? '▲' : '▼'} ${Math.abs(Math.round((a - b) / b * 100))}% vs ${unit} before` : a ? 'First orders' : '';
  // Bars: one per day for a week, one per 7 days for a month.
  const span = month ? 7 : 1, bars = [];
  for (let d = w.from; d < w.to; d += span * 864e5) {
    const e = Math.min(w.to, d + span * 864e5), l = w.list.filter(o => { const t = new Date(o.at).getTime(); return t >= d && t < e; });
    const day = x => new Date(x + PK).getUTCDate();
    bars.push({ name: month ? `${day(d)}–${day(e - 864e5)}` : new Date(d + PK).toLocaleDateString('en-GB', { timeZone: 'UTC', weekday: 'short' }), l });
  }
  const max = Math.max(1, ...bars.map(d => d.l.length));
  const products = {};
  for (const o of w.list) if (o.status !== 'cancelled') for (const i of o.items) products[i.name] = (products[i.name] || 0) + i.qty;
  const top = Object.entries(products).sort((a, b) => b[1] - a[1]);
  return `<div class="seg" role="group" aria-label="Report period">${['week', 'month'].map(p => `<button data-period="${p}" aria-pressed="${state.period === p}">${p === 'week' ? 'Weekly' : 'Monthly'}</button>`).join('')}</div>
  <div class="week"><button data-week="-1" aria-label="Previous ${unit}">‹</button><div><strong>${label}</strong><span class="muted small">${fmt(w.from)} – ${fmt(w.to - 864e5)}</span></div><button data-week="1" aria-label="Next ${unit}" ${n >= 0 ? 'disabled' : ''}>›</button></div>
  <div class="stats">
    <div class="stat"><span>Orders placed</span><strong>${w.placed}</strong><small>${change(w.placed, prev.placed)}</small></div>
    <div class="stat"><span>Customers</span><strong>${w.customers}</strong><small>${w.fresh} new this ${unit}</small></div>
    <div class="stat good"><span>Completed</span><strong>${w.completed.length}</strong><small>${rate}% completion rate</small></div>
    <div class="stat warn"><span>Pending</span><strong>${w.pending.length}</strong><small>${rs(w.pendingValue)} waiting</small></div>
    <div class="stat bad"><span>Cancelled</span><strong>${w.cancelled.length}</strong><small>${w.placed ? Math.round(w.cancelled.length / w.placed * 100) : 0}% of orders</small></div>
    <div class="stat good"><span>Sales</span><strong>${rs(w.sales)}</strong><small>${change(w.sales, prev.sales)}</small></div>
  </div>
  <h2>${month ? 'Orders each week' : 'Orders each day'}</h2>
  <div class="chart" style="grid-template-columns:repeat(${bars.length},1fr)" role="img" aria-label="${bars.map(d => `${d.name}: ${d.l.length}`).join(', ')}">${bars.map(d => `<div class="day"><span class="n">${d.l.length || ''}</span><div class="bar" style="height:${d.l.length / max * 100}%">${['completed', 'progress', 'new', 'cancelled'].map(s => { const k = d.l.filter(o => o.status === s).length; return k ? `<i class="${s}" style="flex:${k}"></i>` : ''; }).join('')}</div><span>${d.name}</span></div>`).join('')}</div>
  <p class="legend small">${['completed', 'progress', 'new', 'cancelled'].map(s => `<span><i class="${s}"></i>${LABEL[s]}</span>`).join('')}</p>
  <h2>Best sellers this ${unit}</h2>
  <ul class="sellers">${top.map(([p, q]) => `<li><span>${esc(p)}</span><strong>${q} sold</strong></li>`).join('') || `<li class="empty">No orders this ${unit}.</li>`}</ul>`;
}

function alertsBanner() {
  if (window.ReactNativeWebView) return state.appPush?.error ? `<p class="banner">${esc(state.appPush.error)}</p>` : '';
  if (!state.push) return '';
  const ios = /iPhone|iPad/.test(navigator.userAgent) && !matchMedia('(display-mode: standalone)').matches;
  if (ios) return `<p class="banner">To get new-order alerts on iPhone: tap <b>Share</b>, then <b>Add to Home Screen</b>, and open GharCart Admin from your home screen.</p>`;
  if (!('PushManager' in window)) return '';
  if (Notification.permission === 'denied') return `<p class="banner">Alerts are blocked. Allow notifications for this site in your browser settings to get new-order alerts.</p>`;
  return state.subscribed ? '' : `<div class="banner"><span>Get a phone alert for every new order.</span><button class="btn small" data-alerts>Turn on alerts</button></div>`;
}

function render() {
  const c = counts();
  const view = { orders: ordersView, customers: customersView, reports: reportsView }[state.tab]();
  app.innerHTML = `<header class="top"><h1>GharCart <span>Admin</span></h1>
    <div class="tools">${state.install ? '<button class="btn ghost small" data-install>Install app</button>' : ''}<button class="icon" data-refresh aria-label="Refresh"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 12a8 8 0 1 1-2.3-5.6M20 4v4h-4"/></svg></button>
    <details class="more"><summary class="icon" aria-label="More"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v.1M12 12v.1M12 19v.1"/></svg></summary><div>
      ${state.subscribed || window.ReactNativeWebView ? '<button data-test>Send a test alert</button>' : ''}${window.ReactNativeWebView ? `<p class="state">${state.appPushSaved ? 'Alerts: on for this phone' : esc(state.appPush?.error || 'Alerts: waiting for the app')}</p>` : ''}<a href="/" target="_blank">Open the shop</a><button data-logout>Sign out</button></div></details></div></header>
  <main>${alertsBanner()}${view}</main>
  <nav class="tabs" aria-label="Sections">
    <button data-tab="orders" aria-current="${state.tab === 'orders'}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 8h14l-1 12H6zM9 8a3 3 0 0 1 6 0"/></svg>Orders${c.new ? `<b class="badge">${c.new}</b>` : ''}</button>
    <button data-tab="customers" aria-current="${state.tab === 'customers'}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 20a8 8 0 0 1 16 0"/></svg>Customers</button>
    <button data-tab="reports" aria-current="${state.tab === 'reports'}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/></svg>Reports</button>
  </nav><div class="toast" role="status" aria-live="polite"></div>`;
  if (navigator.setAppBadge) c.new ? navigator.setAppBadge(c.new) : navigator.clearAppBadge();
  document.title = c.new ? `(${c.new}) GharCart Admin` : 'GharCart Admin';
}

function toast(msg) {
  const t = app.querySelector('.toast');
  if (!t) return alert(msg);
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => t.classList.remove('show'), 3500);
}

// ---- Alerts (Web Push) ----
const sw = 'serviceWorker' in navigator ? navigator.serviceWorker.register('/admin/sw.js', { scope: '/admin/' }) : null;
sw?.then(async reg => { state.subscribed = Boolean(await reg.pushManager?.getSubscription()); if (state.ready) render(); });
navigator.serviceWorker?.addEventListener('message', e => { if (e.data === 'refresh') load(); });
const keyBytes = k => Uint8Array.from(atob(k.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
async function turnOnAlerts() {
  if (await Notification.requestPermission() !== 'granted') return render();
  const reg = await sw;
  const sub = await reg.pushManager.getSubscription() || await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: keyBytes(state.push) });
  await api('push', { subscription: sub.toJSON() });
  state.subscribed = true;
  render();
  toast('Alerts are on. Sending a test alert…');
  const r = await api('push-test', {});
  if (r.problems?.length) toast(`Alert not delivered: ${r.problems[0]}`);
}

// Inside the Android app: the app hands over its Expo token, which is saved once the owner is signed in.
async function saveAppPush() {
  if (!state.ready || !state.appPush?.token || state.appPushSaved === state.appPush.token) return;
  await api('push', { expoToken: state.appPush.token });
  state.appPushSaved = state.appPush.token;
  state.subscribed = true;
  render();
}
addEventListener('expo-push', e => { state.appPush = e.detail; saveAppPush().catch(err => toast(err.message)); if (state.ready) render(); });

addEventListener('beforeinstallprompt', e => { e.preventDefault(); state.install = e; if (state.ready) render(); });

// ---- Actions ----
app.addEventListener('click', async e => {
  const t = e.target.closest('button, a');
  if (!t) return;
  const d = t.dataset;
  try {
    if (d.tab) { state.tab = d.tab; state.q = ''; scrollTo(0, 0); return render(); }
    if (d.filter) { state.filter = d.filter; return render(); }
    if (d.open) { state.open = state.open === d.open ? '' : d.open; history.replaceState(null, '', state.open ? '#' + state.open : '#'); return render(); }
    if (d.period) { state.period = d.period; state.week = 0; return render(); }
    if (d.week) { state.week = Math.min(0, state.week + +d.week); return render(); }
    if (d.ordersOf) { Object.assign(state, { tab: 'orders', filter: 'all', q: d.ordersOf }); return render(); }
    if ('refresh' in d) { await load(); return toast('Up to date'); }
    if ('alerts' in d) return await turnOnAlerts();
    if ('test' in d) {
      toast('Sending a test alert…');
      const r = await api('push-test', {});
      return toast(r.problems?.length ? `Alert not delivered: ${r.problems[0]}` : r.sent ? `Test alert sent to ${r.sent} device${r.sent > 1 ? 's' : ''}` : 'No phone is signed up for alerts yet. Open the app and allow notifications.');
    }
    if ('install' in d) { state.install.prompt(); state.install = null; return render(); }
    if ('logout' in d) { await api('logout', {}); state.ready = false; return login(); }
    if (d.status) {
      if (state.busy) return;
      if (d.status === 'cancelled' && !confirm(`Cancel order ${d.id}?`)) return;
      state.busy = true;
      t.disabled = true;
      const updated = await api('status', { id: d.id, status: d.status });
      state.orders = state.orders.map(o => o.id === updated.id ? updated : o);
      render();
      toast(`Order ${updated.id}: ${LABEL[updated.status]}`);
    }
  } catch (err) {
    if (err.status === 401) { state.ready = false; return login('Please sign in again.'); }
    toast(err.message);
    render();
  } finally { state.busy = false; }
});
app.addEventListener('input', e => {
  if (!e.target.matches('[data-search]')) return;
  state.q = e.target.value;
  const pos = e.target.selectionStart;
  render();
  const box = app.querySelector('[data-search]');
  box.focus();
  box.setSelectionRange(pos, pos);
});
// ponytail: refreshes when the app is opened or an alert arrives, not on a timer, to keep storage reads low.
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && state.ready) load(); });
load().then(() => state.open && document.getElementById(state.open)?.scrollIntoView({ block: 'center' }));
