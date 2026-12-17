import { mountChat } from './chat.js';

const $ = (s, el = document) => el.querySelector(s);
const products = JSON.parse($('#products').textContent);
const rs = n => 'Rs ' + n.toLocaleString('en-US');
const MAX = 10;

function load() {
  try {
    const saved = JSON.parse(localStorage.getItem('cart')) || {};
    return Object.fromEntries(products.filter(p => saved[p.slug] >= 1).map(p => [p.slug, Math.min(MAX, Math.floor(saved[p.slug]))]));
  } catch { return {}; }
}
let cart = load();
let placing = false;

function setQty(slug, qty) {
  if (qty > 0) cart[slug] = Math.min(MAX, qty); else delete cart[slug];
  try { localStorage.setItem('cart', JSON.stringify(cart)); } catch {}
  render();
}

function line(p) {
  const el = document.createElement('div');
  el.className = 'line';
  el.innerHTML = '<span class="photo"><img alt="" width="64" height="64"></span><div><strong></strong><div class="qty"><button type="button">−</button><output></output><button type="button">+</button></div></div><span class="sum"></span>';
  $('img', el).src = p.image;
  $('strong', el).textContent = p.name;
  $('output', el).textContent = cart[p.slug];
  $('.sum', el).textContent = rs(p.price * cart[p.slug]);
  el.querySelectorAll('button').forEach((b, i) => {
    b.dataset.key = p.slug + i;
    b.setAttribute('aria-label', `${i ? 'Add one' : 'Remove one'}: ${p.name}`);
    b.onclick = () => setQty(p.slug, cart[p.slug] + (i ? 1 : -1));
  });
  return el;
}

function render() {
  const inCart = products.filter(p => cart[p.slug]);
  const n = inCart.reduce((n, p) => n + cart[p.slug], 0);
  document.querySelectorAll('[data-count]').forEach(c => { c.textContent = n; c.hidden = !n; });
  const focused = document.activeElement?.dataset.key;
  const lines = $('[data-lines]');
  if (!lines) return;
  lines.replaceChildren(...inCart.map(line));
  if (!inCart.length) lines.innerHTML = '<p class="empty">Nothing here yet. <a href="/#shop">See the products</a></p>';
  if (focused) $(`[data-key="${focused}"]`)?.focus();
  $('[data-total]').textContent = rs(inCart.reduce((n, p) => n + p.price * cart[p.slug], 0));
  const foot = $('[data-foot]');
  if (foot) foot.hidden = !inCart.length;
  const submit = $('#order .btn');
  if (submit) submit.disabled = placing || !inCart.length;
}

const dialog = $('#cart');
const qty = $('#qty');
document.addEventListener('click', e => {
  if (dialog && e.target === dialog) return dialog.close();
  const t = e.target.closest('button, a');
  if (!t) return;
  t.closest('.menu')?.removeAttribute('open');
  if (t.closest('.tabs, .top') && t.matches('[data-open-cart]')) document.querySelector('.menu')?.removeAttribute('open');
  if (t.matches('[data-close-cart], #cart .empty a')) return dialog.close();
  if (t.matches('[data-open-cart]')) return dialog.showModal();
  if (t.dataset.photo) {
    Object.assign($('#photo'), { src: t.dataset.photo, alt: t.dataset.alt });
    document.querySelectorAll('[data-photo]').forEach(b => b.setAttribute('aria-pressed', b === t));
  }
  if (t.dataset.step) qty.value = Math.max(1, Math.min(MAX, +qty.value + +t.dataset.step));
  if (t.dataset.buy) {
    setQty(t.dataset.buy, Math.max(+qty.value, cart[t.dataset.buy] || 0));
    location.href = '/checkout';
  } else if (t.dataset.add) {
    setQty(t.dataset.add, (cart[t.dataset.add] || 0) + ('qty' in t.dataset ? +qty.value : 1));
    dialog.showModal();
  }
});

$('#order')?.addEventListener('submit', async e => {
  e.preventDefault();
  if (placing) return;
  const form = e.target, button = $('.btn', form), error = $('.error', form);
  const data = Object.fromEntries(new FormData(form));
  placing = true; button.disabled = true; button.textContent = 'Placing order…'; error.hidden = true;
  try {
    const res = await fetch('/api/orders', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...data, cart }) });
    const out = await res.json();
    if (!res.ok) throw new Error(out.error);
    cart = {};
    try { localStorage.removeItem('cart'); } catch {}
    const box = $('#checkout');
    box.className = 'done';
    box.innerHTML = '<h1 tabindex="-1">Order received</h1><p class="lead"></p><p>Cash to pay when the parcel arrives: <strong></strong></p><p><a class="btn" href="/">Back to the shop</a></p>';
    $('.lead', box).textContent = `Thank you, ${data.name}. Your order number is ${out.id}. We will message you on WhatsApp at ${data.phone} to confirm it.`;
    $('strong', box).textContent = rs(out.total);
    $('h1', box).focus();
    scrollTo(0, 0);
  } catch (err) {
    error.textContent = err instanceof TypeError || err instanceof SyntaxError ? 'We could not reach the shop. Check your internet and try again.' : err.message;
    error.hidden = false;
    placing = false; button.disabled = false; button.textContent = 'Place order';
  }
});

addEventListener('storage', () => { cart = load(); render(); });
addEventListener('pageshow', e => { if (e.persisted) { cart = load(); render(); } });
render();
mountChat();
