import { faqs, policies, UPDATED } from './pages.js';

export const STORE = 'GharCart';
export const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
export const rs = n => 'Rs ' + n.toLocaleString('en-US');

const page = (products, { title, description, body, image, origin = '', bare = false, current = '', cls = '' }) => `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
${image ? `<meta property="og:image" content="${esc(origin + image)}">` : ''}
<link rel="icon" href="/img/icon.svg">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Poppins:wght@400;500;600;700&display=swap">
<link rel="stylesheet" href="/style.css">
</head>
<body class="${cls}">
<a class="skip" href="#main">Skip to content</a>
<div class="bar"><p><span>Free delivery across Pakistan<i>•</i>Cash on delivery<i>•</i>Open and check before you pay<i>•</i>7-day returns for faulty or wrong items<i>•</i></span><span aria-hidden="true">Free delivery across Pakistan<i>•</i>Cash on delivery<i>•</i>Open and check before you pay<i>•</i>7-day returns for faulty or wrong items<i>•</i></span></p></div>
<header><div class="top">
  ${bare ? '' : `<details class="menu"><summary aria-label="Menu"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 6h18M3 12h18M3 18h12"/></svg></summary><div class="menu-list">
    <p>Shop</p>${products.map(p => `<a href="/products/${p.slug}">${esc(p.name)}</a>`).join('')}
    <p>Help</p><a href="/faqs">FAQs</a><a href="/refund-policy">Refund policy</a><a href="/privacy-policy">Privacy policy</a></div></details>`}
  <a class="logo" href="/">${STORE}</a>
  ${bare ? '<a class="back" href="/">Keep shopping</a>' : `<nav aria-label="Products">${products.map(p => `<a href="/products/${p.slug}"${p.slug === current ? ' aria-current="page"' : ''}>${esc(p.nav)}</a>`).join('')}</nav>
  <button class="cart-btn" data-open-cart><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 8h14l-1 12H6zM9 8a3 3 0 0 1 6 0"/></svg><span class="word">Cart</span><span class="badge" data-count>0</span><span class="sr"> items</span></button>`}
</div></header>
<main id="main">${body}</main>
<footer><div class="wrap">
  <div><a class="logo" href="/">${STORE}</a><p>Four useful things for your ghar. Free delivery and cash on delivery across Pakistan.</p></div>
  <nav aria-label="Shop"><h2>Shop</h2><ul>${products.map(p => `<li><a href="/products/${p.slug}">${esc(p.name)}</a></li>`).join('')}</ul></nav>
  <nav aria-label="Help"><h2>Help</h2><ul><li></li><li><a href="/faqs">FAQs</a></li><li><a href="/refund-policy">Refund policy</a></li><li><a href="/privacy-policy">Privacy policy</a></li></ul></nav>
</div></footer>
${bare ? '' : `<dialog id="cart" aria-labelledby="cart-title">
  <div class="cart-head"><h2 id="cart-title">Your cart</h2><button data-close-cart aria-label="Close cart">✕</button></div>
  <div data-lines></div>
  <div class="cart-foot" data-foot><p class="row"><span>Total</span><strong data-total></strong></p><a class="btn" href="/checkout">Go to checkout</a></div>
</dialog>`}
${bare ? '' : `<nav class="tabs" aria-label="Quick links">
  <a href="/#shop"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z"/></svg>Shop</a>
  <button data-open-cart><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 8h14l-1 12H6zM9 8a3 3 0 0 1 6 0"/></svg>Cart<span class="badge" data-count>0</span></button>
  <button data-chat-open aria-controls="chat" aria-expanded="false"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5h16v11H9l-5 4z"/></svg>Chat</button>
  <a href="/faqs"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM9.5 9a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.6V14M12 17v.1"/></svg>Help</a>
</nav>`}
<button class="chat-btn" data-chat-open aria-label="Chat with us" aria-expanded="false" aria-controls="chat"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5h16v11H9l-5 4z"/></svg><span>Chat with us</span></button>
<section id="chat" role="dialog" aria-labelledby="chat-title" hidden>
  <div class="chat-head"><h2 id="chat-title">Shop helper</h2><div class="langs" role="group" aria-label="Reply language"><button type="button" data-lang="en" aria-pressed="true">English</button><button type="button" data-lang="ur" aria-pressed="false">Roman Urdu</button></div><button data-chat-close aria-label="Close chat">✕</button></div>
  <div class="chat-log" data-chat-log role="log" aria-live="polite" tabindex="0" aria-label="Messages"></div>
  <div class="chips" data-chips></div>
  <form><input name="q" aria-label="Your question" placeholder="Type your question" maxlength="300" autocomplete="off"><button class="btn small">Send</button></form>
