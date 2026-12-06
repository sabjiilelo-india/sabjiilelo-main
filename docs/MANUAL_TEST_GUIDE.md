# Sabjii Le Lo — Manual Test Guide (role by role)

Use this guide to test every feature of the **web app** and the **mobile app**, one role at a time.
Each test has numbered **steps**, the **expected result**, and the **cross-role impact** (what another role or screen should show because of your action).

> Written from a read of the code (API, web, mobile), not from a live run. If something you see differs from "Expected", it is either a bug or the guide is out of date. Log it with the template in section 12.

## Contents
1. How to use this guide
2. Environment, accounts and test data
3. Role access matrix
4. Business rules cheat-sheet
5. Public / Guest
6. Customer (web + mobile)
7. Super Admin (web)
8. Admin (web)
9. Manager (web)
10. Accountant (web)
11. HR, Delivery, Vendor (web + mobile)
12. Cross-role end-to-end scenarios
13. Role-guard matrix
14. Notifications matrix
15. Watch list (suspected bugs and gaps)
16. Regression checklist and bug template

---

## 1. How to use this guide

| Symbol | Meaning |
|---|---|
| `[ ]` | Tick when the step passes |
| ✅ | Expected result |
| 🔁 | Cross-role impact: switch to the other role and confirm it |
| ⚠️ | Edge or negative case |
| 🌐 | Web only |
| 📱 | Mobile app only |

Tips:
- Keep separate browser profiles (or different browsers) open for Customer, Admin/Manager and Rider so you can watch one action ripple to another role. Do not use two incognito windows of the same browser: they share cookies and log each other out. The exact sequence is in `docs/MANUAL_TEST_STEP_BY_STEP.md`.
- Test the order in this guide: **Public → Super Admin → Admin → Manager → Customer → Rider → Vendor → Accountant → HR → end-to-end scenarios**. Admin setup (stock, prices, slots) must exist before customers can order.
- Customer cart and catalog responses are cached for about 20 s, so a price or stock change can take up to ~20–30 s to appear. Pull to refresh on mobile.
- Order and delivery screens poll: web customer order 30 s (10 s when the rider is at the door); mobile customer order 20 s (8 s when out for delivery); rider order 15 s; rider list 30 s.

---

## 2. Environment, accounts and test data

### 2.1 URLs
| What | URL |
|---|---|
| Web app (shop + staff portal) | https://sabjiilelo-main-client.onrender.com |
| Super admin login | https://sabjiilelo-main-client.onrender.com/admin |
| Staff / customer OTP login | https://sabjiilelo-main-client.onrender.com/login |
| API health check | https://sabjiilelo-main-server.onrender.com/health |
| Mobile app | EAS **preview APK** (profile `preview` in `apps/mobile/eas.json`), pointing at the Render API |

Render may sleep a service: the first request can take ~30–60 s. Open `/health` first to wake the API.

### 2.2 Login
- **OTP is fixed at `9999`** for every phone (`OTP_MODE=fixed`). The login screen shows "Testing mode: OTP is 9999".
- **Super admin** signs in on the web at `/admin` with username and password. The values are the Render env vars `SUPERADMIN_USERNAME` / `SUPERADMIN_PASSWORD`. The local default is `superadmin` / `Sabjii@123`. Super admin cannot use OTP and cannot use the mobile app.
- **Mobile app roles are only CUSTOMER, DELIVERY and VENDOR.** Admin, Manager, Accountant, HR and Super admin get "Your role uses the web portal" on the app.
- A **new 10-digit number starting 6–9** that is not registered becomes a **new CUSTOMER** automatically.

### 2.3 Seed accounts (OTP 9999)
> These exist only if the Render database was seeded (`pnpm db:seed`, and optionally `db:seed:demo`). **Step 0 for you:** try to log in as the Jabalpur admin. If it fails with a normal customer result, the DB was not seeded; then create the data from section 7 and section 8 first.

| Role | Phone | Area |
|---|---|---|
| Super admin | username `superadmin` | — |
| Admin (Jabalpur) | 7897897897 | JBP |
| Admin (Satna) | 7797897897 | SAT |
| Manager (Rakesh) | 9111111111 | JBP |
| Accountant (Pooja) | 9222222222 | JBP |
| HR (Neha) | 9333333333 | JBP |
| Rider Ravi | 9444444444 | JBP |
| Rider Sunil | 9444444445 | JBP |
| Vendor Patel Fresh Traders | 9555555555 | JBP |
| Vendor Kisan Sabzi Co. | 9555555556 | JBP |
| Manager (Amit, Satna) | 9111111112 | SAT |
| Rider Deepak (Satna) | 9444444446 | SAT |
| Customer Anjali Sharma | 9876543210 (address pincode 482001) | JBP |
| Demo customers (only if demo seed ran) | 9800000001 – 9800000014 (JBP), 9800000100 – 9800000104 (SAT) | |

There is no seeded Satna accountant, HR, vendor or customer.

### 2.4 Serviceable pincodes (seed)
- Jabalpur: 482001, 482002, 482003, 482004, 482005, 482008, 482011
- Satna: 485001, 485002, 485005
- Anything else (for example 110001) = "not serviceable".

### 2.5 Coupons (seed, every area)
- `WELCOME50`: ₹50 off, minimum ₹199, 1 use per customer
- `FRESH10`: 10% off, max ₹40, minimum ₹299, 5 uses per customer

### 2.6 Payments
- If Razorpay keys are **not** set on Render, online payment runs in **mock mode**: a "Test payment / Pay successfully" dialog (web) or a "Test mode … Pay now" dialog (mobile). Tests below say "online payment" and cover both.
- If real keys are set, a real Razorpay popup (web) / WebView (mobile) opens; use Razorpay test cards or UPI.
- **COD** is the default payment mode.

### 2.7 Before you start (one-time preparation)
1. Log in as **Admin (Jabalpur)** → **Daily stock** → set stock for **today** and **tomorrow** (use "Copy from previous day" if available). Items with no stock row show "Sold out" to customers.
2. Confirm the **Delivery** slot exists (07:00–23:00) under **Delivery slots**.
3. Confirm at least one rider (Ravi) exists and one vendor exists.

---

## 3. Role access matrix

### 3.1 Where each role lands after login
| Role | Web landing | Mobile |
|---|---|---|
| Guest | `/` (shop) | `/login` |
| Customer | `/` | Customer tabs: Home, Browse, Cart, Orders, Account |
| Super admin | `/admin/overview` | not allowed |
| Admin | `/dashboard` | not allowed |
| Manager | `/dashboard` | not allowed |
| Accountant | `/dashboard/accounts/cod` | not allowed |
| HR | `/dashboard/hr` | not allowed |
| Delivery | `/dashboard/deliveries` | Tabs: Deliveries, Done, Me |
| Vendor | `/dashboard/vendor/orders` | Tabs: Orders, Rates, Payments, Me |

### 3.2 Web sidebar by role (what each role should SEE)
| Page | Super admin | Admin | Manager | Accountant | HR | Delivery | Vendor |
|---|---|---|---|---|---|---|---|
| Overview / Areas / Area admins (`/admin/*`) | ✔ | | | | | | |
| Dashboard | | ✔ | ✔ | | | | |
| Orders | | ✔ | ✔ | ✔ (read-only) | | | |
| Pick list, Dispatch, Counter POS | | ✔ | ✔ | | | | |
| Daily stock, Price board | | ✔ | ✔ | | | | |
| Items, Categories, Delivery slots, Coupons, Banners | | ✔ | | | | | |
| Demand, Purchase orders | | ✔ | ✔ | | | | |
| Vendors (staff list filtered) | | ✔ | | | | | |
| COD cash, Vendor payouts, Refunds, Customer issues | | ✔ | | ✔ | | | |
| Reports | | ✔ | ✔ | ✔ | | | |
| Ratings | | ✔ | ✔ | ✔ | | | |
| Staff, Area settings | | ✔ | | | | | |
| HR | | (not shown) | | | ✔ | | |
| My deliveries | | | | | | ✔ | |
| Supplier: Purchase orders, Today's rates, Payments | | | | | | | ✔ |
| Notifications bell, Profile, Help, Terms, Privacy | all except super admin has no bell | | | | | | |

### 3.3 Who can do what to an order
| Action | Customer | Admin / Manager | Rider | Accountant |
|---|---|---|---|---|
| Place | ✔ | (POS counter sale) | | |
| Confirm, Packing, Pack, Assign rider, Unassign | | ✔ | | |
| Start, Arrived, Deliver (with returns) | | | ✔ | |
| Cancel | ✔ until ARRIVED | ✔ | (not exposed in UI) | |
| View | own | area | assigned only | area (read-only) |
| Approve / reject refund, resolve issue | | (Admin only) | | ✔ |

---

## 4. Business rules cheat-sheet

