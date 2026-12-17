// Answers shop questions from the product, FAQ and policy text the server provides.
// Replies in English or Roman Urdu. Nothing typed here leaves the browser.
const PRODUCTS = {
  'heating-belt': /\b(heat\w*|belt|warm\w*|period|cramps?|kamar|garam|garmi|garmahat)\b|بیلٹ/i,
  'wrist-bp-monitor': /\b(bp|blood|pressure|monitor|pulse|wrist|nabz|kalai)\b|بلڈ|پریشر/i,
  'eyebrow-trimmer': /\b(trimmer|eye ?brows?|brows?|facial|upper lip|hair|baal|razor)\b|ٹرمر/i,
  '4-in-1-stand': /\b(stand|laptop|tablet|holder|camera)\b|سٹینڈ|اسٹینڈ/i,
};
// Words that only appear in Urdu, typed in Roman letters or Urdu script.
const URDU = /[؀-ۿ]|\b(hai|hain|hy|hoon|hun|kya|kia|kyun?|kaise|kaisay|kese|kesay|kitn[aei]y?|kab|kahan|kon ?s[aei]|kaun ?s[aei]|mujhe|mujhay|mera|meri|mere|aap|apka|apki|nahi|nahin|nai|chahiye|chahie|karna|karni|karun|karoon|karein|karen|karo|sakt[aei]|milega|milegi|mile ?ga|wap[ai]s\w*|pais[ae]y?|shukri?ya|salam|salaam|as+alam\w*|aoa|qeemat|qimat|kharab|toota|ghalat|batao|batayein|bataen|yeh|ye|aur|istemal|rang|wazan|din|theek|acha|achha|ji|urdu|raabta|rabta)\b/i;
const ENGLISH = /\b(what|how|when|where|which|who|why|is|are|does|do|can|could|will|my|the|your|you|i|thanks?|thank|hello|english|please)\b/i;
const detect = (q, fallback) => URDU.test(q) ? 'ur' : ENGLISH.test(q) ? 'en' : fallback;

const FAQ = {
  order: 'How do I place an order?', confirm: 'How will you confirm my order?', change: 'Can I change or cancel my order?',
  pay: 'How do I pay?', fee: 'How much is delivery?', check: 'Can I check the product first?', when: 'When will my order arrive?',
  photos: 'Will my product look exactly like the photos?', medical: 'Are the heating belt and blood pressure monitor medical treatment?',
  discount: 'Is there a discount?', faulty: 'What if my product is faulty or wrong?', mind: 'Can I return something because I changed my mind?',
};
const REFUND = { label: 'Refund policy', href: '/refund-policy' };
const PRIVACY = { label: 'Privacy policy', href: '/privacy-policy' };
const FAQS = { label: 'All FAQs', href: '/faqs' };
const rs = n => 'Rs ' + n.toLocaleString('en-US');
const link = p => ({ label: p.name, href: '/products/' + p.slug });

