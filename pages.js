// Text for the footer pages. Edit the wording here, then publish again.
// Each section is [heading, paragraph or list of points].
export const UPDATED = '15 December 2026';

export const faqs = [
  ['Ordering', [
    ['How do I place an order?', 'Add a product to your cart, go to checkout, and fill in your name, WhatsApp number and address. You do not need an account.'],
    ['How will you confirm my order?', 'We send a WhatsApp message to the number you give at checkout. Please reply to it, because we confirm every order before we send it.'],
    ['Can I change or cancel my order?', 'Yes, as long as we have not sent it yet. Reply to our WhatsApp message and tell us what to change.'],
  ]],
  ['Payment and delivery', [
    ['How do I pay?', 'You pay the rider in cash when your parcel arrives. We do not take card details on this website.'],
    ['Is there a discount?', 'Our sale prices are already shown on each product page. There is no extra discount or code right now.'],
    ['How much is delivery?', 'Delivery is free anywhere in Pakistan.'],
    ['Can I check the product first?', 'Yes. Open the parcel and check the product before you pay.'],
    ['When will my order arrive?', 'It depends on your city. Ask us for the expected day when we confirm your order on WhatsApp.'],
  ]],
  ['Products', [
    ['Will my product look exactly like the photos?', 'It may look different. Some photos on this website are for illustration, and the product page says so when they are.'],
    ['Are the heating belt and blood pressure monitor medical treatment?', 'No. They do not replace a doctor. Read the safety note on the product page, and ask a doctor if you have a health condition.'],
  ]],
  ['Refunds', [
    ['What if my product is faulty or wrong?', 'Tell us on WhatsApp within 7 days of delivery. We will exchange it or refund you, and we pay for the return.'],
    ['Can I return something because I changed my mind?', 'No. We accept returns only for damaged, faulty or wrong products. Please check the product before you pay.'],
  ]],
];

export const policies = {
  '/refund-policy': {
    title: 'Refund policy',
    lead: 'If your product arrives damaged, faulty or wrong, tell us within 7 days and we will put it right.',
    sections: [
      ['Check before you pay', 'Open the parcel while the rider is with you. If the product is damaged or is not what you ordered, you can refuse it and pay nothing.'],
      ['What we accept', ['The product arrived damaged.', 'The product does not work, or stops working within 7 days of delivery.', 'We sent the wrong product, or something is missing from the box.']],
      ['What we do not accept', ['You changed your mind after paying.', 'The product was damaged by a fall, water or incorrect use.', 'You contacted us more than 7 days after delivery.']],
      ['How to ask for a refund or exchange', ['Reply to your order confirmation on WhatsApp within 7 days of delivery.', 'Send your order number and a photo or short video of the problem.', 'Keep the product, the box and everything that came with it.']],
      ['What happens next', 'We look at your message and arrange the return. We pay for return delivery. Once we have the product back and have checked it, you choose an exchange or a full refund. If we have no replacement in stock, we refund you.'],
      ['How you get your money', 'You paid in cash, so we agree on a way to send the refund with you on WhatsApp, such as a bank transfer or mobile wallet. We will never ask for your PIN, password or a one-time code.'],
      ['Your legal rights', 'This policy does not take away any rights you have under the consumer laws of Pakistan.'],
    ],
  },
  '/privacy-policy': {
    title: 'Privacy policy',
    lead: 'We collect only what we need to deliver your order. We do not sell your information.',
    sections: [
      ['What we collect', ['Your name, WhatsApp number and delivery address.', 'The products you order, and any note you write to us.', 'Messages you send us on WhatsApp.']],
      ['What we do not collect', 'We do not ask for card or bank details on this website. We do not use advertising or tracking cookies.'],
      ['Why we use it', ['To confirm your order with you.', 'To deliver your parcel.', 'To help you with a refund, an exchange or a question.', 'To keep a record of our sales.']],
      ['Who else handles it', ['The delivery company gets your name, phone number, address and the amount to collect.', 'WhatsApp, owned by Meta, carries our messages with you.', 'Vercel hosts this website and stores our orders. It also processes technical details, such as your IP address, to run the site.', 'Google supplies the fonts on this website, so your browser connects to Google when a page loads.']],
      ['Your cart', 'Your cart is saved in your own browser so it is still there when you come back. It is cleared when you place an order, or when you clear your browser data.'],
      ['Shop helper chat', 'The chat on this website is automatic. Your questions are answered inside your own browser, and we do not receive or save them.'],
      ['Where it is kept and for how long', 'Some of these companies may store information outside Pakistan. We keep order details for as long as we need them for delivery, refunds and our sales records.'],
      ['Your choices', 'You can ask to see, correct or delete your information. Reply to your order confirmation on WhatsApp and tell us your order number. We may need to keep some sales records if the law requires it.'],
      ['Changes to this page', 'If we change this policy, we will post the new version here with a new date.'],
    ],
  },
};

// Roman Urdu answers for the chat helper, keyed by the English question above.
// If you change an English answer, change the matching line here too.
export const faqsRoman = {
  'How do I place an order?': 'Product ko cart mein daalein, checkout par jayein, aur apna naam, WhatsApp number aur address likhein. Account banane ki zaroorat nahi.',
  'How will you confirm my order?': 'Checkout par diye gaye number par hum WhatsApp message bhejte hain. Us ka jawab zaroor dein, kyun ke hum har order bhejne se pehle confirm karte hain.',
  'Can I change or cancel my order?': 'Ji haan, jab tak humne order bheja na ho. Hamare WhatsApp message ka jawab dein aur batayein kya badalna hai.',
  'How do I pay?': 'Parcel milne par aap rider ko cash dete hain. Hum is website par card ki maloomat nahi lete.',
  'Is there a discount?': 'Sale ki qeematein har product page par pehle se likhi hui hain. Is waqt koi aur discount ya code nahi hai.',
  'How much is delivery?': 'Pooray Pakistan mein delivery free hai.',
  'Can I check the product first?': 'Ji haan. Pehle parcel khol kar product check karein, phir paise dein.',
  'When will my order arrive?': 'Yeh aap ke shehar par hai. Jab hum WhatsApp par order confirm karein to din pooch lein.',
  'Will my product look exactly like the photos?': 'Product tasveer se thora mukhtalif ho sakta hai. Kuch tasveerein sirf misaal ke liye hain, aur product page par yeh likha hota hai.',
  'Are the heating belt and blood pressure monitor medical treatment?': 'Nahi. Yeh doctor ka badal nahi hain. Product page par safety note parhein, aur koi bimari ho to doctor se poochein.',
  'What if my product is faulty or wrong?': 'Delivery ke 7 din ke andar humein WhatsApp par batayein. Hum product badal denge ya refund denge, aur wapsi ka kharcha hum dete hain.',
  'Can I return something because I changed my mind?': 'Nahi. Hum sirf toota hua, kharab ya ghalat product wapis lete hain. Paise dene se pehle product check kar lein.',
};