| Rule | Value |
|---|---|
| Delivery hours | 7 AM – 11 PM, every day (one slot "Delivery" 07:00–23:00) |
| Order cutoff | 60 min before slot end → orders accepted until **22:00 IST**; the slot disappears at 23:00 |
| Slot capacity | 400 orders per day |
| Minimum order | ₹99 (item total before coupon) — "Minimum order is ₹99" |
| Delivery fee | ₹25; **free** when item total is ₹299 or more |
| COD fee | **₹5** extra on COD orders |
| Coupon discount | See section 2.5. Errors: "This coupon is not valid", "fully used", "You have already used this coupon", "Add items worth ₹X more…" |
| Sabjii Coins | Earn **2%** of the final bill (whole coins, on delivered orders); 1 coin = ₹1; can pay **up to 20%** of (item total − coupon); coins used come back on cancel |
| Total | item total − coupon − coins + delivery fee + COD fee |
| Unpaid online order | Auto-cancelled after **15 minutes** ("Payment not completed") |
| Cancel window (customer) | Any time up to and including "Arrived at door" (open-box delivery) |
| Report an issue | Within **24 hours** of delivery |
| Instant doorstep refund | Prepaid return up to **₹200** is refunded at once; above ₹200 needs Accountant/Admin approval |
| Purchase buffer | 10% on top of ordered quantity in Demand |
| OTP | 4 digits, valid 5 min, max 5 requests per phone per 15 min, max 5 wrong tries |
| Access token | 15 min (refreshed silently); refresh token 30 days |
| Photo upload | JPG / PNG / WEBP, max 5 MB |
| Item quantities | Sold by kg/litre are stored in grams/ml; cart max **50** per line |
| Number formats | Order `JBP000001`; PO `PO-JBP-00001`; Bill `JBP/2026-27/00001` |

### Order statuses
`Payment pending → Placed → Confirmed → Packing → Packed → Assigned → Out for delivery → Arrived → Delivered / Partially delivered`; `Cancelled` can happen before delivery. Delivered, Partially delivered and Cancelled are final.

---

## 5. Public / Guest (no login) — 🌐 web and 📱 login screen

### 5.1 Delivery location 🌐📱
1. [ ] Open the web home with no saved location. ✅ The "Delivery location" popup opens by itself (web; closable). On mobile a new customer is sent to the **Location** screen after login and cannot skip it.
2. [ ] Type pincode `482001` → **Check**. ✅ Area is saved; header shows "Delivering to Jabalpur · 482001"; products load.
3. [ ] ⚠️ Type `12345` (5 digits). ✅ "Enter a 6-digit pincode".
4. [ ] ⚠️ Type `110001`. ✅ "We're not in your area yet — we're growing fast!" (mobile: "We're not delivering here yet — coming soon!").
5. [ ] **Use my current location** → allow permission. ✅ Pincode is detected; if served, toast "Delivering to <area>".
6. [ ] ⚠️ Deny location permission. ✅ Friendly message and you can still type a pincode (mobile offers "Open settings" if blocked).
7. [ ] ⚠️ Turn GPS off (mobile). ✅ "Please turn on GPS / location services and try again."
8. [ ] Reload the page / restart the app. ✅ Location is remembered. If the area is later made inactive, the saved location is cleared on next load.
9. 🔁 Change the pincode from Jabalpur to Satna (485001). ✅ Catalog, prices and stock change to Satna's. The cart is per area.

### 5.2 Browse as guest 🌐
1. [ ] **Home**: banner carousel (auto-rotates every 5 s if 2+ banners), four promise cards (third reads "Free delivery above ₹299"), Sabjii Coins banner, category tiles, "Today's fresh picks", freshness promise.
2. [ ] Click a **category** tile. ✅ Items for that category; left rail on desktop, horizontal chips on mobile; "Nothing here yet" if empty.
3. [ ] **Search** "tomato" (and a nonsense word). ✅ Results for "tomato"; for nonsense "No matches — Try a different name".
4. [ ] Open an **item**. ✅ Image, name, source note (🌱), description, "Availability for delivery <date>", each pack size with price, MRP strike-through and "% off", nutrition card (if configured), freshness promise.
5. [ ] Click **Add** as a guest. ✅ Toast "Log in to start shopping" and you are sent to `/login?next=…`; after login you return to the item.
6. [ ] ⚠️ An item with zero stock. ✅ Dimmed card and **Sold out** instead of Add.
7. [ ] Open `/help` (search a FAQ word; first FAQ is open; matching answers expand), `/terms`, `/privacy`, `/about`. ✅ Pages open without login. Contact tiles: Call (`tel:`), WhatsApp, Email.
8. [ ] **Cart as guest** (`/cart`). ✅ "Your basket is waiting — Log in…".

### 5.3 OTP login 🌐📱
1. [ ] Open `/login`. Enter `98765` (short) then **Get OTP**. ✅ "Enter a valid 10-digit mobile number". Letters are stripped; max 10 digits.
2. [ ] ⚠️ Enter a number starting with 5 (e.g. `5123456789`). ✅ Same error.
3. [ ] Enter `9876543210` → **Get OTP**. ✅ Step 2 shows "Sent to +91 9876543210", four OTP boxes, a green "Testing mode: OTP is 9999" box, and "Resend OTP in 30s".
4. [ ] ⚠️ Enter `1111`. ✅ "Incorrect OTP"; boxes clear. Repeat 5 times. ✅ "Too many wrong attempts. Request a new OTP." (429).
5. [ ] Request OTP, wait over 5 min, enter 9999. ✅ "OTP expired. Please request a new one."
6. [ ] ⚠️ Request an OTP 6 times in 15 min for one phone. ✅ "Too many OTP requests. Try again in a few minutes."
7. [ ] Enter the 4th digit `9999`. ✅ Auto-verifies (no button press needed); customer lands on `/` (web) or Home (mobile).
8. [ ] **Change number** returns to step 1. **Resend OTP** is disabled for 30 s, then works.
9. [ ] Log in with a **brand-new** number (e.g. `9000011111`). ✅ A new customer is created with no name; Account shows "Add your name".
10. 🔁 Log in with a staff number (e.g. `9111111111`) on the **web**. ✅ You land on the staff dashboard (role decides landing page, see 3.1).
11. [ ] ⚠️ 📱 Log in with a staff number (Admin/Manager/Accountant/HR) on the **mobile app**. ✅ "Your role uses the Sabjii Le Lo web portal. Please sign in on the web."
12. [ ] ⚠️ A **blocked** user logs in. ✅ "This account is blocked. Contact support."
13. [ ] Log in as a customer and open `/dashboard` on web. ✅ Redirected to `/`.

---

## 6. CUSTOMER — 🌐 web and 📱 mobile

Account: **9876543210** (Anjali, pincode 482001) or a fresh number. Admin must have set stock first (section 2.7).

### 6.1 Cart
1. [ ] Add an item. ✅ Stepper replaces Add; mobile: light haptic; cart badge/bar shows count and total ("N items · ₹X · View cart").
2. [ ] Increase quantity until stock/limit. ✅ Stops at the lesser of **50** and remaining stock; web toast "That is all we have for this slot".
3. [ ] Change to 0 or tap trash. ✅ Line removed.
4. [ ] Open Cart. ✅ Each line: image, name, pack size, line total, "You save". Totals: Item total, You save, note "Delivery fee and coupons are applied at checkout."
5. [ ] ⚠️ Admin sets that item's stock to 0 while it is in your cart. ✅ Line shows **Sold out**, banner "…sold out for the next slot. Reduce or remove…"; **Choose slot & pay** is disabled.
6. [ ] ⚠️ Staff accounts (any staff role) tap Add on web. ✅ Toast "Staff accounts cannot order".
7. 🔁 Admin changes the price on the Price board. ✅ The cart total updates after refresh/re-quote.

### 6.2 Addresses
1. [ ] Account → **Saved addresses** → **Add**. Tap **Use my current location**. ✅ Pincode/city/street filled, toast "Location filled in — Add your house / flat number".
2. [ ] Fill: label (Home/Work/Other), receiver name, phone (10 digits), house/flat/street, landmark (optional), city, pincode. Switch on **Make default**. Save. ✅ "Address saved". First address is always default.
3. [ ] ⚠️ Save with a 5-digit pincode, a short street (<3 chars), or an invalid phone. ✅ Error toast from the server (no inline validation).
4. [ ] ⚠️ Save with an unserviceable pincode (e.g. 110001). ✅ "Saved. We don't deliver to this pincode yet." and the address shows a red **Not serviceable** badge; it will not appear in checkout.
5. [ ] Edit and delete an address (delete asks to confirm; "No saved addresses" when empty). ✅ Deleted address is gone from checkout; old orders keep their address snapshot.

### 6.3 Checkout — COD
1. [ ] Cart (₹99 or more) → **Choose slot & pay**. ✅ Sections: Deliver to, Delivery time, Payment, Offers, Sabjii Coins (only if balance > 0), Bill details.
2. [ ] ✅ Address: only serviceable addresses of this area; default is preselected.
3. [ ] ✅ Delivery time: "We deliver every day, 7 AM – 11 PM"; slots for today/tomorrow/day after; first available is selected; "Full"/"Closed" slots are disabled. After 22:00 IST today's slot is "Closed". If nothing is open: "Ordering for today has closed. Please check back tomorrow from 7 AM."
4. [ ] ✅ Payment defaults to **Cash on delivery** with "+₹5 extra". Bill shows COD fee ₹5.
5. [ ] ✅ Delivery fee: ₹25 below ₹299 with the hint "Add ₹X more for free delivery"; **FREE** at ₹299+.
6. [ ] ⚠️ Item total below ₹99. ✅ "Minimum order is ₹99" in red; **Place order** disabled.
7. [ ] Apply coupon `WELCOME50` (item total ≥ ₹199). ✅ "WELCOME50 applied", discount row −₹50. Remove it works.
8. [ ] ⚠️ Apply `FRESH10` below ₹299, an unknown code, and a used-up code. ✅ Specific messages from section 4.
9. [ ] ✅ ETA line "Arrives in about … once out for delivery" appears if the address has coordinates (use "Use my current location" in the address). Open-box delivery note is visible.
10. [ ] Tap **Place order · ₹X**. ✅ Overlay "Placing your order… Please don't close this page"; then the order page with the green banner "Order placed! 🎉"; status **Placed**; the cart is emptied.
11. 🔁 **Admin/Manager** → Orders: the new order is listed as **New (PLACED)**, channel APP/WEB, with your name, pincode and slot. The Admin and Manager bell has "New order #…". Daily stock "Booked" for those items increased and "Left" decreased.
12. 🔁 Admin → Dashboard: "Placed today" and "Orders for <date>" increased.
13. [ ] ⚠️ While you hold checkout open, have someone drive an item to zero stock, then press Place. ✅ Error toast with a sold-out message and the quote reloads; no order is created.

