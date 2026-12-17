import http from 'node:http';
import { readFileSync, readdirSync, existsSync, mkdirSync } from 'node:fs';
import { appendFile, readFile } from 'node:fs/promises';
import { randomBytes, createHash, createHmac, timingSafeEqual } from 'node:crypto';
import { join, extname } from 'node:path';
import { put, list, get, del } from '@vercel/blob';
import webpush from 'web-push';
import { waitUntil } from '@vercel/functions';
import * as views from './views.js';
import { faqs, faqsRoman, policies } from './pages.js';

const env = process.env;
const root = import.meta.dirname;
const siteUrl = env.SITE_URL || (env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${env.VERCEL_PROJECT_PRODUCTION_URL}` : '');
const products = JSON.parse(readFileSync(join(root, 'products.json'), 'utf8'));
const dataDir = env.DATA_DIR || join(root, 'data');
const localFile = kind => join(dataDir, kind + '.jsonl');
// On Vercel the disk is read-only, so orders go to a private Blob store instead of a file.
const useBlob = Boolean(env.BLOB_READ_WRITE_TOKEN || env.BLOB_STORE_ID);
const canSave = useBlob || !env.VERCEL;
if (canSave && !useBlob) mkdirSync(dataDir, { recursive: true });

// Only files that exist in public/ at startup can be served, so URLs can't reach anything else.
// (Vercel serves public/ itself, so the folder is absent there.)
const publicDir = join(root, 'public');
const files = new Set((existsSync(publicDir) ? readdirSync(publicDir, { recursive: true }) : []).map(f => '/' + f.replaceAll('\\', '/')));
const types = { '.webmanifest': 'application/manifest+json', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.svg': 'image/svg+xml', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp' };

const clean = (v, max) => (typeof v === 'string' ? v : '').replace(/\s+/g, ' ').trim().slice(0, max);

// Pakistani mobile in any common format -> 923XXXXXXXXX
export function normalisePhone(raw) {
  const m = clean(raw, 30).replace(/\D/g, '').match(/^(?:0092|92|0)?(3\d{9})$/);
  return m ? '92' + m[1] : null;
}

// Prices always come from products.json, never from the browser.
function buildOrder(input) {
  const o = {
    name: clean(input?.name, 80), phone: normalisePhone(input?.phone), address: clean(input?.address, 200),
    city: clean(input?.city, 60), postal: clean(input?.postal, 10), note: clean(input?.note, 200),
  };
  if (o.name.length < 2) return { error: 'Please enter your full name.' };
  if (!o.phone) return { error: 'Please enter a Pakistani mobile number, like 0300 1234567.' };
  if (o.address.length < 8) return { error: 'Please enter your full address.' };
  if (o.city.length < 2) return { error: 'Please enter your city.' };
  const cart = input.cart && typeof input.cart === 'object' ? input.cart : {};
  o.items = products.filter(p => Object.hasOwn(cart, p.slug)).map(p => ({ name: p.name, price: p.price, qty: cart[p.slug] }));
  if (!o.items.length) return { error: 'Your cart is empty.' };
  if (o.items.some(i => !Number.isInteger(i.qty) || i.qty < 1 || i.qty > 10)) return { error: 'You can order 1 to 10 of each product.' };
  o.total = o.items.reduce((sum, i) => sum + i.price * i.qty, 0);
  return { order: { id: 'GC-' + randomBytes(4).toString('hex').toUpperCase(), at: new Date().toISOString(), ...o } };
}

const blobOptions = { access: 'private', addRandomSuffix: false, allowOverwrite: true, contentType: 'application/json' };
async function putJson(path, obj) {
  // A storage call can stall; each path is fixed, so retrying never duplicates anything.
  for (let attempt = 1; ; attempt++) {
    try {
      return await put(path, JSON.stringify(obj), { ...blobOptions, abortSignal: AbortSignal.timeout(6000) });
    } catch (e) {
      console.error(`Saving ${path}, attempt ${attempt} failed:`, e.message);
      if (attempt === 3) throw e;
    }
  }
}
// Blobs only change when re-uploaded, so a warm server keeps what it has read and skips unchanged ones.
const blobCache = new Map();
async function readBlobs(prefix) {
  const blobs = [];
  let cursor;
  do {
    const page = await list({ prefix, cursor });
    blobs.push(...page.blobs);
    cursor = page.hasMore ? page.cursor : undefined;
  } while (cursor);
  return Promise.all(blobs.sort((a, b) => b.pathname.localeCompare(a.pathname)).map(async b => {
    const hit = blobCache.get(b.pathname);
    if (hit?.at === String(b.uploadedAt)) return hit.data;
    const data = { ...await new Response((await get(b.pathname, { access: 'private', useCache: false })).stream).json(), _path: b.pathname };
    blobCache.set(b.pathname, { at: String(b.uploadedAt), data });
    return data;
  }));
}
const appendLocal = (kind, rec) => appendFile(localFile(kind), JSON.stringify(rec) + '\n');
async function readLocal(kind, key) {
  if (!existsSync(localFile(kind))) return [];
  const byKey = new Map();
  for (const line of (await readFile(localFile(kind), 'utf8')).split('\n').filter(Boolean)) {
    const rec = JSON.parse(line);
    byKey.set(rec[key], { ...byKey.get(rec[key]), ...rec });
  }
  return [...byKey.values()].reverse();
}

const orderPath = o => `orders/${o.at}-${o.id}.json`;
const saveOrder = o => useBlob ? putJson(orderPath(o), o) : appendLocal('orders', o);
// ponytail: read-change-write of one order file; two edits in the same instant can lose one. Use a database if several people manage orders.
async function updateOrder(o, patch) {
  if (!useBlob) return appendLocal('orders', { id: o.id, ...patch });
  const current = await new Response((await get(orderPath(o), { access: 'private', useCache: false })).stream).json();
  await putJson(orderPath(o), { ...current, ...patch });
}

async function sendWhatsApp(o) {
  const values = [o.id, o.name, '+' + o.phone, `${o.address}, ${o.city} ${o.postal}`.trim(),
    o.items.map(i => `${i.qty} x ${i.name}`).join(', '), views.rs(o.total), o.note || 'None'];
  const res = await fetch(`https://graph.facebook.com/${env.WA_API_VERSION || 'v23.0'}/${env.WA_PHONE_NUMBER_ID}/messages`, {
    method: 'POST', signal: AbortSignal.timeout(15000),
    headers: { Authorization: `Bearer ${env.WA_TOKEN}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      messaging_product: 'whatsapp', to: env.WA_TO, type: 'template',
      template: {
        name: env.WA_TEMPLATE || 'new_order', language: { code: env.WA_TEMPLATE_LANG || 'en' },
        components: [{ type: 'body', parameters: values.map(text => ({ type: 'text', text })) }],
      },
    }),
  });
  if (!res.ok) throw new Error(`${res.status} ${(await res.text()).slice(0, 500)}`);
}

async function alertOwner(o) {
  let alert = 'not set up';
  if (env.WA_TO && env.WA_TOKEN && env.WA_PHONE_NUMBER_ID) {
    for (const wait of [0, 2000, 10000]) {
      await new Promise(r => setTimeout(r, wait));
      try { await sendWhatsApp(o); alert = 'sent'; break; }
      catch (e) { alert = 'FAILED'; console.error(`WhatsApp alert for ${o.id} failed:`, e.message); }
    }
  }
  await updateOrder(o, { alert });
}

// Phone notifications for the admin app (Web Push). Keys come from `npx web-push generate-vapid-keys`.
const canPush = Boolean(env.VAPID_PUBLIC_KEY && env.VAPID_PRIVATE_KEY);
if (canPush) webpush.setVapidDetails(env.VAPID_SUBJECT || siteUrl || 'https://gharcart.example', env.VAPID_PUBLIC_KEY, env.VAPID_PRIVATE_KEY);
const pushKey = id => createHash('sha256').update(id).digest('hex').slice(0, 32);
const EXPO_TOKEN = /^Expo(nent)?PushToken\[[\w-]+\]$/;
const readSubs = async () => (useBlob ? await readBlobs('push/') : await readLocal('push', 'key')).filter(s => !s.gone);
// A subscription is either a browser one (Web Push) or the Android app's Expo token.
async function saveSub(sub) {
  const at = new Date().toISOString();
  const rec = sub.expo ? { key: pushKey(sub.expo), expo: sub.expo, at } : { key: pushKey(sub.endpoint), endpoint: sub.endpoint, keys: { p256dh: sub.keys.p256dh, auth: sub.keys.auth }, at };
  return useBlob ? putJson(`push/${rec.key}.json`, rec) : appendLocal('push', rec);
}
const dropSub = s => useBlob ? del(`push/${s.key}.json`) : appendLocal('push', { key: s.key, gone: true });
// Expo's push service needs no key from us; Android delivery needs Firebase set up in the Expo project.
const expoProblems = []; // ticket errors from the latest send, shown by the test button
async function notifyExpo(subs, payload) {
  expoProblems.length = 0;
  notifyExpo.ids = [];
  if (!subs.length) return 0;
  try {
    const res = await fetch('https://exp.host/--/api/v2/push/send', {
      method: 'POST', signal: AbortSignal.timeout(10000), headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(subs.map(s => ({ to: s.expo, title: payload.title, body: payload.body, data: { url: payload.url }, sound: 'default', priority: 'high', channelId: 'orders' }))),
    });
    const tickets = (await res.json()).data || [];
    await Promise.all(tickets.map((t, i) => t.details?.error === 'DeviceNotRegistered' && dropSub(subs[i])));
    tickets.filter(t => t.status === 'error').forEach(t => { console.error('Expo push failed:', t.message); expoProblems.push(t.message); });
    notifyExpo.ids = tickets.filter(t => t.status === 'ok').map(t => t.id);
    return notifyExpo.ids.length;
  } catch (e) {
    console.error('Expo push failed:', e.message);
    expoProblems.push(e.message);
    return 0;
  }
}
async function notifyAdmins(payload) {
  const subs = await readSubs();
  let delivered = await notifyExpo(subs.filter(s => s.expo), payload);
  if (!canPush) return delivered;
  await Promise.all(subs.filter(s => !s.expo).map(async s => {
    try {
      await webpush.sendNotification(s, JSON.stringify(payload), { TTL: 86400, urgency: 'high', timeout: 10000 });
      delivered++;
    } catch (e) {
      console.error('Push failed:', e.statusCode || e.message);
      // 404/410: the phone removed this subscription, so stop sending to it.
      if (e.statusCode === 404 || e.statusCode === 410) await dropSub(s);
    }
  }));
  return delivered;
}
const orderNotice = o => ({ title: `New order ${o.id}`, body: `${o.name}, ${o.city}: ${views.rs(o.total)}`, url: `/admin/#${o.id}`, tag: o.id });

// ponytail: reads every order file on each admin refresh (cached while the server is warm); move to a database past a few thousand orders.
async function readOrders() {
  const rows = useBlob ? await readBlobs('orders/') : await readLocal('orders', 'id');
  return rows.map(({ _path, ...o }) => ({ alert: 'pending', status: 'new', history: [], ...o })).sort((a, b) => b.at.localeCompare(a.at));
}

export const STATUSES = ['new', 'progress', 'completed', 'cancelled'];

// Admin sign-in: a signed cookie that lasts 30 days. Changing ADMIN_PASSWORD signs everyone out.
const same = (a, b) => timingSafeEqual(createHash('sha256').update(a).digest(), createHash('sha256').update(b).digest());
const sign = exp => createHmac('sha256', 'gharcart-admin:' + env.ADMIN_PASSWORD).update(String(exp)).digest('base64url');
function isAdmin(req) {
  const m = /(?:^|;\s*)gc_admin=(\d+)\.([\w-]+)/.exec(req.headers.cookie || '');
  return Boolean(env.ADMIN_PASSWORD && m && +m[1] > Date.now() && same(sign(m[1]), m[2]));
}
const cookie = (req, value, maxAge) => `gc_admin=${value}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${maxAge}${req.headers['x-forwarded-proto'] === 'https' || env.VERCEL ? '; Secure' : ''}`;
// ponytail: in-memory limit of 10 wrong passwords per address per 15 min; per-instance, fine for one owner.
const tries = new Map();
function lockedOut(req) {
  const ip = String(req.headers['x-forwarded-for'] || req.socket.remoteAddress).split(',')[0].trim();
  const cutoff = Date.now() - 900_000;
  const list = (tries.get(ip) || []).filter(t => t > cutoff);
  tries.set(ip, list);
  return { blocked: list.length >= 10, fail: () => list.push(Date.now()) };
}

// ponytail: in-memory limit of 3 orders per phone per 10 min; add a CAPTCHA if bots start rotating numbers.
const recent = new Map();
function tooMany(phone) {
  const cutoff = Date.now() - 600_000;
  for (const [k, times] of recent) if (times.at(-1) < cutoff) recent.delete(k);
  const times = (recent.get(phone) || []).filter(t => t > cutoff);
  if (times.length >= 3) return true;
  recent.set(phone, [...times, Date.now()]);
  return false;
}

async function readJson(req) {
  const chunks = [];
  let size = 0;
  for await (const c of req) {
    if ((size += c.length) > 20_000) throw new Error('too big');
    chunks.push(c);
  }
  return JSON.parse(Buffer.concat(chunks).toString());
}

async function handle(req, res) {
  const send = (status, type, body, headers = {}) => {
    res.writeHead(status, { 'Content-Type': type, 'X-Content-Type-Options': 'nosniff', 'X-Frame-Options': 'SAMEORIGIN', 'Referrer-Policy': 'strict-origin-when-cross-origin', ...headers });
    res.end(req.method === 'HEAD' ? undefined : body);
  };
  const html = (body, status = 200, headers) => send(status, 'text/html; charset=utf-8', body, headers);
  const json = (status, body, headers) => send(status, 'application/json', JSON.stringify(body), headers);
  const path = req.url.split('?')[0];

  if (path === '/api/orders' && req.method === 'POST') {
    let input;
    try { input = await readJson(req); } catch { return json(400, { error: 'We could not read that order. Please try again.' }); }
    if (input?.website) return json(400, { error: 'We could not place that order.' });
    const { order, error } = buildOrder(input);
    if (error) return json(400, { error });
    if (!canSave) return json(503, { error: 'Ordering is not open yet. Please come back soon.' });
    if (tooMany(order.phone)) return json(429, { error: 'You have placed several orders just now. Please wait 10 minutes.' });
    await saveOrder(order); // saved first, so a WhatsApp problem can never lose an order
    waitUntil(Promise.all([alertOwner(order), notifyAdmins(orderNotice(order))]).catch(e => console.error(e)));
    json(201, { id: order.id, total: order.total });
    return;
  }
  if (path.startsWith('/api/admin/')) return admin(req, path, json);
  if (req.method !== 'GET' && req.method !== 'HEAD') return json(405, { error: 'Not allowed' });
  if (path === '/') return html(views.home(products, siteUrl));
  if (path === '/checkout') return html(views.checkout(products));
  if (path === '/api/knowledge') return json(200, { products, faqs, faqsRoman, policies });
  if (path === '/faqs') return html(views.faqPage(products));
  if (Object.hasOwn(policies, path)) return html(views.policyPage(products, path));
  if (path === '/admin' || path === '/orders') return send(301, 'text/plain', 'Moved', { Location: '/admin/' });
  if (path === '/admin/') return html(views.admin(), 200, { 'Cache-Control': 'no-store' });
  const p = products.find(p => path === `/products/${p.slug}`);
  if (p) return html(views.product(products, p, siteUrl));
  if (files.has(path) && types[extname(path)]) return send(200, types[extname(path)], await readFile(join(root, 'public', path)), { 'Cache-Control': 'no-cache' });
  html(views.notFound(products), 404);
}

async function admin(req, path, json) {
  if (!env.ADMIN_PASSWORD) return json(503, { error: 'The admin app is off. Set ADMIN_PASSWORD to turn it on.' });
  if (req.method === 'POST' && !String(req.headers['content-type']).startsWith('application/json')) return json(415, { error: 'Send JSON' });
  const body = req.method === 'POST' ? await readJson(req).catch(() => ({})) : {};
  const nostore = { 'Cache-Control': 'no-store' };
  if (path === '/api/admin/login' && req.method === 'POST') {
    const gate = lockedOut(req);
    if (gate.blocked) return json(429, { error: 'Too many wrong passwords. Try again in 15 minutes.' });
    if (typeof body.password !== 'string' || !same(body.password, env.ADMIN_PASSWORD)) { gate.fail(); return json(401, { error: 'Wrong password.' }); }
    const exp = Date.now() + 30 * 864e5;
    return json(200, { ok: true }, { 'Set-Cookie': cookie(req, `${exp}.${sign(exp)}`, 30 * 86400) });
  }
  if (path === '/api/admin/logout' && req.method === 'POST') return json(200, { ok: true }, { 'Set-Cookie': cookie(req, '', 0) });
  if (!isAdmin(req)) return json(401, { error: 'Please sign in.' });
  if (path === '/api/admin/orders' && req.method === 'GET') return json(200, { orders: await readOrders(), statuses: STATUSES, push: canPush ? env.VAPID_PUBLIC_KEY : null }, nostore);
  if (path === '/api/admin/status' && req.method === 'POST') {
    if (!STATUSES.includes(body.status)) return json(400, { error: 'Unknown status.' });
    const o = (await readOrders()).find(o => o.id === body.id);
    if (!o) return json(404, { error: 'Order not found.' });
    const history = [...o.history, { status: body.status, at: new Date().toISOString() }];
    await updateOrder(o, { status: body.status, history });
    return json(200, { ...o, status: body.status, history });
  }
  if (path === '/api/admin/push' && req.method === 'POST') {
    if (body.expoToken !== undefined) {
      if (typeof body.expoToken !== 'string' || !EXPO_TOKEN.test(body.expoToken)) return json(400, { error: 'Bad app token.' });
      await saveSub({ expo: body.expoToken });
      return json(200, { ok: true });
    }
    const sub = body.subscription;
    if (!canPush) return json(503, { error: 'Notifications are not set up on the server yet.' });
    if (!/^https:\/\//.test(sub?.endpoint) || typeof sub.keys?.p256dh !== 'string' || typeof sub.keys?.auth !== 'string') return json(400, { error: 'Bad subscription.' });
    await saveSub(sub);
    return json(200, { ok: true });
  }
  if (path === '/api/admin/push-test' && req.method === 'POST') {
    const sent = await notifyAdmins({ title: 'GharCart notifications are on', body: 'You will get a message like this for every new order.', url: '/admin/', tag: 'test' });
    const subs = await readSubs();
    // Expo accepting a message is not delivery: Google's answer comes back a few seconds later as a receipt.
    const problems = [...expoProblems];
    for (let i = 0; i < 4 && notifyExpo.ids.length && !problems.length; i++) {
      await new Promise(r => setTimeout(r, 2500));
      try {
        const res = await fetch('https://exp.host/--/api/v2/push/getReceipts', { method: 'POST', signal: AbortSignal.timeout(8000), headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify({ ids: notifyExpo.ids }) });
        const receipts = Object.values((await res.json()).data || {});
        receipts.filter(r => r.status === 'error').forEach(r => problems.push(`${r.details?.error || 'Error'}: ${r.message}`));
        if (receipts.length === notifyExpo.ids.length) break;
      } catch (e) { problems.push(e.message); }
    }
    return json(200, { sent, appPhones: subs.filter(s => s.expo).length, browsers: subs.filter(s => !s.expo).length, problems });
  }
  return json(404, { error: 'Not found' });
}

export const listener = (req, res) => handle(req, res).catch(e => {
  console.error(e);
  if (!res.headersSent) res.writeHead(500, { 'Content-Type': 'application/json' });
  res.end('{"error":"Something went wrong on our side. Please try again."}');
});

export const server = http.createServer(listener);

if (import.meta.main) server.listen(env.PORT || 3000, () => console.log(`GharCart running on http://localhost:${env.PORT || 3000}`));