</section>
<script type="application/json" id="products">${JSON.stringify(products.map(p => ({ slug: p.slug, name: p.name, price: p.price, image: p.photos[0].src }))).replace(/</g, '\\u003c')}</script>
<script src="/app.js" type="module"></script>
</body>
</html>`;

// regularPrice is optional: only set it to a price the product is really sold at.
const onSale = p => p.regularPrice > p.price;
const price = p => `${rs(p.price)}${onSale(p) ? ` <s><span class="sr">Regular price </span>${rs(p.regularPrice)}</s>` : ''}`;
const saving = p => onSale(p) ? `<span class="save">Save ${rs(p.regularPrice - p.price)}</span>` : '';

const card = p => `<li class="card"><a href="/products/${p.slug}">
  <span class="photo"><img src="${esc(p.photos[0].src)}" alt="" loading="lazy">${saving(p)}</span>
  <h3>${esc(p.name)}</h3></a>
  <p>${esc(p.short)}</p>
  <div class="row"><span class="price">${price(p)}</span><button class="btn ghost small" data-add="${p.slug}" aria-label="Add to cart: ${esc(p.name)}">Add to cart</button></div>
</li>`;

const answer = ([q, a]) => `<details><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`;
const topQuestions = ['How do I pay?', 'Can I check the product first?', 'How will you confirm my order?', 'What if my product is faulty or wrong?'];
const questions = `<section id="questions" class="wrap faq"><div><h2>Questions</h2><p class="lead"><a href="/faqs">See all FAQs</a></p></div><div>
${faqs.flatMap(([, list]) => list).filter(([q]) => topQuestions.includes(q)).map(answer).join('')}
</div></section>`;

export const home = (products, origin) => page(products, {
  origin,
  title: `${STORE}: useful things for home, cash on delivery`,
  description: 'Health, beauty and desk products delivered across Pakistan. Pay cash when your parcel arrives.',
  image: '/img/stand-3.jpg',
  body: `
<section class="hero"><div class="wrap">
  <div class="intro">
    <p class="eyebrow">Free delivery across Pakistan</p>
    <h1>Everyday comfort, delivered to your door</h1>
    <p class="sub">Health, beauty and desk essentials. Open your parcel, check it, then pay the rider in cash.</p>
    <div class="cta"><a class="btn" href="#shop">Shop all products</a></div>
  </div>
  <ul class="mosaic">${products.map(p => `<li><a href="/products/${p.slug}"><img src="${esc(p.window)}" alt=""><span>${esc(p.nav)}<b>${rs(p.price)}</b></span></a></li>`).join('')}</ul>
</div></section>
<ul class="trust wrap">
  <li><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 6h11v9H3zM14 9h4l3 3v3h-7zM7 18a1.5 1.5 0 1 0 0 .1M17 18a1.5 1.5 0 1 0 0 .1"/></svg><span><strong>Free delivery</strong>Anywhere in Pakistan</span></li>
  <li><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 7h18v10H3zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM6 10v4M18 10v4"/></svg><span><strong>Cash on delivery</strong>Pay when it arrives</span></li>
  <li><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 8l9-4 9 4-9 4zM3 8v8l9 4 9-4V8M12 12v8"/></svg><span><strong>Check before you pay</strong>Open the parcel first</span></li>
  <li><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12a8 8 0 1 0 2.3-5.6M4 4v4h4"/></svg><span><strong>7-day returns</strong>For faulty or wrong items</span></li>
