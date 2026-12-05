# Bookworm shop: setup guide

The website is finished and tested in **preview mode**. In preview mode every order stays on the device that placed it.
To start receiving real orders, do steps 1 to 5 below. They take about 30 minutes and cost nothing.

---

## What you have

| Page | What it does |
|---|---|
| `index.html` | Homepage: hero, formats, featured designs, bundles, how to order, about |
| `shop.html` | Every design, filterable: All / Clip-on / Magnetic / Bundles |
| `product.html?id=…` | Product page: close-up zoom, both sides of magnetics, other designs, quantity, add to cart |
| `bundle.html?id=…` | Bundle builder: pick any number of bundles, with designs chosen per bundle |
| `cart.html` | Cart: change quantity, swap designs, edit bundles, see savings. Survives refresh |
| `checkout.html` | Name, WhatsApp, pick-up or delivery, QRIS/transfer with proof upload, or cash |
| `order.html` | Order confirmation and tracking page, with the order number and proof upload |
| `admin.html` | **Staff dashboard** (password protected): orders, products, photos, prices, bundles, settings, QR |
| `qr/` | Old QR codes (pointed to the old GitHub address). Make new ones in the staff page → QR code tab |
| `supabase/schema.sql` | The database: paste once into Supabase |

---

## Step 1: Put the website online (GitHub → Cloudflare)

1. Open the BookWorm repository on GitHub.
2. Click **Add file → Upload files**.
3. Drag **everything inside this BookWorm folder** into the page. That includes `index.html`, the other `.html` files and the `assets`, `qr` and `supabase` folders.
   The new `index.html` replaces the old one.
4. Click **Commit changes**. Cloudflare rebuilds the site by itself: after 1–2 minutes the new shop is live at **https://bookworm.bookwormera.workers.dev/**.

Your bit.ly link and the QR codes already point there, so nothing else changes.

## Step 2: Create the database (Supabase, free)

1. Go to **supabase.com** → sign up → **New project**.
   Name it `bookworm` and pick the **Singapore** region (closest to Malang). Save the database password somewhere safe.
2. When the project is ready, open **SQL Editor → New query**.
3. Open `supabase/schema.sql`, copy **all** of it, paste it in, then click **Run**. You should see "Success".

This creates the products, bundles, orders, payment-proof storage and the security rules.

## Step 3: Connect the website to the database

1. In Supabase open **Project Settings → API** (also called "Data API" / "API Keys").
2. Copy the **Project URL** and the **anon public** key.
   ⚠️ Never use the `service_role` key. That one is secret.
3. On GitHub, open `assets/js/config.js` → click the ✏️ pencil → paste them in:
   ```js
   SUPABASE_URL: 'https://xxxx.supabase.co',
   SUPABASE_ANON_KEY: 'eyJhbGciOi…',
   ```
4. **Commit changes**. The yellow "Preview mode" banner disappears from the site.

## Step 4: Create your staff login

1. In Supabase go to **Authentication → Users → Add user → Create new user**.
   Enter your email and a strong password, and tick **Auto Confirm User**.
2. Go to **SQL Editor** and run this, using your email:
   ```sql
   insert into public.admins (user_id)
   select id from auth.users where email = 'you@example.com';
   ```
   Repeat for each teammate who should see orders.
3. Recommended: **Authentication → Sign In / Providers → turn off "Allow new users to sign up"**.
4. Open `https://bookworm.bookwormera.workers.dev/admin.html` and sign in. (There's also a small "Staff" link in the footer.)

## Step 5: Fill in your payment and contact details

In the dashboard open **Shop settings**:
- **Bank / e-wallet details**: e.g. `BCA 1234567890 a.n. Your Name` and `DANA 08xx a.n. Your Name`
- **QRIS image**: upload your QRIS code
- **Your WhatsApp number**: adds a "Send to Bookworm on WhatsApp" button after every order
- Pre-order banner text, pick-up place/date and delivery on/off

Then place one test order from your phone and check it appears in **Orders**.

---

## Order notifications (WhatsApp and/or email)

Every order is **always saved in the database** and appears in the dashboard straight away. If the dashboard is open, a pop-up shows each new order.
Push notifications to your phone need one of the services below. Each needs an account that only you can create.

### WhatsApp via Fonnte (popular in Indonesia)
1. Sign up at **fonnte.com** and connect a WhatsApp number by scanning their QR.
   A spare number works best, because messages are sent *from* this number *to* your main one.
2. Copy the device **token** and check their current free plan limits.
3. In Supabase **SQL Editor** run:
   ```sql
   update private.notify_config
   set fonnte_token = 'PASTE_TOKEN', whatsapp_target = '081234567890'
   where id = 1;
   ```

### Email via Resend
1. Sign up at **resend.com** with the email that should receive orders, then create an **API key**.
2. Run:
   ```sql
   update private.notify_config
   set resend_api_key = 're_PASTE_KEY', email_to = 'you@example.com'
   where id = 1;
   ```
   (The free test sender `onboarding@resend.dev` can only send to the email you signed up with, which is fine for this.)

You get a message for each new order, with every bundle and design listed, and another when a customer uploads a payment proof.
These keys live in a private part of the database that the website can't read.
**To check it works:** place a test order. If nothing arrives, look in Supabase → **Database → Extensions** and make sure `pg_net` is enabled.

---

## How payments work (and why)

**Can the website hold or verify money by itself?** No. A website can't receive money directly. Payments go to your bank, e-wallet or QRIS merchant.
So the shop does this:

1. **Pay now (QRIS / transfer):** the customer sees your QRIS and bank details plus the exact total, then uploads a screenshot.
   You see the proof next to the order and tap **Mark paid** (or **Reject proof**, so they can re-upload).
2. **Cash on pick-up / delivery:** you tap **Mark paid** when you collect the cash.

The dashboard has a **"Proofs to check"** counter and filter, so you only look at orders that need you.

**Want fully automatic payment confirmation later?** That needs a payment gateway such as Midtrans, Xendit or Duitku.
They provide a QRIS or virtual account per order and tell the website when it's paid.
You'd register as a merchant (KTP and bank account), pay a small fee per transaction (QRIS is usually under 1%), and a little more code needs adding.
The order system already tracks payment status, so this can be added without rebuilding anything.

---

## Everyday tasks

- **Change a product photo**: Dashboard → Products → Edit → Upload photos → (Make main) → Save.
  PNGs with transparent backgrounds look best.
- **Mark something sold out**: untick **On sale** next to it.
- **Change prices**: Dashboard → Bundles & prices. Single prices and bundle prices are separate.
- **Add a new design or bundle**: **+ New design** / **+ New bundle**.
- **Close the shop after pre-order**: Shop settings → untick **Taking orders**.
- **Export orders to a spreadsheet**: Orders → **Export CSV** (opens in Excel / Google Sheets).
- **QR codes**: `qr/bookworm-qr.png` (plain, for printing) and `qr/bookworm-qr-poster.png` (Instagram size).
  The dashboard's **QR code** tab can make new ones if the address ever changes.

## Preview the site on this computer

```powershell
powershell -ExecutionPolicy Bypass -File tools\serve.ps1
```
Then open http://localhost:8080/ in your browser.

## Security notes

- Prices are recalculated by the database for every order. Changing prices in the browser does nothing.
- Customers can only see their own order, through the secret link on their confirmation page.
- Payment proofs are private: only signed-in staff can view them.
- The only key in the website (`anon public`) is designed to be public. The database rules decide what it can do.
