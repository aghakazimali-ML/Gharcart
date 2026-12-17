import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import webpush from 'web-push';
const keys = webpush.generateVAPIDKeys(), pushed = [];
webpush.sendNotification = async (sub, payload) => { pushed.push({ sub, payload: JSON.parse(payload) }); };
Object.assign(process.env, { DATA_DIR: mkdtempSync(join(tmpdir(), 'gc-')), ADMIN_PASSWORD: 'test', VAPID_PUBLIC_KEY: keys.publicKey, VAPID_PRIVATE_KEY: keys.privateKey, WA_TO: '923000000000', WA_TOKEN: 't', WA_PHONE_NUMBER_ID: '1' });
const { server, normalisePhone } = await import('./server.js');
const realFetch = fetch, sent = [];
let failNext = false;
const expoSent = [];
let receiptError = false;
globalThis.fetch = (url, opts) => {
  if (String(url) === 'https://exp.host/--/api/v2/push/send') {
    const msgs = JSON.parse(opts.body);
    expoSent.push(...msgs);
    return Promise.resolve(Response.json({ data: msgs.map(() => ({ status: 'ok', id: 'x' })) }));
  }
  if (String(url) === 'https://exp.host/--/api/v2/push/getReceipts') {
    const { ids } = JSON.parse(opts.body);
    return Promise.resolve(Response.json({ data: Object.fromEntries(ids.map(id => [id, receiptError ? { status: 'error', message: 'bad key', details: { error: 'InvalidCredentials' } } : { status: 'ok' }])) }));
  }
  if (!String(url).startsWith('https://graph.facebook.com/')) return realFetch(url, opts);
  if (failNext) { failNext = false; return Promise.resolve(new Response('down', { status: 500 })); }
  sent.push(JSON.parse(opts.body));
  return Promise.resolve(new Response('{}'));
};
await new Promise(r => server.listen(0, r));
test.after(() => { server.close(); server.closeAllConnections(); });
const base = `http://localhost:${server.address().port}`;
const good = { name: 'Test <b>Buyer</b>', phone: '0300-1234567', address: 'House 1,\nStreet 2', city: 'Lahore', cart: { 'heating-belt': 2, 'eyebrow-trimmer': 1 }, total: 1 };
let session = '';
const admin = (path, body) => fetch(base + '/api/admin/' + path, body ? { method: 'POST', headers: { 'Content-Type': 'application/json', Cookie: session }, body: JSON.stringify(body) } : { headers: { Cookie: session } });
const post = body => fetch(base + '/api/orders', { method: 'POST', body: JSON.stringify(body) });

test('admin sign-in', async () => {
  assert.equal((await admin('orders')).status, 401);
  assert.equal((await admin('login', { password: 'nope' })).status, 401);
  const res = await admin('login', { password: 'test' });
  assert.equal(res.status, 200);
  session = res.headers.get('set-cookie').split(';')[0];
  assert.match(res.headers.get('set-cookie'), /HttpOnly; SameSite=Strict/);
  assert.equal((await admin('orders')).status, 200);
  const forged = session.replace(/.$/, c => c === 'A' ? 'B' : 'A');
  assert.equal((await fetch(base + '/api/admin/orders', { headers: { Cookie: forged } })).status, 401);
  assert.equal((await fetch(base + '/api/admin/status', { method: 'POST', headers: { Cookie: session }, body: '{}' })).status, 415);
});