</ul>
<section id="shop" class="wrap"><div class="head"><h2>Shop all products</h2><p>${products.length} products, all on sale now</p></div><ul class="grid">${products.map(card).join('')}</ul></section>
<section class="wrap feature split"><figure><img src="/img/belt-3.jpg" alt="Woman relaxing on a sofa with a book" loading="lazy"></figure>
  <div><p class="eyebrow">Shop with confidence</p><h2>See it first. Then pay.</h2><p>Every order is confirmed with you on WhatsApp before it ships. When the rider arrives, open the parcel and check the product. If it is damaged or wrong, you can refuse it and pay nothing.</p><a class="btn ghost" href="/refund-policy">Read our refund policy</a></div></section>
${questions}`
});

export const product = (products, p, origin) => page(products, {
  title: `${p.name} | ${STORE}`, description: p.short, image: p.photos[0].src, origin, current: p.slug, cls: 'has-sticky',
  body: `
<div class="wrap">
<p class="crumb"><a href="/">Home</a> / ${esc(p.name)}</p>
<article class="product">
  <div class="gallery">
    <div class="stage"><img id="photo" src="${esc(p.photos[0].src)}" alt="${esc(p.photos[0].alt)}" fetchpriority="high"></div>
    ${p.photos.length > 1 ? `<div class="thumbs">${p.photos.map((f, i) => `<button type="button" data-photo="${esc(f.src)}" data-alt="${esc(f.alt)}" aria-pressed="${!i}" aria-label="Show photo ${i + 1}"><img src="${esc(f.src)}" alt=""></button>`).join('')}</div>` : ''}
    ${p.stockPhotos ? `<p class="caption">Photos are for illustration. Your product may look different. ${esc(p.photoNote || '')}</p>` : ''}
  </div>
  <div>
        <h1>${esc(p.name)}</h1>
    <p class="lead">${esc(p.short)}</p>
    <p class="price big">${price(p)} ${saving(p)}</p>
    <div class="buy">
      <div class="qty"><button type="button" data-step="-1" aria-label="Fewer">−</button><output id="qty" aria-label="Quantity">1</output><button type="button" data-step="1" aria-label="More">+</button></div>
      <button class="btn ghost" data-add="${p.slug}" data-qty>Add to cart</button>
      <button class="btn" data-buy="${p.slug}">Buy with cash on delivery</button>
    </div>
    <ul class="promise"><li><strong>Free delivery</strong> anywhere in Pakistan</li><li><strong>Cash on delivery:</strong> open the parcel and check it before you pay</li><li><strong>7-day returns</strong> for faulty or wrong items</li></ul>
    <p>${esc(p.description)}</p>
  </div>
