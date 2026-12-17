# GharCart

Start the shop with `npm start`, then open http://localhost:3000. Run the checks with `npm test`. It needs Node 24.2 or newer and nothing else.

## Get orders on WhatsApp

Meta (the owner of WhatsApp) lets a website send messages through its WhatsApp Business Platform.

1. At https://developers.facebook.com create an app and add **WhatsApp** to it.
2. Add a sending number. It must be a **different number** from the one that receives your orders.
3. In WhatsApp Manager, create a message template named `new_order`, category **Utility**, language **English**, with this body:

   ```
   New order {{1}}
   Name: {{2}}
   WhatsApp: {{3}}
   Address: {{4}}
   Items: {{5}}
   Total: {{6}}
   Note: {{7}}
   Message the customer to confirm this order.
   ```

4. Wait for Meta to approve the template.
5. Create a permanent token (Business settings > System users) with the `whatsapp_business_messaging` permission.
6. Copy `.env.example` to `.env`, fill it in, and restart the shop.

Meta may charge for each message. Check its current pricing.

## Admin app

Open `/admin/` and sign in with `ADMIN_PASSWORD`. It works in any browser and can be installed on a phone:

- **Android (Chrome):** open the admin page, then tap **Install app** (or menu > Add to Home screen).
- **iPhone (iOS 16.4 or newer):** open it in Safari, tap Share > **Add to Home Screen**, then open GharCart Admin from the home screen. Alerts only work on iPhone after this.

Inside: **Orders** (New, In progress, Completed, Cancelled, with customer details, call and WhatsApp buttons), **Customers** (everyone who ordered, with totals), and **Reports** (each week, Monday to Sunday: orders placed, completed, pending, cancelled, completion rate, sales, orders per day and best sellers).

Tap **Turn on alerts** to get a phone notification for every new order. Alerts need `VAPID_PUBLIC_KEY` and `VAPID_PRIVATE_KEY`; make a pair with `npx web-push generate-vapid-keys`. Do it once on every phone that should get alerts.

Orders are saved in `data/orders.jsonl` on a computer, or in the Blob store on Vercel, even if WhatsApp is down. The old `/orders` address now opens the admin app.

## Change products, prices or photos

Edit `products.json`. Put your photos in `public/img/` and list them under `photos` (square JPGs, about 1200 px, look best). The first one is the main photo. Once a product uses your own photos, delete its `stockPhotos` and `photoNote` entries to remove the "for illustration" line. Restart the shop after changes, and set `SITE_URL` in `.env` so shared links show a picture. Sources of the current photos are in `PHOTOS.md`.

To show a crossed-out price, add `"regularPrice": 2400` to a product. Use only a price you really sell it at. Remove the line when the offer ends.

## The live site (Vercel)

Live at https://gharcart-one.vercel.app. Run `npx vercel deploy --prod` in this folder to publish changes. Orders are stored in the private Blob store `gharcart-orders`.

Add the settings from `.env.example` with `npx vercel env add NAME production` (for example `ADMIN_PASSWORD`), then publish again.