### 6.4 Checkout — coins
1. [ ] Prerequisite: have coins (get them in scenario 12.1, or log in as a demo customer). A customer without coins does not see the Coins card.
2. [ ] ✅ Card reads "You have N coins · use up to M on this order". M = min(balance, 20% of item total after coupon). Toggle on. ✅ "Sabjii Coins" row reduces the total by M × ₹1.
3. [ ] ⚠️ Cart so small that 20% is 0. ✅ Toggle disabled ("add more items to use them").
4. [ ] Place the order. ✅ Balance drops immediately; history shows **Used**.
5. 🔁 Cancel the order → balance returns; history shows **Returned**.

### 6.5 Checkout — online payment
1. [ ] Choose **Pay online**, no extra fee, button reads **Pay ₹X**. Place the order.
2. [ ] **Mock mode:** a "Test payment" dialog; **Pay successfully** → order moves from *Payment pending* to **Placed** and shows "Paid online".
3. [ ] **Real mode:** Razorpay opens; pay with a test method. ✅ Same result. 📱 Success toast "Payment successful".
4. [ ] ⚠️ Close or cancel the payment. ✅ Toast "Payment not completed. You can retry from your order within 15 minutes." Order shows **Payment pending** with a **Pay ₹X** button.
5. [ ] ⚠️ Leave a pending order for 15+ minutes. ✅ It is auto-cancelled ("Payment not completed"); stock, coupon and coins are released.
6. [ ] ⚠️ Pay after the auto-cancel (real mode). ✅ Order stays cancelled and a full refund is created automatically.
7. 🔁 Admin → Orders: the pending order is hidden from the default list until paid; once paid it appears as **New**.

### 6.6 Orders and live tracking
1. [ ] Open **Orders**. ✅ Cards with thumbnail, `#orderNo`, status badge, "N items · date", amount; **Load older orders** / pager; "No orders yet" when empty.
2. [ ] Open an order. ✅ Tracker: Placed → Confirmed → Packed → Out for delivery → Delivered with the headline text; slot window; ETA before dispatch; item lines; bill breakdown (item total, coupon, coins, delivery fee or FREE, COD fee); final line "To pay on delivery / Paid in cash / Paid online".
3. 🔁 Follow the order through Ops and Rider steps (scenario 12.1) and watch the customer page update each step (web within 30 s; mobile within 20 s; pull to refresh). 📱 Each status also sends a push (needs a real device and allowed notifications): "Order confirmed", "Out for delivery 🚚", "Your delivery is at the door", "Delivered ✅".
4. [ ] ✅ When **Assigned/Out for delivery/Arrived**: "<rider name> will deliver your order". When **Arrived**: orange "Your delivery partner is at your door".
5. [ ] ✅ After pack with a shortage: items show **N unavailable** and the bill reduces; push "Some items were unavailable".
6. [ ] ✅ After delivery: **Download bill** (web) / **View bill** (mobile) opens the PDF "BILL OF SUPPLY" with invoice number; coins-earned banner "You earned N Sabjii Coins on this order."

### 6.7 Cancel (open-box)
1. [ ] On a **Placed** order choose **Cancel order**, pick a reason. ✅ Dialog text depends on the state; paid orders say the full amount goes back; coin orders say coins come back. Toast "Order cancelled" (web paid: "Cancelled. Your refund has been started.").
2. [ ] ✅ Order becomes **Cancelled** with "Cancelled: <reason>".
3. 🔁 Admin → Orders: shows Cancelled; Daily stock "Booked" drops back; slot capacity freed; coupon usage count returns; coins returned.
4. 🔁 For a paid order → Accountant → Refunds shows the cancel refund (auto-approved/processed).
5. [ ] Cancel at each later status (Confirmed, Packing, Packed, Assigned, Out for delivery, Arrived). ✅ All allowed; at Out for delivery/Arrived the dialog title is "Reject this order?"/"Reject whole order".
6. 🔁 Cancel after the rider was assigned/dispatched. ✅ The rider's order page turns red: "This order was cancelled… take it back to the store"; the rider gets a notification "Order cancelled".
7. [ ] ⚠️ Try to cancel a Delivered order. ✅ No Cancel button (API would say "already been delivered").
8. ⚠️ Known gap: a customer cancel sends no notification to the customer or to Admin/Manager (see watch list).

### 6.8 After delivery: rate, issue, reorder, bill
1. [ ] On a delivered order tap 1–5 stars. ✅ "Thanks for the rating!"; shows "You rated this order ★★★★☆". 🔁 Admin/Manager/Accountant → **Ratings** shows it and the Dashboard rating tile updates.
2. [ ] **Report an issue**: choose item (or whole order), type (Item missing / Damaged / Poor quality / Wrong item / Other), details, optional photo. ✅ "Thanks — we'll review it within a day." Issue appears under the order as **open**.
3. 🔁 Accountant / Admin → **Customer issues** shows it with photo, item and payment mode (see 10.5). When resolved, the customer sees status approved/rejected, a push "Issue reviewed", and a refund row.
4. [ ] ⚠️ Report an issue more than 24 h after delivery. ✅ "Issues can be reported within 24 hours of delivery". The button disappears.
5. [ ] **Order again** (Delivered/Partially delivered/Cancelled). ✅ Items added to cart; web toast "N items added to cart" and you go to the cart. Items no longer available are skipped without a message (known gap).

### 6.9 Delivered with returns (as the customer)
1. 🔁 Do scenario 12.2. ✅ Customer sees **Partially delivered**; items show "N returned · <reason>"; item total and final amount reduced (delivery fee and COD fee stay); push "Delivered with returns"; for prepaid orders a **Refunds** card shows amount and status (processed green / requested yellow / rejected red).

### 6.10 Sabjii Coins page
1. [ ] Open Account → Sabjii Coins. ✅ Balance "worth ₹N"; "How it works" (2% back, up to 20%, 1 coin = ₹1, returned on cancel); history with Earned / Used / Returned, "#orderNo" and running balance; empty "No coins yet".
2. [ ] ✅ After a delivered order of ₹500 final payable, you get 10 coins (₹50 → 1 coin).
3. [ ] ⚠️ POS counter sales and cancelled orders give no coins.

### 6.11 Profile, settings, notifications, logout, delete
1. [ ] **Edit profile**: change name and email; clear the email. ✅ "Profile updated"; mobile Home greets "Hi <first name> 👋". ⚠️ Empty name blocked; bad email → "Enter a valid email"; the phone is read-only.
2. [ ] **Settings**: toggle "Order updates" and "Offers & deals". ✅ "Preferences saved". With Order updates off, no push arrives (the in-app inbox still fills).
3. [ ] **Notifications**: open the bell. ✅ Unread rows highlighted; opening marks all read; tapping a row opens the order; web has **Mark all read** ("All caught up"); empty "All caught up".
4. [ ] **Help, Terms, Privacy, About** open. ✅ Contact values and support hours display (known: placeholders; support hours 6 AM–9 PM).
5. [ ] **Log out**. ✅ Confirm, toast, back to `/` (web) or login (mobile). The saved location stays.
6. [ ] ⚠️ **Delete account** with an active order. ✅ Refused: "You have orders in progress…".
7. [ ] **Delete account** with no active orders; type DELETE. ✅ Signed out; the same phone can sign up again as a brand-new customer; old orders and invoices remain for staff.

### 6.12 📱 Mobile-only customer checks
1. [ ] First launch: splash → login → Location (mandatory) → Home.
2. [ ] Home: "Deliver to <area>" button, coin chip, bell, greeting, auto-sliding banners, delivery info card, coins banner, categories, fresh picks, "Not fresh? Don't pay for it." card. Pull to refresh.
3. [ ] Browse: live search + category chips; combine them.
4. [ ] Floating cart bar on Home/Browse/Category/Item; cart tab badge.
5. [ ] Allow notifications on first login (real device only). Tap a push. ✅ Opens that order (`/order/:id`); a tap while logged out does nothing (known gap).
6. [ ] ⚠️ Airplane mode. ✅ Errors and empty states appear; the error text mentions "same Wi-Fi as the server" (known wording issue).
7. [ ] Kill the app after a real payment. ✅ Order is paid on reopen (server also learns through the payment webhook).
8. [ ] `/pay` modal (real mode): success toast, failure toast stays on page, dismiss toast goes back.