</article>
<section class="feature"><figure><img src="${esc(p.photos.at(-1).src)}" alt="" loading="lazy"></figure><div><h2>How to use it</h2><ol class="steps">${p.steps.map(s => `<li><span>${esc(s)}</span></li>`).join('')}</ol></div></section>
<section class="specs"><h2>Details</h2><div><dl>${Object.entries(p.specs).map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>
${p.note ? `<p class="note"><strong>Use it safely.</strong> ${esc(p.note)}</p>` : ''}</div></section>
</div>
${questions}
<section class="wrap"><div class="head"><h2>More from the shop</h2></div><ul class="grid three">${products.filter(x => x !== p).map(card).join('')}</ul></section>
<div class="sticky"><span class="price">${price(p)}</span><button class="btn small" data-buy="${p.slug}">Buy now</button></div>`
});

const field = (name, label, attrs, hint = '') => `<label>${label}<input name="${name}" ${attrs}>${hint && `<small>${hint}</small>`}</label>`;

export const checkout = products => page(products, {
  title: `Checkout | ${STORE}`, description: 'Complete your order.', bare: true, cls: 'at-checkout',
  body: `
<div class="wrap"><div id="checkout" class="checkout">
  <form id="order" method="post">
    <h1>Checkout</h1>
    <fieldset><legend>Contact</legend>
      ${field('name', 'Full name', 'required minlength="2" maxlength="80" autocomplete="name"')}
      ${field('phone', 'WhatsApp number', 'required type="tel" maxlength="20" autocomplete="tel" placeholder="0300 1234567"', 'We message this number to confirm your order.')}
    </fieldset>
    <fieldset><legend>Delivery address</legend>
      ${field('address', 'House, street and area', 'required minlength="8" maxlength="200" autocomplete="street-address"')}
      <div class="two">${field('city', 'City', 'required minlength="2" maxlength="60" autocomplete="address-level2"')}
      ${field('postal', 'Postal code (optional)', 'inputmode="numeric" maxlength="10" autocomplete="postal-code"')}</div>
      ${field('note', 'Note for us (optional)', 'maxlength="200"')}
    </fieldset>
    <div class="trap" aria-hidden="true"><label>Website<input name="website" tabindex="-1" autocomplete="off"></label></div>
    <fieldset><legend>Payment</legend><p class="cod"><strong>Cash on delivery</strong><br>Pay the rider when your parcel arrives.</p></fieldset>
    <p class="error" role="alert" hidden></p>
    <button class="btn wide">Place order</button>
    <p class="caption">See our <a href="/refund-policy">refund policy</a> and <a href="/privacy-policy">privacy policy</a>.</p>
  </form>
  <aside aria-labelledby="sum"><h2 id="sum">Your order</h2><div data-lines></div>
    
    <p class="row"><span>Delivery</span><span>Free</span></p>
    <p class="row total"><span>Total</span><strong data-total></strong></p></aside>
</div></div>`
});

export const faqPage = products => page(products, {
  title: `FAQs | ${STORE}`, description: 'Answers about ordering, cash on delivery, refunds and our products.',
  body: `<div class="wrap text"><h1>Frequently asked questions</h1>
${faqs.map(([heading, list]) => `<section><h2>${esc(heading)}</h2><div>${list.map(answer).join('')}</div></section>`).join('')}</div>`
});

export const policyPage = (products, path) => {
  const { title, lead, sections } = policies[path];
  return page(products, {
    title: `${title} | ${STORE}`, description: lead,
    body: `<div class="wrap text"><h1>${esc(title)}</h1><p class="lead">${esc(lead)}</p><p class="updated">Last updated ${UPDATED}</p>
${sections.map(([heading, body]) => `<section><h2>${esc(heading)}</h2>${Array.isArray(body) ? `<ul>${body.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : `<p>${esc(body)}</p>`}</section>`).join('')}</div>`
  });
};

export const notFound = products => page(products, { title: `Page not found | ${STORE}`, description: '', body: '<section class="wrap"><h1>We can’t find that page.</h1><p class="lead"><a href="/#shop">See all products</a></p></section>' });

export const admin = () => `<!doctype html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><meta name="robots" content="noindex">
<title>${STORE} Admin</title><meta name="theme-color" content="#c9480a">
<link rel="manifest" href="/admin/manifest.webmanifest"><link rel="icon" href="/img/icon.svg"><link rel="apple-touch-icon" href="/admin/icon-192.png">
<meta name="apple-mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-title" content="${STORE} Admin">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Poppins:wght@400;500;600;700&display=swap">
<link rel="stylesheet" href="/admin/admin.css"></head>
<body><div id="app"><p class="loading">Loading…</p></div><script src="/admin/app.js" type="module"></script></body></html>`;