test('new orders send a phone alert, and statuses can change', async () => {
  const sub = { endpoint: 'https://push.example/abc', keys: { p256dh: 'p', auth: 'a' } };
  assert.equal((await admin('push', { subscription: { endpoint: 'http://bad' } })).status, 400);
  assert.equal((await admin('push', { subscription: sub })).status, 200);
  assert.equal((await admin('push', { expoToken: 'not-a-token' })).status, 400);
  assert.equal((await admin('push', { expoToken: 'ExponentPushToken[abc123]' })).status, 200);
  const { id } = await (await post({ ...good, phone: '03334445556' })).json();
  await new Promise(r => setTimeout(r, 200));
  const alert = pushed.find(p => p.payload.tag === id);
  assert.equal(alert.sub.endpoint, sub.endpoint);
  assert.equal(alert.payload.body, 'Test <b>Buyer</b>, Lahore: Rs 5,770');
  const app = expoSent.find(m => m.data.url === `/admin/#${id}`);
  assert.equal(app.to, 'ExponentPushToken[abc123]');
  assert.equal(app.channelId, 'orders');
  assert.equal((await admin('status', { id, status: 'shipped' })).status, 400);
  assert.equal((await admin('status', { id: 'GC-NOPE', status: 'completed' })).status, 404);
  let test = await (await admin('push-test', {})).json();
  assert.deepEqual([test.appPhones, test.problems], [1, []]);
  receiptError = true;
  test = await (await admin('push-test', {})).json();
  assert.deepEqual(test.problems, ['InvalidCredentials: bad key']);
  receiptError = false;
  for (const s of ['progress', 'completed']) assert.equal((await (await admin('status', { id, status: s })).json()).status, s);
  const o = (await (await admin('orders')).json()).orders.find(o => o.id === id);
  assert.equal(o.status, 'completed');
  assert.deepEqual(o.history.map(h => h.status), ['progress', 'completed']);
});

test('phone formats', () => {
  for (const p of ['03001234567', '+92 300 1234567', '0092 3001234567', '3001234567']) assert.equal(normalisePhone(p), '923001234567');
  for (const p of ['', '12345', '0421234567', null]) assert.equal(normalisePhone(p), null);
});

test('order is priced by the server, saved, and sent to WhatsApp with full details', async () => {
  const res = await post(good);
  assert.equal(res.status, 201);
  const { id, total } = await res.json();
  assert.equal(total, 2190 * 2 + 1390);
  await new Promise(r => setTimeout(r, 200));
  const msg = sent.find(m => m.template.components[0].parameters[0].text === id);
  assert.equal(msg.to, '923000000000');
  assert.deepEqual(msg.template.components[0].parameters.map(p => p.text),
    [id, 'Test <b>Buyer</b>', '+923001234567', 'House 1, Street 2, Lahore', '2 x Rechargeable Heating Belt, 1 x 2-in-1 Eyebrow & Face Trimmer', 'Rs 5,770', 'None']);
  const { orders } = await (await admin('orders')).json();
  const saved = orders.find(o => o.id === id);
  assert.equal(saved.alert, 'sent');
  assert.equal(saved.status, 'new');
  assert.equal(saved.name, 'Test <b>Buyer</b>'); // stored as typed; the admin app escapes it when showing it
});

test('WhatsApp failure is retried', async () => {
  failNext = true;
  const before = sent.length;
  assert.equal((await post({ ...good, phone: '03111111111' })).status, 201);
  await new Promise(r => setTimeout(r, 2500));
  assert.equal(sent.length, before + 1);
});

test('bad orders are refused', async () => {
  for (const bad of [{ phone: '123' }, { name: '' }, { cart: {} }, { cart: { 'heating-belt': -1 } }, { cart: { 'heating-belt': 1.5 } }, { cart: { nope: 1 } }, { website: 'spam' }])
    assert.equal((await post({ ...good, ...bad })).status, 400, JSON.stringify(bad));
  assert.equal((await post(null)).status, 400);
});

test('repeat orders are limited', async () => {
  const codes = [];
  for (let i = 0; i < 4; i++) codes.push((await post({ ...good, phone: '03222222222' })).status);
  assert.deepEqual(codes, [201, 201, 201, 429]);
});

test('admin app and private files are protected', async () => {
  const old = await fetch(base + '/orders', { redirect: 'manual' });
  assert.equal(old.headers.get('location'), '/admin/');
  const shell = await (await fetch(base + '/admin/')).text();
  assert.ok(shell.includes('/admin/app.js') && !shell.includes('GC-'));
  for (const p of ['/.env', '/data/orders.jsonl', '/%2e%2e/server.js', '/products.json']) assert.equal((await fetch(base + p)).status, 404);
});

test('footer pages exist and are linked', async () => {
  const home = await (await fetch(base + '/')).text();
  for (const p of ['/faqs', '/privacy-policy', '/refund-policy']) {
    assert.ok(home.includes(`href="${p}"`));
    assert.equal((await fetch(base + p)).status, 200);
  }
  assert.equal(home.split('<details>').length - 1, 4);
});