// Checked in order. The first two that match are answered. k.t(english, romanUrdu) picks the language.
const TOPICS = [
  [/\b(chest pain|emergency|stroke|faint\w*|heart attack|seen[ea]y? (mein|me) dard|behosh)\b/i, k => ({ text: k.t('Please get medical help now. In Pakistan you can call the rescue service on 1122. I can only help with shop questions.', 'Foran tibbi madad lein. Pakistan mein aap Rescue 1122 par call kar sakte hain. Yahan sirf shop ke sawalon ke jawab milte hain.'), only: true })],
  [/\b(pregnan\w*|hamla|haamla|doctor|medical|treatment|ilaj|bimari|diabet\w*|sugar|safe\w*|mehfooz|mahfooz|nuqsan|side effects?|danger\w*|burn\w*|sleep\w*|so sakt\w*)\b|محفوظ/i, (k, p) => p?.note ? { text: `${p.name}: ${p.note}`, links: [link(p)] } : { text: k.faq(FAQ.medical) }],
  [/\b(track\w*|order status|where('?s| is) my|kahan (hai|he|hy|pohanch\w*)|not (arrived|received)|(nahi|nahin|nai) (aya|aaya|mila|pohancha)|late)\b/i, k => ({ text: k.t('I cannot see orders from here. Please reply to your order confirmation on WhatsApp with your order number, and we will check it for you.', 'Yahan se order nazar nahi aata. Apne order ke WhatsApp message ka jawab dein aur order number likhein, hum check kar ke batayenge.') })],
  [/\b(cancel\w*|change my (order|address)|edit my order|wrong address|(order|address) (badal\w*|change|tabdeel))\b|کینسل/i, k => ({ text: k.faq(FAQ.change) })],
  [/\b(chang\w* my mind|don'?t (like|want)|pasand (nahi|nahin|na)|dil badal)\b/i, k => ({ text: k.faq(FAQ.mind), links: [REFUND] })],
  [/\b(refund\w*|return\w*|exchange\w*|money back|wap[ai]s\w*|broken|faulty|damaged?|defect\w*|kharab|not work\w*|toot[aie]|ghalat|missing)\b|واپس|خراب/i, k => ({ text: k.t(`If your product is damaged, faulty or wrong: ${k.faq(FAQ.faulty)} Send your order number and a photo or short video. We do not take returns for a change of mind.`, `Agar product toota hua, kharab ya ghalat ho: ${k.faq(FAQ.faulty)} Apna order number aur tasveer ya choti video bhejein. Sirf irada badalne par wapsi nahi hoti.`), links: [REFUND] })],
  [/\b(privacy|personal (data|info\w*)|my (data|information|details)|mer[ai] (data|maloomat|number)|cookies?|delete my)\b/i, k => ({ text: k.t(`${k.privacy} You can ask to see, correct or delete your information on WhatsApp.`, 'Hum sirf wohi maloomat lete hain jo order pohanchane ke liye zaroori hai, aur aap ki maloomat bechte nahi. Aap WhatsApp par apni maloomat dekhne, theek karwane ya delete karwane ka keh sakte hain.'), links: [PRIVACY] })],
  [/\b(delivery (fee|charges?|cost|price|free)|shipping (fee|charges?|cost|price)|free (delivery|shipping)|delivery (k[aei]y? )?(kitn\w+ (ki|ke|pais[ae]y?|charges?|rupay)|pais[ae]y?))\b/i, k => ({ text: k.faq(FAQ.fee) })],
  [/\b(how long|when will|how many days|delivery time|kitn[ae]y? din|din (mein|me)|kab (tak|aye\w*|aay\w*|mile\w*|pohanch\w*))\b|کب/i, k => ({ text: k.faq(FAQ.when) })],
  [/\b(deliver\w*|shipping|ship|courier|karachi|lahore|islamabad|rawalpindi|peshawar|quetta|multan|faisalabad)\b|ڈیلیوری/i, k => ({ text: `${k.faq(FAQ.fee)} ${k.faq(FAQ.when)}` })],
  [/\b(open (the )?parcel|parcel khol\w*|check (it|the|product|before|kar\w*)|before (i )?pay\w*|(dekh|khol) kar)\b/i, k => ({ text: k.faq(FAQ.check) })],
  [/\b(pay\w*|cash|cod|cards?|easypaisa|jazzcash|bank|pais[ae]y? (kaise|kese|kab|kahan))\b|ادائیگی/i, k => ({ text: k.faq(FAQ.pay) })],
  [/\b(discounts?|coupons?|promo\w*|sale|offers?|bundles?|deals?|riayat|kam (karo|karein|karen|ho))\b|ڈسکاؤنٹ/i, k => ({ text: k.faq(FAQ.discount) })],
  [/\b(warrant\w*|guarant\w*)\b|وارنٹی/i, k => ({ text: k.t(`I have no separate warranty information. Our refund policy covers you for 7 days: ${k.faq(FAQ.faulty)}`, `Alag warranty ki maloomat nahi hai. Refund policy 7 din ke liye hai: ${k.faq(FAQ.faulty)}`), links: [REFUND] })],
  [/\b(price|cost|how much|rate|kitn[aei]y? (ka|ki|ke|kay)|(?<!deliver\w* (k[aei]y? )?)kitn[ae]y? pais[ae]y?|qeemat|qimat)\b|قیمت|کتنے/i, (k, p) => p ? { text: k.t(`The ${p.name} is ${rs(p.price)}, with free delivery.`, `${p.name} ki qeemat ${rs(p.price)} hai, aur delivery free hai.`) + (p.regularPrice > p.price ? k.t(` The regular price is ${rs(p.regularPrice)}, so you save ${rs(p.regularPrice - p.price)}.`, ` Aam qeemat ${rs(p.regularPrice)} hai, yani ${rs(p.regularPrice - p.price)} ki bachat.`) : ''), links: [link(p)] } : { text: k.products.map(x => `${x.name}: ${rs(x.price)}`).join('\n') + k.t('\nDelivery is free.', '\nDelivery free hai.') }],
  [/\b(how (do|to|can) (i |you )?(use|wear|charge|set|clean)\w*|instructions?|(kaise|kaisay|kese|kesay) (use|istemal|chal\w*|pehn\w*|charge|lag\w*)|(use|istemal) (kaise|kaisay|kese|kesay|kar\w*)|tareeqa)\b|استعمال/i, (k, p) => p ? { usage: true, text: `${k.t(`How to use the ${p.name}:`, `${p.name} istemal karne ka tareeqa:`)}\n${p.steps.map((s, i) => `${i + 1}. ${s}`).join('\n')}`, links: [link(p)] } : { ask: true }],
  [/\b(photos?|pictures?|images?|tasve+r\w*|look like|original|asli|same as)\b/i, k => ({ text: k.faq(FAQ.photos) })],
  [/\b(how (do|to|can) (i )?(order|buy)|place an order|order (karna|karne|kar\w*|kaise|kese)|(kaise|kese) order|buy|khareed\w*|mangwa\w*|checkout)\b|آرڈر/i, k => ({ text: k.faq(FAQ.order), links: [{ label: 'Checkout', href: '/checkout' }] })],
  [/\b(contact|whatsapp|phone number|call you|talk to|human|agent|support|raabta|rabta|baat kar\w*)\b|رابطہ/i, k => ({ text: k.t('For help with an order, reply to your order confirmation on WhatsApp. A person will read it.', 'Order mein madad ke liye apne WhatsApp confirmation message ka jawab dein. Wahan aap ka message koi insan parhega.') })],
  [/\b(products?|what do you (sell|have)|items|catalog\w*|kya (kya|milta|bechte|hai aap)|(kon|kaun) ?s[aei] cheez\w*|cheezein|show me|list)\b/i, k => ({ text: `${k.t(`We sell ${k.products.length} products:`, `Hamare paas ${k.products.length} products hain:`)}\n${k.products.map(x => `${x.name}, ${rs(x.price)}`).join('\n')}`, links: k.products.map(link) })],
];

// Words customers use for rows of the details table on a product page.
const SPECS = [
  [/\b(batter\w*|charg\w*|usb|power|type.?c|bijli)\b|چارج/i, /power|charging/i],
  [/\b(colou?rs?|rang)\b|رنگ/i, /colour/i],
  [/\b(weigh\w*|heavy|wazan|bhari)\b|وزن/i, /weight/i],
  [/\b(material|made of|metal|alumin\w*|kis cheez)\b/i, /material/i],
  [/\b(temperature|degrees?|heat (levels?|settings?)|how hot|modes?|kitni (garam|heat))\b/i, /heat levels/i],
  [/\b(memory|readings|two people|save\w*)\b/i, /memory/i],
  [/\b(in the box|box (mein|me)|included?|comes with|saath|accessor\w*)\b/i, /in the box|heads/i],
  [/\b(fits?|size|adjust\w*|strap|angle)\b|سائز/i, /fit|angle/i],
  [/\b(light|led)\b/i, /light/i],
  [/\b(voice|speaks?|sound|awa+z)\b/i, /voice/i],
  [/\b(rotat\w*|fold\w*|ghoom\w*)\b/i, /rotation|storage/i],
];

export function answer(question, knowledge, current = null, fallback = 'en') {
  const q = question.trim();
  const list = knowledge.faqs.flatMap(([, items]) => items);
  // A question copied from the FAQ page, or a suggestion button, gets its exact answer.
  const exact = list.find(([t]) => t.toLowerCase() === q.toLowerCase());
  const lang = exact ? 'en' : detect(q, fallback);
  const ur = lang === 'ur';
  const products = ur ? knowledge.products.map(x => ({ ...x, ...x.roman, specs: x.specs })) : knowledge.products;
  const k = {
    products, t: (en, roman) => ur ? roman : en, privacy: knowledge.policies['/privacy-policy'].lead,
    faq: title => ur ? knowledge.faqsRoman[title] : list.find(([t]) => t === title)[1],
  };
  const named = products.filter(p => PRODUCTS[p.slug]?.test(q));
  const p = named[0] || products.find(x => x.slug === current) || null;
  const done = (text, links = []) => ({ text, links, product: p?.slug || null, lang });
  if (exact) return done(exact[1], [FAQS]);

  const hits = [];
  for (const [pattern, reply] of TOPICS) {
    if (!pattern.test(q)) continue;
    const r = reply(k, p);
    if (r.ask) return done(k.t('Which product do you mean?', 'Aap kis product ke baare mein pooch rahe hain?'), products.map(link));
    if (r.only) return done(r.text);
    if (!hits.some(h => h.text.includes(r.text) || r.text.includes(h.text))) hits.push(r);
    if (hits.length === 2) break;
  }
  if (p && hits.length < 2 && !hits.some(h => h.usage)) {
    const rows = Object.entries(p.specs).filter(([name]) => SPECS.some(([ask, row]) => ask.test(q) && row.test(name)))
      .map(([name, value]) => (ur && p.roman.specs[name] || [name, value]).join(': '));
    if (rows.length) hits.push({ text: `${p.name}\n${rows.join('\n')}`, links: [link(p)] });
  }
  if (hits.length) return done(hits.map(h => h.text).join('\n\n'), [...new Map(hits.flatMap(h => h.links || []).map(l => [l.href, l])).values()]);
  if (named.length) return done(named.map(x => `${x.name}, ${rs(x.price)}\n${x.description}`).join('\n\n'), named.map(link));
  if (/^\W*(hi+|hello|hey|salam|salaam|as+alam\w*|aoa)\b|سلام/i.test(q)) return done(k.t('Hello! Ask me about our products, prices, delivery or refunds.', 'Walaikum Assalam! Products, qeemat, delivery ya refund ke baare mein poochein.'));
  if (/\b(thanks?|thank you|shukri?ya|ok(ay)?|great|theek|acha|achha)\b|شکریہ/i.test(q)) return done(k.t('You are welcome!', 'Aap ka shukriya!'));
  if (/^\W*(roman )?(urdu|english)\b/i.test(q)) return done(k.t('Sure, I will reply in English. What would you like to know?', 'Ji zaroor, ab jawab Roman Urdu mein milega. Aap kya poochna chahte hain?'));
  return done(k.t('Sorry, I do not know that one. I can help with our four products, prices, ordering, payment, delivery, refunds and privacy. For anything else, reply to your order message on WhatsApp.', 'Maazrat, is ka jawab maloom nahi. Yahan products, qeemat, order, payment, delivery, refund aur privacy ke baare mein pooch sakte hain. Baqi sawalon ke liye apne order ke WhatsApp message ka jawab dein.'), [FAQS]);
}

const CHIPS = {
  en: ['What do you sell?', 'How do I pay?', 'How much is delivery?', 'Can I return a product?'],
  ur: ['Aap kya bechte hain?', 'Paise kaise dein?', 'Delivery kitne din mein hogi?', 'Kharab product wapis hoga?'],
};

export function mountChat() {
  const box = document.querySelector('#chat'), opens = document.querySelectorAll('[data-chat-open]');
  let open = opens[0];
  if (!box) return;
  const log = box.querySelector('[data-chat-log]'), form = box.querySelector('form'), input = form.elements.q;
  let product = location.pathname.match(/^\/products\/(.+)/)?.[1] || null, knowledge, lang = 'en';

  const say = (who, text, links = []) => {
    const el = document.createElement('div');
    el.className = `msg ${who}`;
    const p = document.createElement('p');
    p.textContent = text;
    el.append(p, ...links.map(l => Object.assign(document.createElement('a'), { href: l.href, textContent: l.label })));
    log.append(el);
    log.scrollTop = who === 'bot' ? el.offsetTop - 12 : log.scrollHeight;
  };
  const setLang = next => {
    lang = next;
    box.querySelectorAll('[data-lang]').forEach(b => b.setAttribute('aria-pressed', b.dataset.lang === lang));
    input.placeholder = lang === 'ur' ? 'Apna sawal likhein' : 'Type your question';
    box.querySelector('[data-chips]').replaceChildren(...CHIPS[lang].map(c => Object.assign(document.createElement('button'), { type: 'button', textContent: c, onclick: () => ask(c) })));
  };
  const load = async () => {
    if (knowledge) return knowledge;
    const res = await fetch('/api/knowledge');
    if (!res.ok) throw new Error(res.status);
    return knowledge = await res.json();
  };
  const ask = async text => {
    say('me', text);
    try {
      const r = answer(text, await load(), product, lang);
      product = r.product;
      if (r.lang !== lang) setLang(r.lang);
      say('bot', r.text, r.links);
    } catch {
      say('bot', lang === 'ur' ? 'Shop ki maloomat load nahi ho saki. Internet check kar ke dobara poochein.' : 'I could not load the shop information. Check your internet and ask again.', [FAQS]);
    }
  };
  const toggle = show => {
    box.hidden = !show;
    opens.forEach(b => b.setAttribute('aria-expanded', show));
    if (show) {
      if (!log.children.length) say('bot', 'Hello! I am the GharCart shop helper, an automatic assistant. Ask me about our products, prices, delivery or refunds.\n\nAap Roman Urdu mein bhi sawal pooch sakte hain.');
      input.focus();
    } else open.focus();
  };
  box.querySelectorAll('[data-lang]').forEach(b => b.onclick = () => { setLang(b.dataset.lang); input.focus(); });
  setLang(lang);
  opens.forEach(b => b.onclick = () => { open = b; toggle(box.hidden); });
  box.querySelector('[data-chat-close]').onclick = () => toggle(false);
  box.addEventListener('keydown', e => { if (e.key === 'Escape') toggle(false); });
  form.addEventListener('submit', e => {
    e.preventDefault();
    const text = input.value.trim();
    if (text) { input.value = ''; ask(text); }
  });
}