---

## 7. SUPER ADMIN — 🌐 web only (`/admin`)

Login: `/admin` with username and password. Not on mobile.

### 7.1 Login
1. [ ] Leave username or password empty. ✅ **Sign in** is disabled.
2. [ ] ⚠️ Wrong password. ✅ Inline red "Wrong username or password".
3. [ ] Correct credentials. ✅ Lands on `/admin/overview`.
4. [ ] ⚠️ While logged in as another role, open `/admin`. ✅ Notice "You are signed in as <role>. Log out first to use this page."
5. [ ] ⚠️ Try `/admin/overview` as a customer or Admin. ✅ Redirected away (to `/` or that role's home).
6. [ ] ⚠️ Try the OTP login with the super admin phone (9000000000). ✅ "Super admin signs in at /admin".

### 7.2 Overview (`/admin/overview`)
1. [ ] ✅ KPI cards: Areas, Orders today, Revenue today, Customers. Table: Area, Admin (or orange "No admin"), Pincodes, Staff, Orders today, Revenue today, Status Live/Paused. Refreshes every 60 s.
2. 🔁 Place a customer order; refresh. ✅ Orders today and Revenue today change (cancelled and payment-pending orders are excluded).

### 7.3 Areas (`/admin/areas`)
1. [ ] ✅ Cards: name, city, code, Live/Paused, first 8 pincodes (+N), admin name and phone, min order, delivery fee, free-above. Empty: "No areas yet".
2. [ ] **New area**: code `TST` (2–6 letters, uppercased), name, city, pincodes `999001, 999002` (comma/space separated), min order ₹99, fee ₹25, free above ₹299, auto-refund limit ₹200, Live on. ✅ "Area created with Morning & Evening slots" (the seeded slot text is a default Delivery slot 07:00–23:00).
3. [ ] ⚠️ Code longer than 6 or with digits; name < 2 chars; pincode not 6 digits. ✅ Server error toast. ⚠️ A pincode already used by another area. ✅ "This already exists" (409).
4. [ ] Edit the area (code is read-only). Change fees or pincodes. ✅ Saved; pincodes replace the whole list.
5. [ ] Set **Area is live** off. ✅ Status "Paused".
6. 🔁 Customer enters one of the new pincodes. ✅ Serviceable (when live). A paused area makes its pincodes "not serviceable" and the shop unavailable there.
7. 🔁 Edit fees → customer checkout quote reflects the new delivery fee/min order after a refresh.

### 7.4 Area admins (`/admin/admins`)
1. [ ] ✅ Table: Name, Phone, Area, Last login, Status Active/Blocked, Edit, Block/Unblock.
2. [ ] **Assign admin**: phone (10 digits), full name, area (only areas with no admin). ✅ "Saved. They can now log in with OTP." The button is disabled if every area already has an admin (one admin per area).
3. [ ] ⚠️ Phone already registered as another staff role. ✅ Error "already registered as <Role>". ⚠️ Phone of an existing customer. ✅ Allowed; the customer becomes an admin and their sessions end.
4. [ ] Edit name or move to another free area.
5. [ ] **Block** an admin. ✅ Confirm; status Blocked; they are signed out (note: an already-issued access token may work for up to 15 minutes).
6. 🔁 New admin logs in at `/login` with OTP 9999. ✅ Lands on `/dashboard` for that area; the area name/code shows in the sidebar.
7. [ ] Profile, Help, Terms, Privacy from the avatar menu. ⚠️ Logout text says "You will need your OTP to sign back in" (wrong for super admin — wording issue).

---

## 8. ADMIN (area admin) — 🌐 web (`/dashboard`)

Use **7897897897** (Jabalpur). Admin sees every staff page for their own area only.

### 8.1 Dashboard (`/dashboard`)
1. [ ] ✅ Welcome card appears only when there are no orders. KPI tiles (each clickable): Orders for the selected date, Order value, Placed today, For next day, Items in stock, Riders online, Cash to collect, Customer rating. Refresh every 60 s.
2. [ ] Switch **Today / Tomorrow** and pick a custom date. ✅ Figures change; a custom date highlights neither tab.
3. [ ] ✅ Order pipeline (10 status tiles) links to `/dashboard/orders?status=…&date=…`. Last 7 days chart and By slot bars.
4. [ ] ✅ "Needs attention": Refunds to approve and Customer issues (Admin only), Open purchase orders, New orders to confirm; sold-out list ("Everything is in stock 🎉" when none).
5. [ ] ✅ Team card with **+ Vendor** and **+ Rider** quick buttons (open the staff form).
6. 🔁 Every number should move when you complete order/PO/refund actions elsewhere.

### 8.2 Orders list (`/dashboard/orders`)
1. [ ] Filters: date, slot, search ("Order no, phone, name"), status chips (All, New, Confirmed, Packing, On the way, Delivered, Cancelled). ✅ URL keeps date, slot and status.
2. [ ] ✅ Table columns: select (only PLACED rows), Order (link, time or "Counter" for POS), Customer (name or "Walk-in", phone, pincode), Slot, Items, Amount (+payment mode/status), Status, Rider. Refreshes every 30 s. Empty: "No orders here".
3. [ ] Tick several **New** orders → **Confirm N selected**. ✅ "N orders confirmed". Orders already confirmed are silently skipped.
4. 🔁 Customer sees "Confirmed" (and push "Order confirmed").
5. [ ] ⚠️ Changing the search text does not reset the page (known quirk).

### 8.3 Order detail and packing (`/dashboard/orders/:id`)
1. [ ] ✅ Header: order no, status, date/slot, channel (APP/WEB/POS). **Bill** and **Packing slip** buttons appear once invoiced / for non-POS.
2. [ ] Click **Mark confirmed** (PLACED) then **Mark packing** (CONFIRMED). ✅ Timeline shows each event with your name.
3. [ ] **Start packing** → enter packed quantity per item (0 to ordered). Reduce one line (a shortage). **Mark packed & generate bill**. ✅ "Packed. Bill <no>"; item shows "Short N"; invoice number is `JBP/2026-27/0000x`; final payable recomputed (delivery fee and COD fee stay; the discount is capped to what is left).
4. 🔁 Customer: item shows "N unavailable", total reduced, push "Some items were unavailable". For a prepaid order a shortage refund is created automatically (Accountant → Refunds, processed).
5. 🔁 Daily stock: reserved stock for the short quantity is released.
6. [ ] Pack directly from **Placed** (skipping confirm). ✅ Allowed.
7. [ ] **Assign rider** (appears at Packed/Assigned). ✅ Modal lists riders with name, phone, "N active", Online/Offline; first rider preselected; **Assign** → "N order(s) assigned". Offline riders can still be picked. Empty: "No active delivery partners. Add them on the Staff page."
8. 🔁 Rider (web or mobile) sees the order under To deliver; push "N new delivery/deliveries". Customer sees "<rider> will deliver your order".
9. [ ] **Reassign rider** works. ⚠️ There is no visible "Unassign rider" button (see watch list).
10. [ ] **Cancel order**: reason is required by the server (2–200 chars; default "Customer requested"). ✅ "Order cancelled, stock released"; paid orders show the note about refund. 🔁 Customer is notified "Order cancelled: <reason>"; stock, slot, coupon and coins are released; refund created for prepaid.
11. [ ] ✅ Customer card (tap-to-call phone, address, order note) and Bill card (items, coupon, coins, delivery fee, COD fee, payable, payment mode/status, cash collected, refunds).
12. [ ] ⚠️ Open an order from another area by changing the ID. ✅ 403 "This belongs to another area".

### 8.4 Pick list (`/dashboard/picklist`)
1. [ ] Choose date and slot. ✅ Per item: total to pick, pack-size breakdown, number of orders, print-only checkbox. Only orders in New/Confirmed/Packing (non-POS) count. **Print** hides filters. Empty: "Nothing to pick".
2. 🔁 Pack all orders → they leave the pick list.

### 8.5 Dispatch (`/dashboard/dispatch`)
1. [ ] ✅ Lists Packed orders (date, slot, pincode tabs) and a riders card with online/offline dot and "N active".
2. [ ] Select several orders → **Assign N orders**, choose a rider. ✅ All assigned together.
3. [ ] ⚠️ Select-all across pincode tabs may keep earlier selections (known quirk); limit 100 orders, no pager. Empty: "Nothing waiting".

### 8.6 Counter POS (`/dashboard/pos`)
1. [ ] Search an item and click a pack size to add it. Adjust +/− and trash. ✅ Total updates.
2. [ ] Fill optional customer phone (10 digits) and name, discount ₹, payment **Cash** or **UPI**. For cash enter received amount. ✅ "Return" (change) shows.
3. [ ] **Complete sale**. ✅ "Sale <orderNo> recorded", the bill PDF opens, the form resets.
4. 🔁 Orders list shows a **Counter** (channel POS) order marked Delivered and Paid; Daily stock "Booked" increases (only for items that have a stock row today); Reports → "By payment & channel" shows POS. No coins and no push are created.
5. [ ] ⚠️ Discount larger than the subtotal (capped to subtotal); phone under 10 digits (server error); out-of-stock item (error "sold out" only when a stock row exists).

### 8.7 Daily stock (`/dashboard/stock`)
1. [ ] Default date is **tomorrow**. Today/Tomorrow tabs and a date picker; filter box.
2. [ ] Edit **Sellable** quantities (kg/L/pcs). ✅ Edited rows turn green; **Save N changes** → "Stock saved".
3. [ ] ⚠️ Set sellable below Booked. ✅ Server: "N is already booked by customers; stock cannot go below that".
4. [ ] **Copy from previous day**. ✅ "Copied N items…"; items that already have a row are skipped.
5. [ ] **Wastage** on one item: quantity and reason. ✅ "Wastage recorded"; Sellable drops (never below Booked).
6. [ ] ⚠️ Clear a field and save. ✅ It saves as 0 (item becomes sold out). Switching the date silently discards unsaved edits.
7. 🔁 Customer shop shows the item as in stock / "Sold out" within ~20 s. A PO receipt with "Add to sellable stock" raises Sellable here.

### 8.8 Price board (`/dashboard/prices`)
1. [ ] Edit Price and MRP per pack size; untick **On sale** for one pack. **Save** → "N prices updated".
2. [ ] ⚠️ MRP lower than price. ✅ "MRP cannot be lower than the selling price".
3. 🔁 Customer sees new prices and the "% off"; the unticked pack disappears. A cart already holding the pack re-prices at checkout.

### 8.9 Items (`/dashboard/catalog`) — Admin only
1. [ ] ✅ List with image, name, category, unit, active pack badges, Active/Hidden, **Edit**. Search and category filter. Empty: "No items".
2. [ ] **New item**: name (min 2), category, "Sold by" unit, description, source tag, HSN. Add pack sizes (label, quantity in g/ml/pcs…, price, MRP). Add photos (JPG/PNG/WEBP ≤ 5 MB). **Save**. ✅ "Item created. Set its stock on the stock board."
3. [ ] ⚠️ No pack size ("Add at least one pack size"); name too short; non-image or > 5 MB upload ("Attach a JPG, PNG or WEBP image under 5 MB"). The unit is locked while editing.
4. [ ] **Nutrition**: toggle on; "Fill from our nutrition table"; per, calories, protein, carbs, fibre, fat, badge text (≤ 40), vitamins (name, amount, %DV), benefits. Toggle off to remove it. ✅ Saving other fields does not erase nutrition.
5. [ ] Toggle **Visible to customers** off. 🔁 Item disappears from the shop. A new item shows to customers only once stock exists.
6. [ ] ⚠️ A pack size removed on edit is deactivated (old orders/carts keep it).

### 8.10 Categories, Slots, Coupons, Banners
1. [ ] **Categories**: new (name, display order, optional image, visible). ✅ "Saved". Hiding a category hides it in the shop. No delete.
2. [ ] **Slots** (`/dashboard/slots`): cards show label, window, cutoff, capacity, days. New/Edit: name, start, end, cutoff, max orders per day, days chips, active. ✅ "Slot saved". ⚠️ End must be after start (server: "End time must be after start time"); at least one day. 🔁 Customer checkout shows the slot; capacity 1 → second order sees "Full". ⚠️ The form label says "Cutoff (hours before start)" but the server counts minutes before the slot's **end** (known wording issue; seeded cutoff is 60 min → orders close at 22:00).
3. [ ] **Coupons**: new with code (3–20 letters/digits, uppercase), description, type Flat or Percent, amount/percent (≤ 100), max discount (percent), min order, valid from/to, total uses, uses per customer (default 1), active. ✅ "Coupon saved". ⚠️ `validTo` earlier than `validFrom` → error; duplicate code → "already exists". 🔁 Customer sees it as a suggestion at checkout; inactive or expired gives "This coupon is not valid"; "Used N / limit" rises with orders. No delete.
4. [ ] **Banners**: new needs an image (Save disabled without one); title, subtitle, order, show on home. ✅ Appears in the customer home carousel (web and mobile). **Delete** asks to confirm and removes it permanently.

### 8.11 Staff and vendors (`/dashboard/staff`) — Admin only
1. [ ] Tabs: All, Manager, Accountant, HR, Delivery Partner, Vendor. ✅ Table with role badge, "● online" for riders, last login ("Never"), status. Empty: "No staff yet".
2. [ ] **Add staff**: phone (10 digits), name, role (Manager/Accountant/HR/Delivery/Vendor). For Vendor also business name, GSTIN, UPI, bank account, IFSC. ✅ "<name> can now log in with OTP".
3. [ ] ⚠️ Phone already a staff member of any role → conflict error. ⚠️ Phone of an existing customer → converted to that role (a note says so).
4. [ ] Edit name/role/vendor details. Changing role signs the person out.
5. [ ] **Block** a staff member. ✅ Confirm; status Blocked; they are signed out and cannot log in; rider also set offline.
6. 🔁 A new rider appears in Dispatch and Assign modal; a new vendor appears in the PO "Vendor" dropdown.
7. 🔁 Log in as the new staff number with OTP 9999: lands on that role's page.

### 8.12 Area settings (`/dashboard/settings`) — Admin only
1. [ ] Edit Minimum order, Delivery fee, Free delivery above, Instant doorstep refund limit, Purchase buffer % (0–100). **Save** → "Settings saved". Pincodes are read-only (managed by the super admin).
2. 🔁 Customer checkout fees change; Demand uses the new buffer; refund approval path changes (prepaid doorstep refunds above the limit need approval).

### 8.13 Demand and purchase orders (`/dashboard/supply/*`) — Admin and Manager
1. [ ] **Demand** (default tomorrow): columns Ordered, + Buffer (10%), To buy, On POs, Best rate (vendor), Other quotes. ✅ Quantities come from confirmed/active orders for that date.
2. [ ] Tick items → **Create PO**. ✅ Modal: vendor dropdown (default = cheapest overall; changing vendor re-prices), note, per-line quantity and rate, total. **Send to vendor**. ✅ "<poNo> sent to <vendor>"; status **SENT**.
3. 🔁 Vendor (web or mobile) sees "New purchase order <poNo>" (push + inbox) under **New**.
4. [ ] **Purchase orders** tabs: All, Awaiting vendor, To receive, Received, Closed. Open a PO. ✅ Table: Ordered, Vendor accepted (orange if reduced), Received, Rate, Value; notes both ways.
5. 🔁 Vendor **Accept/Adjust/Decline** (see 11.6). ✅ Admin/Manager get "<poNo> accepted/adjusted/rejected"; PO page updates.
6. [ ] **Receive goods**: pre-filled with accepted (or ordered) quantity; edit actual received; toggle "Add to sellable stock for <date>" (default on). **Confirm receipt**. ✅ "Goods received. ₹X added to vendor payable."
7. 🔁 Daily stock Sellable increases for that date; Accountant → Vendor payouts "Goods received" and Balance increase; Vendor → Payments shows "Supplied" and a push "Goods received…".
8. [ ] **Close PO**: confirm. ✅ No stock or payable change. ⚠️ Receiving twice → "Goods were already received".
9. [ ] ⚠️ A PO can be received while still **Sent** (vendor never replied). ⚠️ Closing a Rejected/Closed PO is not blocked.

### 8.14 Accounts and reports for Admin
Admin can do everything in section 10 (COD, Vendor payouts, Refunds, Issues, Reports) and Ratings. See section 10.

### 8.15 Bell, profile, help
1. [ ] Bell shows unread count (refresh 60 s). Notifications page: "Mark all read". Clicking an item opens the order or PO.
2. [ ] Profile: change name/email; phone not editable. Settings: "Work updates" toggle. Help/Terms/Privacy open. **Log out** asks for confirmation.

---

## 9. MANAGER — 🌐 web

Use **9111111111**. Manager can run operations, stock, prices, supply and reports, but not accounting or setup.

1. [ ] ✅ Sidebar shows: Dashboard, Orders, Pick list, Dispatch, Counter POS, Daily stock, Price board, Demand, Purchase orders, Reports, Ratings. No Items, Categories, Slots, Coupons, Banners, Staff, Settings, COD, Vendor payouts, Refunds, Customer issues.
2. [ ] Repeat sections **8.1–8.8** and **8.13** (Dashboard, Orders, Order detail with confirm/pack/assign/cancel, Pick list, Dispatch, POS, Stock, Prices, Demand/POs). ✅ All work the same.
3. [ ] ✅ Dashboard "Needs attention" hides Refunds and Customer issues; the Team card has no Manage/+ buttons.
4. [ ] ⚠️ Type an Admin-only URL (`/dashboard/catalog`, `/dashboard/staff`, `/dashboard/settings`, `/dashboard/slots`, `/dashboard/coupons`, `/dashboard/banners`, `/dashboard/categories`). ✅ **Expected:** blocked. **Likely:** the page shell opens but data calls return 403 (toast or error state). Record exactly what you see (watch list).
5. [ ] ⚠️ Type `/dashboard/accounts/refunds`. ✅ Same check as above.
6. 🔁 Manager actions are visible to Admin: orders confirmed/packed/assigned, stock/price edits, POs created.
7. [ ] Reports: date range, CSV downloads, Net sales cards (see 10.6).

---

## 10. ACCOUNTANT — 🌐 web

Use **9222222222**. Landing page: **COD cash**. `/dashboard` redirects here.

### 10.1 Orders (read-only)
1. [ ] ✅ Orders list and detail load; **no** bulk confirm, no packing, assign or cancel buttons.

### 10.2 COD cash (`/dashboard/accounts/cod`)
1. [ ] ✅ Date picker (default today); cards Expected, Received, Pending; table of riders with COD deliveries, Expected, Received, Status (open/short/settled).
2. [ ] Pre-req: a rider delivered a COD order (scenario 12.1). Click **Receive cash**. ✅ Modal: amount defaults to expected; red "Short by ₹X" when lower; note field.
3. [ ] Record the full amount. ✅ Toast "Settled". Record less. ✅ "Recorded as short".
4. [ ] ✅ **Edit** reopens a settled row (a repeat settle overwrites the earlier deposit).
5. 🔁 Rider (web "Cash status" / mobile "Me" tab) shows OPEN → SETTLED/SHORT; Admin Dashboard "Cash to collect" updates.
6. [ ] Empty day: "No cash collected".

### 10.3 Vendor payouts (`/dashboard/accounts/vendors`)
1. [ ] ✅ Per vendor: Goods received, Paid, Balance (orange when > 0). **Ledger** lists Date, Entry, Reference, Amount (+/−). **Pay** is disabled when balance ≤ 0.
2. [ ] **Pay**: shows vendor UPI/bank details; amount defaults to the balance; UTR/reference. **Record payment** → "Payment recorded".
3. [ ] ⚠️ Pay more than the balance. ✅ Not blocked (balance goes negative) — note it.
4. 🔁 Vendor → Payments: "Paid" rises, "Amount due" falls, entry "Payment received"; push "Payment sent" (tapping it opens nothing — known gap).

### 10.4 Refunds (`/dashboard/accounts/refunds`)
1. [ ] Tabs: **Waiting** and **All**. ✅ Rows: order link, customer, reason with source (doorstep, issue, cancel, shortage), amount, status (with "auto" tag).
2. [ ] Pre-req: a prepaid order with a doorstep return **above ₹200** (scenario 12.3). **Approve** → confirm. ✅ "Refund approved — The customer has been notified."
3. [ ] **Reject** needs a reason. ✅ "Refund rejected"; the customer sees "Your refund request was declined" and the reason.
4. 🔁 Customer's order Refunds card changes status; push "Refund processed" / "Refund update".
5. [ ] ⚠️ Approve an already-decided refund. ✅ "already been decided".

### 10.5 Customer issues (`/dashboard/accounts/issues`)
1. [ ] Tabs **Open** and **All**. ✅ Cards show photo (opens full size) or "No photo", type, status, item or "Whole order", description, order link, customer and payment mode.
2. [ ] **Review**: refund amount defaults to the suggestion (line price × delivered qty); change it; note to customer; **Approve refund** or **Reject**. ✅ "Issue resolved".
3. [ ] ⚠️ Enter more than the maximum refundable. ✅ Capped to what was paid minus earlier refunds.
4. [ ] ⚠️ Resolve an already-resolved issue. ✅ "already resolved".
5. 🔁 Customer sees status approved/rejected, a refund row, and a push "Issue reviewed".

### 10.6 Reports (`/dashboard/reports`) — Admin, Manager, Accountant
1. [ ] Default range: last 7 days. Change **From/To**. ✅ Cards: Net sales (with order count), Gross item value, Discounts, Refunds; "Net sales by day"; "By payment & channel"; "Top items".
2. [ ] Download **Orders CSV**, **Items CSV**, **Purchases CSV**. ✅ Files named `<kind>-<from>-to-<to>.csv`; open in Excel (UTF-8 with BOM).
3. [ ] ⚠️ From later than To → API error ("from … to"); a range with no sales has no empty message.
4. 🔁 Totals match the orders you delivered (delivered + partially delivered, by slot date).

### 10.7 Ratings and bell
1. [ ] Ratings: average and count, cards with stars, comment ("No comment") and order. ✅ Matches customer ratings. Pager. Bell/notifications, profile, help work as for other staff.

---

## 11. HR, DELIVERY and VENDOR

### 11.1 HR — 🌐 web (`9333333333`)
1. [ ] Log in. ✅ Lands on `/dashboard/hr`. Sidebar has only **HR**.
2. [ ] ✅ Page shows a "Coming soon" placeholder (staff onboarding, KYC, attendance, payroll — phase 2). The HR role has no working backend features.
3. [ ] Bell, Profile, Help, Terms, Privacy, Log out work.
4. [ ] ⚠️ Type `/dashboard/orders`, `/dashboard/staff`. ✅ Expected: blocked. Record what you see (page shell with a 403 is likely).
5. 🔁 Admin → Staff: HR user is listed; blocking them signs them out.

### 11.2 DELIVERY (rider) — 🌐 web (`/dashboard/deliveries`) and 📱 mobile
Use **9444444444** (Ravi). Admin must first assign an order to this rider (see 8.3).

**Web / mobile list**
1. [ ] ✅ Header with greeting, area, and an **Online/Offline** switch. Stat cards: Delivered today, Cash in hand (expected − deposited), Cash status.
2. [ ] Toggle **Offline** then **Online**. ✅ Switch holds. 🔁 Admin → Dispatch/Assign shows the rider's online dot and Dashboard "Riders online" changes. ⚠️ A failed toggle shows no error (known gap).
3. [ ] **To deliver** list refreshes every 30 s. ✅ Cards: `#orderNo`, status, customer name, pincode, slot, item count, "Collect ₹X" (COD) or "Prepaid". Sorted by slot, then pincode. Empty: "No deliveries assigned".
4. 🔁 Admin assigns an order. ✅ New card appears; push "N new delivery/deliveries" (mobile) opens the Deliveries tab.
5. [ ] **Done today** tab. ✅ Delivered/Partially delivered/Cancelled orders of today's slot date; empty "Nothing delivered yet today". ⚠️ Cancelled orders also appear here.

**Delivery detail** (`/dashboard/deliveries/:id` or mobile `/delivery/:id`)
1. [ ] ✅ Customer name and address; **Call** (opens the dialer) and **Navigate** (opens Google Maps; uses lat/lng if the address has it).
2. [ ] **Start delivery** (status Assigned). ✅ Status → Out for delivery. 🔁 Customer: "Out for delivery 🚚" and tracker moves; Admin order timeline logs it.
3. [ ] **I've arrived at the door**. ✅ Toast "Customer notified: you are at the door". 🔁 Customer sees the orange "partner is at your door" banner and gets a push.
4. [ ] ✅ Open-box card appears. For each item set **Return** quantity (0 up to delivered quantity). When > 0 choose a reason (Not fresh / Damaged / Wrong item / Short weight / Changed mind) and optionally a photo (mobile: camera or library; web: upload).
5. [ ] ✅ Payment card recalculates live. COD: "Collect cash ₹X" (and "Includes ₹5 cash-on-delivery fee"); "Cash received" is prefilled. Prepaid: "Prepaid" and "₹X will be refunded to the customer" when you return items.
6. [ ] **Mark delivered** → confirm. ✅ Toast "Delivered ✅"; goes back to the list. Order is **Delivered** (no returns) or **Partially delivered** (any return).
7. 🔁 Customer: push "Delivered ✅" / "Delivered with returns", coins earned (2% of final), bill PDF, rating and issue options appear. Admin: order Delivered; Dashboard counts change. Accountant: COD cash for this rider increases.
8. 🔁 Return everything (all items rejected). ✅ Final payable is ₹0; prepaid orders refund the whole held amount; the status is **Partially delivered**; no coins earned. There is **no** rider "cancel" button.
9. [ ] ⚠️ Customer cancels while you are on the screen. ✅ Within ~15 s the page shows the red cancelled banner "Do not hand it over. Bring the items back to the store." and the action buttons disappear.
10. [ ] ⚠️ Open another rider's order by URL. ✅ 403 "This order is not assigned to you".
11. [ ] ⚠️ From Out for delivery tap **Mark delivered** without tapping Arrived. ✅ Accepted (the arrived step is optional) — customer never sees the door alert.
12. [ ] ⚠️ Enter a cash amount different from the bill (e.g. 0 or more). ✅ Accepted; no validation. Record the value shown in Accountant COD.
13. [ ] ⚠️ A partial return with no photo. ✅ Allowed; photo is optional. Admin → order detail shows the "photo" link when provided.

**📱 Rider profile (Me tab)**
1. [ ] ✅ Header with name, role and area; "Today's cash": Collected, Handed to accountant, status badge (yellow open / green settled / red short).
2. [ ] Menu: Edit profile, Notifications, Settings ("Work updates" toggle), Help & information, Log out.
3. 🔁 After the Accountant settles cash, the badge changes (pull/reload).

### 11.3 VENDOR — 🌐 web (`/dashboard/vendor/*`) and 📱 mobile
Use **9555555555** (Patel Fresh Traders). Landing: Purchase orders.

**11.4 Today's rates**
1. [ ] Open **Today's rates** (web `/dashboard/vendor/rates`; mobile **Rates** tab with Today/Tomorrow chips). ✅ Every active item with a "₹ per kg/L/piece" input; saved rates prefilled, "—" when none.
2. [ ] Enter rates for several items → **Save**. ✅ "N rates saved"; edited rows get a green border (mobile).
3. [ ] ⚠️ Enter 0 or leave blank. ✅ Skipped; you cannot clear an existing rate. ⚠️ Save with nothing valid → server error. ⚠️ (Mobile) switching Today/Tomorrow drops unsaved edits.
4. 🔁 Admin/Manager → Demand shows "Best rate" and "Other quotes" using these rates; PO draft prices use them.

**11.5 Purchase orders list**
1. [ ] Tabs **New** (Sent), **Accepted** (Accepted + Adjusted), **All**. ✅ Card: PO no, status, "For <date> · N items · ₹total". Mobile refreshes every 60 s. Empty: "No orders here/No orders".
2. [ ] ✅ Declined, Received and Closed POs appear only under **All**.

**11.6 PO detail: accept, adjust, decline**
1. 🔁 Admin creates a PO for this vendor (8.13). ✅ Vendor gets a push/inbox "New purchase order <poNo>"; tapping it opens the PO.
2. [ ] ✅ Each line: item, rate (₹ per unit), **Requested**, an editable **You can supply** quantity, value; "Order value" updates live; Note field; store note.
3. [ ] Change nothing → **Accept order**. ✅ "Response sent to the store"; status **Accepted**.
4. [ ] Change one quantity (lower or higher) → button becomes **Send adjusted quantities**. ✅ Status **Adjusted**. ⚠️ A quantity higher than requested and a zero for every line are not blocked by the screen.
5. [ ] **Decline** → confirm. ✅ Status **Rejected**.
6. 🔁 Admin/Manager gets "<poNo> accepted/adjusted/rejected"; PO page shows "Vendor accepted" (orange when reduced) and the vendor note.
7. [ ] ⚠️ Re-submit an Accepted/Adjusted PO. ✅ Allowed while the store has not received goods; after Received/Rejected/Closed the page is read-only.
8. [ ] ⚠️ Open another vendor's PO by ID. ✅ 404.

**11.7 Payments (ledger)**
1. [ ] ✅ Cards "Goods supplied", "Paid to you", "Amount due"; entries "Supplied · <poNo>" and "Payment received" with reference; empty "No transactions yet" (mobile).
2. 🔁 After Admin/Manager **Receive goods** and Accountant **Pay**, numbers and entries update; pushes "Goods received…" and "Payment sent".

**11.8 Vendor profile**
1. [ ] ✅ Business name, GSTIN, UPI, bank account and IFSC are read-only ("To change payout details, contact your area admin."). Edit name/email only. Mobile: Notifications, Settings, Help, Log out.

---

## 12. Cross-role end-to-end scenarios

Use these as your main regression tests. Tick each hand-off.

### 12.1 Full COD order (customer → ops → rider → accounts)
| # | Role | Action | Expected / impact |
|---|---|---|---|
| 1 | Admin | Set stock for tomorrow/today | Items show in stock |
| 2 | Customer (9876543210) | Add ≥ ₹299 of items, COD, place order | Status Placed; Admin gets "New order" |
| 3 | Admin/Manager | Orders → bulk confirm | Customer: "Order confirmed" |
| 4 | Manager | Pick list shows the order's items | Quantities match |
| 5 | Manager | Open order → Start packing → pack everything → Mark packed | Invoice number created; customer can download the bill |
| 6 | Manager | Assign to rider Ravi | Rider gets a push; order in his list; customer sees "Ravi will deliver" |
| 7 | Rider | Start → Arrived → Mark delivered, cash = bill | Customer: Delivered, coins earned (2%); Admin dashboard counts update |
| 8 | Accountant | COD cash → Receive cash (full) | Rider's cash status SETTLED |
| 9 | Customer | Rate 5★ | Admin/Manager/Accountant Ratings show it |
| 10 | Accountant | Reports for today | Net sales includes this order |

### 12.2 Delivered with a return (COD)
1. Customer orders 2 items (COD, e.g. ₹400). Ops confirms, packs, assigns.
2. Rider arrives; returns 1 item with reason "Not fresh" and a photo; cash field shows the reduced bill (delivery fee and ₹5 COD fee stay); marks delivered.
3. ✅ Status **Partially delivered**; customer bill reduced; push "Delivered with returns"; coins = 2% of the **final** bill; no refund created (COD).
4. 🔁 Admin order detail shows "Returned N: Not fresh" and the photo link; Accountant COD expected = the reduced amount.
5. ⚠️ Stock is **not** returned to sellable stock for the returned item (known gap — compare Daily stock).

### 12.3 Prepaid order with doorstep rejection
1. Customer places an online (mock) order of about ₹600; rider returns items worth **less than ₹200**.
2. ✅ Refund is created already approved and processed; customer sees it on the order; paymentStatus "Partially refunded".
3. Repeat with returns **above ₹200**. ✅ Refund status **Requested** (yellow); Accountant → Refunds → Waiting shows it; Approve → customer is notified and the refund turns Processed; Reject (with reason) → customer sees the decline.
4. Change the limit in Admin → Area settings (e.g. ₹100) and repeat. ✅ New limit applies.

### 12.4 Cancel at every stage
Place several orders and cancel each at a different stage as the Customer: Payment pending, Placed, Confirmed, Packing, Packed, Assigned, Out for delivery, Arrived.
✅ After each cancel: status Cancelled; Daily stock Booked decreases; slot capacity restored; coupon and coins restored; prepaid orders get a refund; for Assigned and later the rider is notified and the order is marked cancelled on the rider screen.
Then repeat as Admin (Cancel order with a reason): ✅ the customer gets "Order cancelled: <reason>".

### 12.5 Supply chain (demand → PO → vendor → stock → payment)
1. Place a few customer orders for **tomorrow**.
2. Manager → Demand: quantities include a 10% buffer; a vendor with rates shows as Best rate.
3. Create a PO for vendor Patel (SENT). Vendor: sees it, **Adjusts** one quantity down. Manager sees Adjusted, with the orange "Vendor accepted".
4. Manager **Receive goods** with the toggle on. ✅ Stock board raised; payable raised.
5. Accountant → Vendor payouts → Pay partial amount with a UTR. ✅ Vendor ledger shows both lines; balance = supplied − paid.
6. ⚠️ Create a PO and let the vendor **Decline**; the Manager closes it. ✅ No stock or payable.

### 12.6 New area from scratch (Super admin → Admin → Customer)
1. Super admin creates area `TST` with pincode 999001, and assigns a new admin phone (e.g. 9000099999).
2. New admin logs in with OTP. ✅ Sidebar shows area TST. Admin adds a category, an item with prices, daily stock, adds a rider and a vendor, and (optionally) a banner and coupon.
3. Customer chooses pincode 999001, adds the address in that pincode and orders. ✅ Order appears only for admin TST (the Jabalpur admin cannot see it: 403 "This belongs to another area" by direct URL).
4. Super admin Overview shows TST with orders today.

### 12.7 Blocking and role change
1. Admin blocks the Manager while the Manager is logged in. ✅ Their session ends on next refresh; they cannot log in again ("This account is blocked"). ⚠️ An already-issued access token can still work for up to 15 minutes.
2. Admin changes a staff member's role (e.g. Delivery → Manager). ✅ They are signed out and land on the new role's page after login.
3. Admin adds a staff number that currently belongs to a **customer**. ✅ Converted; their orders and coins stay with the account, but they now use the web portal.

### 12.8 Stock and slot races
1. Set an item's stock to 2. Two customers (two browsers) each add 2 and place at nearly the same time. ✅ Only one succeeds; the other gets "is sold out for this delivery date".
2. Set slot capacity to 1 (Admin → Delivery slots). Customer A places an order, Customer B tries. ✅ B gets "This delivery slot just filled up" or sees "Full".
3. Set capacity back to 400.

### 12.9 Issue → refund
1. Customer reports "Damaged" on a delivered order (with photo). Accountant resolves with a partial refund and a note. ✅ Customer sees the refund and the "Issue reviewed" push; Reports show the refund subtracted from Net sales.

---

## 13. Role-guard matrix (try each URL while logged in as each role)

Expected = the role can use it. Anything else should send you away or show no data. Record deviations.

| URL | Guest | Customer | Super admin | Admin | Manager | Accountant | HR | Delivery | Vendor |
|---|---|---|---|---|---|---|---|---|---|
| `/` `/search` `/item/:id` `/category/:id` | ✔ | ✔ | ✔ (shows "My portal") | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ |
| `/cart` | login prompt | ✔ | empty | empty | empty | empty | empty | empty | empty |
| `/checkout` `/orders` `/account*` `/notifications` | → `/login?next=` | ✔ | → own home | → own home | → own home | → own home | → own home | → own home | → own home |
| `/dashboard` | → `/login` | → `/` | → `/admin/overview` | ✔ | ✔ | → COD page | → HR | → deliveries | → vendor |
| `/dashboard/catalog`, `/staff`, `/slots`, `/coupons`, `/banners`, `/categories`, `/settings` | → `/login` | → `/` | → own home | ✔ | ⚠️ should be blocked | ⚠️ | ⚠️ | ⚠️ | ⚠️ |
| `/dashboard/orders`, `/dashboard/orders/:id` | → `/login` | → `/` | ✘ | ✔ | ✔ | ✔ read-only | ⚠️ | ⚠️ | ⚠️ |
| `/dashboard/stock`, `/prices`, `/picklist`, `/dispatch`, `/pos`, `/supply/*` | → `/login` | → `/` | ✘ | ✔ | ✔ | ⚠️ | ⚠️ | ⚠️ | ⚠️ |
| `/dashboard/accounts/*` | → `/login` | → `/` | ✘ | ✔ | ⚠️ | ✔ | ⚠️ | ⚠️ | ⚠️ |
| `/dashboard/reports` | → `/login` | → `/` | ✘ | ✔ | ✔ | ✔ | ⚠️ | ⚠️ | ⚠️ |
| `/dashboard/feedback` (Ratings) | → `/login` | → `/` | ✘ | ✔ | ✔ | ✔ | ⚠️ | ⚠️ | ⚠️ |
| `/dashboard/deliveries*` | → `/login` | → `/` | ✘ | ⚠️ | ⚠️ | ⚠️ | ⚠️ | ✔ | ⚠️ |
| `/dashboard/vendor/*` | → `/login` | → `/` | ✘ | ⚠️ | ⚠️ | ⚠️ | ⚠️ | ⚠️ | ✔ |
| `/dashboard/hr` | → `/login` | → `/` | ✘ | ✔/⚠️ | ⚠️ | ⚠️ | ✔ | ⚠️ | ⚠️ |
| `/admin` (login page) | ✔ | ✔ | → overview | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ |
| `/admin/overview`, `/areas`, `/admins` | → `/admin` | → `/` | ✔ | → home | → home | → home | → home | → home | → home |

Key idea: the web only checks "is this any staff role" for `/dashboard/*`. The **sidebar** hides links, but the **API** is the real guard (403). So for every ⚠️ cell, note: does the page open, and does the data load or fail with a 403 error?

API checks (use browser dev tools → Network, or just observe toasts):
- Manager calling an Admin-only action (create item/coupon/staff) → 403 "You do not have access to this".
- Rider opening another rider's order → 403. Vendor opening another vendor's PO → 404. Customer opening another customer's order → 403/404.
- Admin of Jabalpur opening a Satna order or staff by ID → 403 "This belongs to another area".
- Super admin hitting normal admin screens → 403 (only areas, admins and overview work).

---

## 14. Notifications matrix

Every event creates an in-app notification (bell/inbox). **Push** (mobile) needs a real device, an EAS build with push credentials, allowed OS permission, and "Order/Work updates" on in Settings.

| Event | Who is notified | Message | Tap opens |
|---|---|---|---|
| Order placed (COD, or online once paid) | Customer; Admin and Manager of the area | "Order placed 🎉" / "New order #…" | Order |
| Confirmed | Customer | "Order confirmed" | Order |
| Packed with shortage | Customer | "Some items were unavailable" | Order |
| Assigned | Rider | "N new delivery/deliveries" | Deliveries list |
| Start delivery | Customer | "Out for delivery 🚚" | Order |
| Arrived | Customer | "Your delivery is at the door" | Order |
| Delivered / with returns | Customer | "Delivered ✅" / "Delivered with returns" | Order |
| Cancelled by staff | Customer | "Order cancelled: <reason>" | Order |
| Cancelled by customer after dispatch | Rider | "Order cancelled … return it to the store" | Delivery order |
| Cancelled by customer before dispatch | **nobody** (known gap) | — | — |
| Refund processed / declined | Customer | "Refund processed" / "Refund update" | Order |
| Issue reported | Accountant, Admin | "Issue reported on #…" | Order |
| Issue resolved | Customer | "Issue reviewed" | Order |
| PO created | Vendor | "New purchase order <poNo>" | PO |
| Vendor responds | Admin, Manager | "<poNo> accepted/adjusted/rejected" | PO |
| Goods received | Vendor | "Goods received… added to your ledger" | PO |
| Vendor payment recorded | Vendor | "Payment sent" (no tap target) | nothing |
| Offers | nobody (no sender exists) | — | — |

On **web** tapping a notification opens: customer `/orders/:id`; rider `/dashboard/deliveries/:id`; vendor `/dashboard/vendor/orders/:id`; other staff `/dashboard/orders/:id` or `/dashboard/supply/pos/:id`.

---

## 15. Watch list — suspected bugs and gaps found while reading the code

Confirm each one while testing, then mark it "bug", "by design" or "fixed".

| # | Where | What to check |
|---|---|---|
| 1 | Web `/dashboard/*` | Staff can open pages outside their role by typing the URL; only the API's 403 stops them. |
| 2 | HR | No backend features, placeholder page only; the Admin sidebar has no HR link. |
| 3 | Blocking | A blocked user keeps working until the 15-min access token expires. |
| 4 | Customer cancel | Sends no notification to the customer or Admin/Manager; the rider is told only after dispatch. |
| 5 | Doorstep returns | Returned items are not added back to sellable stock. |
| 6 | Pack shortage | Releases reserved stock but writes no stock movement row. |
| 7 | Web order page | "Order placed" text says "deliver today 7 AM–11 PM" even for a later slot. |
| 8 | Slots form | Label says hours before **start**; server stores minutes before **end** (default 60 min before 23:00 = 22:00). |
| 9 | Support info | Support hours (6 AM–9 PM) differ from delivery hours (7 AM–11 PM); phone, WhatsApp, email are placeholders (`+91 90000 00000`, `support@sabjiilelo.in`). |
| 10 | Location text | "Now delivering in Jabalpur and Satna" is hard-coded. |
| 11 | Rider | Can deliver without tapping Arrived; COD "Cash received" is not validated against the bill. |
| 12 | Rider cancel | The state machine allows it but no screen offers it. |
| 13 | Web ops order | The "Unassign rider" button can never appear; only "Reassign rider". |
| 14 | Mobile `/pay` | A bad or missing checkout parameter crashes the screen. |
| 15 | Mobile errors | Offline message says "your phone is on the same Wi-Fi as the server". |
| 16 | Mobile push | Tapping "Payment sent" does nothing; a push tapped while logged out is lost. |
| 17 | Mobile session | If refresh fails mid-session, check that the app returns to login and does not hang. |
| 18 | Vendor rates (mobile) | Switching Today/Tomorrow drops unsaved edits; a saved rate cannot be cleared. |
| 19 | Vendor PO | A quantity above the requested amount or all zeros is accepted by the screen. |
| 20 | Reorder | Skipped (unavailable) items are not mentioned to the customer. |
| 21 | Offers toggle | "Offers & deals" exists but no offer messages are ever sent. |
| 22 | Done tab (rider) | Titled "Delivered today" but includes cancelled orders; filters by slot date. |
| 23 | Receive goods | Allowed on a PO the vendor never answered; "Close PO" has no state check. |
| 24 | Vendor payment | Not capped at the balance (balance can go negative). |
| 25 | WELCOME50 | Does not check that it is the customer's first order. |
| 26 | Catalog cache | Stock and price changes can take ~20 s to show for customers. |
| 27 | Stock page | Clearing a field and saving sets stock to 0; switching dates drops unsaved edits without warning. |
| 28 | Audit log | Records are written but there is no screen or API to read them. |
| 29 | Super admin | Logout text mentions OTP though super admin uses a password; super admin cannot open normal admin screens. |
| 30 | Slot today | Today's slot is open before 7 AM (only the cutoff is enforced). |

---

## 16. Regression checklist and bug template

### 16.1 One-line regression checklist (tick before each release)
**Public:** [ ] location by pincode [ ] location by GPS [ ] browse/search [ ] item detail + nutrition [ ] OTP login all errors [ ] help/terms/privacy
**Customer:** [ ] cart add/remove [ ] address add/edit/delete [ ] COD order [ ] online (mock/real) order [ ] coupon [ ] coins use/earn/return [ ] min order + free delivery [ ] slot full/closed [ ] tracking [ ] cancel (each stage) [ ] bill PDF [ ] rating [ ] issue [ ] reorder [ ] profile/settings [ ] delete account [ ] push taps (mobile)
**Super admin:** [ ] login [ ] overview [ ] create/edit area [ ] pause area [ ] assign/block admin
**Admin:** [ ] dashboard [ ] orders/bulk confirm [ ] pack with shortage [ ] assign rider [ ] cancel [ ] pick list [ ] dispatch [ ] POS [ ] stock/wastage/copy [ ] prices [ ] items + nutrition [ ] categories [ ] slots [ ] coupons [ ] banners [ ] staff add/edit/block [ ] area settings [ ] demand/PO/receive/close
**Manager:** [ ] sidebar limited [ ] ops pages [ ] admin-only URLs blocked
**Accountant:** [ ] COD settle/short [ ] vendor pay + ledger [ ] refund approve/reject [ ] issue resolve [ ] reports + CSVs [ ] ratings [ ] orders read-only
**HR:** [ ] placeholder only
**Rider:** [ ] online/offline [ ] list [ ] start [ ] arrived [ ] returns with reason/photo [ ] COD cash [ ] deliver [ ] done tab [ ] cash status
**Vendor:** [ ] rates [ ] PO accept/adjust/decline [ ] ledger [ ] profile
**Cross-role:** [ ] 12.1 [ ] 12.2 [ ] 12.3 [ ] 12.4 [ ] 12.5 [ ] 12.6 [ ] 12.7 [ ] 12.8 [ ] 12.9

### 16.2 Bug report template
```
Title:
Role / account used:
Platform: Web (browser + version) / Mobile (Android or iOS + build)
Environment: Render (date/time tested)
Guide step:  (e.g. 8.3 step 3)
Steps to reproduce:
 1.
 2.
Expected result:
Actual result:
Other roles affected / cross-role impact:
Screenshot or video:
Severity: Blocker / Major / Minor / Cosmetic
```