test('shop helper answers from the shop text', async () => {
  const { answer } = await import('./public/chat.js');
  const k = await (await fetch(base + '/api/knowledge')).json();
  const cases = [
    ['How much is the heating belt?', /Rs 2,190/], ['trimmer kitne ka hai', /qeemat Rs 1,390/], ['Price?', /Stand is Rs 2,190/, '4-in-1-stand'],
    ['what do you sell', /Wrist Blood Pressure Monitor, Rs 2,990/], ['bp monitor', /Wrap the cuff/], ['Do you take card or jazzcash?', /cash when your parcel/],
    ['how many days for delivery to Karachi', /depends on your city/], ['delivery charges?', /free anywhere/], ['my belt is broken', /within 7 days/],
    ['wapis kar sakta hoon?', /7 din/], ['I changed my mind', /only for damaged/], ['what colour is the stand', /Grey/], ['belt battery', /Rechargeable battery/],
    ['how do I use the trimmer', /1\. Start with clean/], ['how to use it', /Which product/], ['can I wear the belt while pregnant', /Ask a doctor/],
    ['where is my order', /cannot see orders/], ['cancel my order', /not sent it yet/], ['do you sell my data', /do not sell/], ['is there a warranty', /no separate warranty/],
    ['I have chest pain', /1122/], ['salam', /Walaikum/], ['who won the cricket match', /do not know that one/], ['قیمت', /Rs 2,990/], ['stand price and refund', /7 days[\s\S]*Rs 2,190/],
  ];
  for (const [q, want, page] of cases) assert.match(answer(q, k, page).text, want, q);
  for (const [, list] of k.faqs) for (const [q, a] of list) assert.equal(answer(q, k).text, a);
  assert.equal(answer('how much', k, answer('tell me about the stand', k).product).text.includes('Rs 2,190'), true);
});

test('shop helper replies in Roman Urdu', async () => {
  const { answer } = await import('./public/chat.js');
  const k = await (await fetch(base + '/api/knowledge')).json();
  const cases = [
    ['Aap kya bechte hain?', /Hamare paas 4/], ['Paise kaise dein?', /rider ko cash/], ['Delivery kitne din mein hogi?', /shehar par/], ['Kharab product wapis hoga?', /7 din/],
    ['delivery ke kitne paise hain', /^Pooray Pakistan mein delivery free hai\.$/], ['belt ke kitne paise', /Rs 2,190/], ['belt kaise istemal karein', /1\. Pehli dafa/], ['trimmer use kaise karna hai', /1\. Jild/], ['kaise use karun', /kis product/],
    ['stand ka rang kya hai', /Rang: Grey/], ['bp monitor ka wazan kitna hai', /Wazan: Taqreeban 110 g/], ['kya belt hamla pehen sakti hai', /doctor se poochein/],
    ['mera order kahan hai', /order number/], ['order cancel karna hai', /bheja na ho/], ['order kaise karun', /checkout par/], ['kya parcel khol kar dekh sakte hain', /Pehle parcel/],
    ['warranty hai?', /7 din/], ['discount milega?', /koi aur discount/], ['trimmer ke box mein kya hai', /Box mein: Trimmer/], ['mausam kaisa hai', /maloom nahi/], ['شکریہ', /shukriya/], ['belt ke baare mein batao', /Belt pehnein/],
  ];
  for (const [q, want] of cases) { const r = answer(q, k); assert.match(r.text, want, q); assert.equal(r.lang, 'ur', q); }
  assert.equal(answer('stand price', k, null, 'ur').lang, 'ur');           // short, neutral: keep the language in use
  assert.equal(answer('How do I pay?', k, null, 'ur').lang, 'en');
  for (const [, list] of k.faqs) for (const [q] of list) assert.ok(k.faqsRoman[q], `no Roman Urdu answer: ${q}`);
  for (const p of k.products) {
    assert.deepEqual(Object.keys(p.roman.specs), Object.keys(p.specs));
    assert.equal(p.roman.steps.length, p.steps.length);
    assert.equal(!!p.roman.note, !!p.note);
  }
});

test('regular prices and savings are shown', async () => {
  const get = async p => (await fetch(base + p)).text();
  const belt = await get('/products/heating-belt');
  assert.match(belt, /Rs 2,190 <s>.*Rs 2,400<\/s>/);
  assert.match(belt, /Save Rs 210/);
  const home = await get('/');
  for (const save of ['Rs 210', 'Rs 310', 'Rs 409', 'Rs 160']) assert.ok(home.includes(`Save ${save}<`), save);
});
