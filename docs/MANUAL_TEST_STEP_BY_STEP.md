# Sabjii Le Lo — Step-by-Step Test Runbook

**How to use:** start at Step 1 and go down. Do not skip around. Every step says **who** does it, **what** to do, and **what you must see**. Tick the box when it passes. If it fails, write the step number in the bug log (end of this file) and continue.

This runbook covers **every role** on **web and mobile**, in one connected story. The same test data flows through all roles, so the order matters.
(The topic-by-topic reference with extra detail is `docs/MANUAL_TEST_GUIDE.md`.)

---

## Read this first (5 minutes)

### Who you need to be (windows / devices)
Keep these logged in at the same time so you can jump between them. **Use separate browser profiles or different browsers (Chrome, Edge, Firefox). Do not use two incognito windows of the same browser: they share cookies and log each other out.**

| Tag in the steps | Who / where | Login |
|---|---|---|
| **[W1 Customer]** | Browser profile 1, web shop | phone `9876543210`, OTP `9999` |
| **[W2 Admin]** | Browser profile 2 | phone `7897897897`, OTP `9999` |
| **[W3 Manager]** | Browser profile 3 | phone `9111111111`, OTP `9999` |
| **[W4 Accountant]** | Browser profile 4 | phone `9222222222`, OTP `9999` |
| **[W5 Rider]** | Browser profile 5 | phone `9444444444` (Ravi), OTP `9999` |
| **[W6 Vendor]** | Browser profile 6 | phone `9555555555` (Patel Fresh Traders), OTP `9999` |
| **[W7 SuperAdmin]** | Browser profile 7 | `/admin`, username `superadmin`, password from the Render env var `SUPERADMIN_PASSWORD` (local default `Sabjii@123`) |
| **[W8 HR]** | any profile when needed | phone `9333333333` |
| **[W9 SatnaAdmin]** | any profile when needed | phone `7797897897` |
| **[Phone1 Customer]** | Android phone with the preview APK | phone `9876543210` or a new number |
| **[Phone2 Rider/Vendor]** | second phone, or the same phone after logging out | Ravi `9444444444`, vendor `9555555555` |

If you have fewer browser profiles, simply log out and log in as the next role when a step says so. If you have no phone, skip the sections marked **MOBILE** (steps are independent of the web ones).

URLs: Web = `https://sabjiilelo-main-client.onrender.com`, Super admin = `…/admin`, API check = `https://sabjiilelo-main-server.onrender.com/health`.

### Fixed test data used everywhere
| Item | Unit | Packs (price / MRP) | Stock you will set |
|---|---|---|---|
| **QA Tomato** | kg | 500 g ₹22 / ₹25 · 1 kg ₹40 / ₹50 | 100 kg |
| **QA Apple** | kg | 1 kg ₹120 / ₹150 | **3 kg** (small, on purpose) |
| **QA Papaya** | piece | 1 pc ₹150 / ₹180 | 50 pcs |

Coupons: `WELCOME50` (₹50 off, min ₹199), `FRESH10` (10%, max ₹40, min ₹299), and `QA20` which you create.
Rules to remember: min order ₹99 · delivery ₹25 (free from ₹299) · COD fee ₹5 · coins earn 2% / use up to 20% · instant doorstep refund up to ₹200 · online payment auto-cancels after 15 min · orders close 22:00 IST.

### Test orders (named so you can follow them)
| Name | What | Where it goes |
|---|---|---|
| **Order T** | online, left unpaid | auto-cancels after 15 min |
| **Order A** | COD, 3 Tomato 1 kg + 2 Apple, FRESH10 | full delivery with a shortage |
| **Order B** | online, 4 Papaya + coins | one Papaya returned → instant refund |
| **Orders C, D** | online, 4 Papaya each | 2 Papaya returned → refund needs approval (C approved, D rejected) |
| **Orders E2–E7** | COD, 1 Papaya each | cancelled at different stages |
| **Order S** | COD, for **tomorrow** | feeds Demand → Purchase order |
| **Order M1** | placed on the **mobile app** | delivered by the mobile rider |

### Before you start
- Run this runbook between **07:00 and 21:30 IST**. After 22:00 today's slot is closed and the steps that need "today" will not work.
- Expect the first request to Render to be slow (up to a minute).

---

## PHASE 0 — Check the system is up

- [ ] **Step 1** **[any browser]** Open `https://sabjiilelo-main-server.onrender.com/health`. ✅ A short "ok" style response (wait up to 60 s if the server was asleep).
- [ ] **Step 2** **[any browser]** Open the web URL. ✅ The shop home page loads (logo, search bar, a location popup).
- [ ] **Step 3** **[you]** Write down: date and time, browser versions, phone model and Android version, APK build. ✅ Recorded in the bug log header.
- [ ] **Step 4** **[W2 Admin]** Open `/login`, enter `7897897897` → Get OTP. ✅ A green box says "Testing mode: OTP is 9999". If it says anything else (for example OTP by SMS), stop and ask the developer: the guide assumes OTP 9999.

---

## PHASE 1 — Public visitor (nobody logged in) — web

- [ ] **Step 5** **[W1 Customer]** In a fresh browser profile open the web URL (not logged in). ✅ The "Delivery location" popup opens by itself.
- [ ] **Step 6** **[W1]** Type `12345` and press Check. ✅ "Enter a 6-digit pincode".
- [ ] **Step 7** **[W1]** Type `110001` and press Check. ✅ "We're not in your area yet — we're growing fast!"
- [ ] **Step 8** **[W1]** Click "Use my current location". Choose **Block** for the browser permission. ✅ A message about location being blocked and that you can type your pincode.
- [ ] **Step 9** **[W1]** Type `482001` and press Check. ✅ The popup closes. The header shows "Delivering to Jabalpur · 482001".
- [ ] **Step 10** **[W1]** Look at the home page. ✅ Banner area, four promise cards (one says "Free delivery above ₹299"), a Sabjii Coins banner, category tiles, "Today's fresh picks" or "Restocking" if no stock yet.
- [ ] **Step 11** **[W1]** Reload the page. ✅ The location is remembered (no popup).
- [ ] **Step 12** **[W1]** Click the location in the header, enter `485001`, Check. ✅ Header now says Satna. The products and prices belong to Satna.
- [ ] **Step 13** **[W1]** Switch back to `482001`. ✅ Jabalpur again.
- [ ] **Step 14** **[W1]** Open Help (`/help`). Search the word "refund". ✅ Matching answers are shown open. Search `zzzz`. ✅ `No answers match "zzzz"`.
- [ ] **Step 15** **[W1]** Open `/terms`, `/privacy`, `/about`. ✅ Each opens without login.
- [ ] **Step 16** **[W1]** Open `/cart`. ✅ "Your basket is waiting — Log in…".
- [ ] **Step 17** **[W1]** Open `/checkout`. ✅ You are sent to `/login?next=/checkout`.
- [ ] **Step 18** **[W1]** Open `/dashboard`. ✅ You are sent to `/login`.
- [ ] **Step 19** **[W1]** Open `/admin/overview`. ✅ You are sent to `/admin` (the super admin login).

### Login screen checks (still logged out)
- [ ] **Step 20** **[W1]** Open `/login`. Type `98765` and press Get OTP. ✅ "Enter a valid 10-digit mobile number".
- [ ] **Step 21** **[W1]** Type `5123456789` (starts with 5). ✅ Same error.
- [ ] **Step 22** **[W1]** Type letters. ✅ Letters are ignored; max 10 digits.
- [ ] **Step 23** **[W1]** Enter `9876543210` → Get OTP. ✅ Step 2 shows "Sent to +91 9876543210", four boxes, "Resend OTP in 30s" and the "Testing mode: OTP is 9999" box.
- [ ] **Step 24** **[W1]** Enter `1111`. ✅ "Incorrect OTP", boxes clear. Repeat 4 more times. ✅ After the 5th wrong try: "Too many wrong attempts. Request a new OTP."
- [ ] **Step 25** **[W1]** Press "Change number", enter the number again, Get OTP. ✅ A new OTP is accepted (request again if needed).
- [ ] **Step 26** **[W1]** Wait for the 30 s timer. ✅ "Resend OTP" becomes clickable.
- [ ] **Step 27** **[W1]** Enter `9999`. ✅ Auto-verifies as you type the 4th digit and you land on `/` logged in as Anjali.
- [ ] **Step 28** **[W1]** Open `/dashboard`. ✅ You are sent back to `/` (customers cannot use the staff portal).
- [ ] **Step 29** **[W1]** Open `/login` while logged in. ✅ You are sent to the shop, not shown the login form.

---

## PHASE 2 — Super Admin (web `/admin`)

- [ ] **Step 30** **[W7 SuperAdmin]** Open `/admin`. ✅ Username and password form. "Sign in" is disabled while a field is empty.
- [ ] **Step 31** **[W7]** Enter `superadmin` and a wrong password. ✅ Red message "Wrong username or password".
- [ ] **Step 32** **[W7]** Enter the correct password. ✅ You land on `/admin/overview`. Sidebar: Overview, Areas, Area admins. There is no notification bell.
- [ ] **Step 33** **[W7]** Read the Overview. ✅ Cards: Areas, Orders today, Revenue today, Customers. Table with Jabalpur and Satna, each with an admin name, pincodes, staff count, Live status. Write down "Orders today" and "Revenue today" for Jabalpur.
- [ ] **Step 34** **[W7]** Open **Areas**. ✅ Cards for Jabalpur (JBP) and Satna (SAT) with pincodes, admin name/phone, min order ₹99, delivery ₹25, free above ₹299.
- [ ] **Step 35** **[W7]** Click **New area**. Code `TST`, name `QA Test Area`, city `QA City`, pincodes `999001 999002`, leave fees at defaults, **Area is live** on. Save. ✅ "Area created…". The new card appears with "no admin".
- [ ] **Step 36** **[W7]** Try to create another area with code `TOOLONG1` (more than 6 letters). ✅ An error toast, nothing is created.
- [ ] **Step 37** **[W7]** Try to create an area with pincode `482001` (already used). ✅ Error "This already exists".
- [ ] **Step 38** **[W7]** Open **Area admins**. ✅ Table with the two seeded admins, Active status.
- [ ] **Step 39** **[W7]** Click **Assign admin**: phone `9000099999`, name `QA TST Admin`, area `TST`. Save. ✅ "Saved. They can now log in with OTP." The new admin appears in the table.
- [ ] **Step 40** **[W7]** Try to assign another admin to `TST`. ✅ TST is not offered (one admin per area).
- [ ] **Step 41** **[W7]** Try to assign the phone `9111111111` (an existing manager) as admin. ✅ Error "already registered as…".
- [ ] **Step 42** **[W7]** Edit `QA TST Admin`: change the name to `QA TST Admin 2`. ✅ Saved.
- [ ] **Step 43** **[W7]** Open **Profile** from the avatar menu. ✅ Name and read-only details. Open Help, Terms, Privacy from the menu. ✅ They open.
- [ ] **Step 44** **[W1]** Log out as the customer first, then open `/login` and enter `9000000000` → OTP `9999`. ✅ "Super admin signs in at /admin". Then log back in as `9876543210` (OTP 9999).

(You will come back to Super Admin in Phase 16 for the new-area end-to-end test.)

---

## PHASE 3 — Admin sets up the shop (web, Jabalpur)

- [ ] **Step 45** **[W2 Admin]** Log in at `/login` with `7897897897` / `9999`. ✅ You land on `/dashboard`. The sidebar shows "JBP" and the area name.
- [ ] **Step 46** **[W2]** Check the **sidebar** list. ✅ Dashboard, Orders, Pick list, Dispatch, Counter POS, Daily stock, Price board, Items, Categories, Delivery slots, Coupons, Banners, Demand, Vendors, Purchase orders, COD cash, Vendor payouts, Refunds, Customer issues, Reports, Ratings, Staff, Area settings. **No** HR link.
- [ ] **Step 47** **[W2]** Read the **Dashboard**. ✅ Tiles for orders, order value, placed today, items in stock, riders online, cash to collect, rating. Pipeline tiles, last-7-days chart. Note the numbers (they will change later).
- [ ] **Step 48** **[W2]** Click Today / Tomorrow and pick another date. ✅ Numbers change.

### Categories
- [ ] **Step 49** **[W2]** Open **Categories**. ✅ Table with seeded categories.
- [ ] **Step 50** **[W2]** Click **New category**: name `QA Veg`, display order `99`, visible on, no image. Save. ✅ "Saved". It appears in the table.
- [ ] **Step 51** **[W2]** Try a name with 1 letter. ✅ Error toast.

### Items (QA Tomato, with nutrition)
- [ ] **Step 52** **[W2]** Open **Items** → **New item**. Name `QA Tomato`, category `QA Veg`, sold by **kg**, description `QA test tomato`, source tag `Local farm`. ✅ Form opens with one default pack row.
- [ ] **Step 53** **[W2]** Set pack 1: quantity `500` g, price `22`, MRP `25`. Add pack 2: quantity `1000` g (1 kg), price `40`, MRP `50`. ✅ Labels fill in automatically.
- [ ] **Step 54** **[W2]** Try to save with MRP 10 and price 22 on a pack. ✅ Error "MRP cannot be lower than the selling price" (or similar). Fix MRP back.
- [ ] **Step 55** **[W2]** Upload a photo: first try a `.pdf` or a file bigger than 5 MB. ✅ Rejected ("Attach a JPG, PNG or WEBP image under 5 MB"). Then upload a real JPG/PNG/WEBP. ✅ A thumbnail appears; hovering it shows a remove X.
- [ ] **Step 56** **[W2]** Turn on the **Nutrition** toggle. Click "Fill from our nutrition table" if it appears, or enter: per `100 g`, calories `18`, protein `0.9`, carbs `3.9`, fibre `1.2`, fat `0.2`, card badge `Rich in Vitamin C`, add a vitamin row (Vitamin C, 14 mg, 16%), and one benefit line. ✅ Fields accept the values.
- [ ] **Step 57** **[W2]** Keep **Visible to customers** on and Save. ✅ "Item created. Set its stock on the stock board." You return to the list and see QA Tomato with two pack badges.
- [ ] **Step 58** **[W2]** Create **QA Apple**: category `QA Veg`, sold by kg, one pack 1000 g (1 kg), price `120`, MRP `150`, no nutrition. Save. ✅ Created.
- [ ] **Step 59** **[W2]** Create **QA Papaya**: category `QA Veg`, sold by **piece**, one pack quantity `1` (1 pc), price `150`, MRP `180`. Save. ✅ Created.
- [ ] **Step 60** **[W2]** Try to save a new item with no pack sizes (remove all but you cannot). ✅ You cannot remove the last pack ("remove" is disabled).
- [ ] **Step 61** **[W2]** Search "QA" in the Items list. ✅ Three items. Filter by category `QA Veg`. ✅ Same three.
- [ ] **Step 62** **[W2]** Open QA Tomato again to edit. ✅ The unit is locked (cannot change). Nutrition is still there.

### Stock
- [ ] **Step 63** **[W2]** Open **Daily stock**. ✅ The default date is **tomorrow**. Tabs Today / Tomorrow, a date box, and "Filter items".
- [ ] **Step 64** **[W2]** Filter for "QA". ✅ Three items with "Not set" or empty stock.
- [ ] **Step 65** **[W2]** Click the **Today** tab. Enter sellable: QA Tomato `100`, QA Apple `3`, QA Papaya `50`. Press **Save N changes**. ✅ "Stock saved". Rows show Booked 0, Left = the numbers you entered.
- [ ] **Step 66** **[W2]** Click the **Tomorrow** tab. Press **Copy from previous day**. ✅ "Copied N items…" (it copies all items that have no stock yet, including seeded ones). Check QA Tomato 100, QA Apple 3, QA Papaya 50.
- [ ] **Step 67** **[W2]** On QA Papaya (today) click **Wastage**, quantity `1`, reason `QA test`, Record. ✅ "Wastage recorded". Sellable becomes 49. Now set Papaya sellable back to `50` and Save. ✅ Saved.
- [ ] **Step 68** **[W2]** Try to type `-5` or clear a field and look. ✅ Negative not accepted; (a blank field would save as 0, so do **not** save blanks).

### Prices
- [ ] **Step 69** **[W2]** Open **Price board**. Filter "QA". ✅ Rows for QA Tomato (two packs), QA Apple, QA Papaya with price, MRP and the "On sale" tick.
- [ ] **Step 70** **[W2]** Set QA Apple's price to `150` and MRP to `140`. Save. ✅ Error: MRP cannot be lower than the price. Set them back to `120` / `150`. Save. ✅ "N prices updated" (or no change).

### Slots
- [ ] **Step 71** **[W2]** Open **Delivery slots**. ✅ One slot "Delivery" 07:00–23:00, capacity 400, all 7 days active. Cutoff shows 1 hour before the end.
- [ ] **Step 72** **[W2]** Click Edit on it. Try to set End time earlier than Start time. ✅ Error "End time must be after start time". Cancel without saving.

### Coupons
- [ ] **Step 73** **[W2]** Open **Coupons**. ✅ WELCOME50 and FRESH10 exist, Active.
- [ ] **Step 74** **[W2]** Click **New coupon**: code `qa20` (type lower case), description `QA 20%`, type **Percent**, 20, max discount `50`, min order `100`, valid from today to +30 days, uses per customer `3`, active. Save. ✅ "Coupon saved". The code shows as `QA20` (upper case).
- [ ] **Step 75** **[W2]** Try to create `QA20` again. ✅ Error "already exists".
- [ ] **Step 76** **[W2]** Try a coupon with a valid-to date earlier than valid-from. ✅ Error.

### Banners
- [ ] **Step 77** **[W2]** Open **Banners** → **New**. ✅ Save is disabled until you upload an image. Upload an image, title `QA Banner`, subtitle `Testing`, order `99`, show on home on. Save. ✅ The banner card appears.

### Staff
- [ ] **Step 78** **[W2]** Open **Staff**. ✅ Tabs All, Manager, Accountant, HR, Delivery Partner, Vendor. The seeded team is listed with last login and status.
- [ ] **Step 79** **[W2]** Click the **Delivery Partner** tab. ✅ Ravi and Sunil with online/offline markers.
- [ ] **Step 80** **[W2]** Click **Add staff**: phone `9000088888`, name `QA Rider`, role **Delivery Partner**. Save. ✅ "QA Rider can now log in with OTP". Listed.
- [ ] **Step 81** **[W2]** Try to add the same phone again. ✅ Error "already registered as…".
- [ ] **Step 82** **[W2]** Click **Add vendor**: phone `9000077777`, name `QA Vendor`, business name `QA Fresh Co`, GSTIN, UPI `qa@upi`, bank account `1234567890`, IFSC `HDFC0001234`. Save. ✅ Listed with the business name.

### Area settings
- [ ] **Step 83** **[W2]** Open **Area settings**. ✅ Min order ₹99, delivery fee ₹25, free above ₹299, instant refund limit ₹200, purchase buffer 10%. Pincodes are read-only. Do **not** change anything now.

### Bell and profile
- [ ] **Step 84** **[W2]** Click the bell. ✅ The notifications list (empty, or demo notifications). Click "Mark all read" if shown. ✅ "All caught up".
- [ ] **Step 85** **[W2]** Open Profile, Help, Terms, Privacy. ✅ They open. In Profile the phone is not editable.

---

## PHASE 4 — Vendor sets today's rates (web)

- [ ] **Step 86** **[W6 Vendor]** Log in at `/login` with `9555555555` / `9999`. ✅ You land on `/dashboard/vendor/orders`. The sidebar shows only the supplier group: Purchase orders, Today's rates, Payments.
- [ ] **Step 87** **[W6]** Open **Today's rates**. ✅ Every active item with a ₹ input per unit. Search or scroll to QA Tomato, QA Apple, QA Papaya.
- [ ] **Step 88** **[W6]** Enter QA Tomato `25` (per kg), QA Papaya `100` (per piece), leave QA Apple blank. Save. ✅ "2 rates saved".
- [ ] **Step 89** **[W6]** Reload the page. ✅ The saved rates (25 and 100) are still there; Apple is empty.
- [ ] **Step 90** **[W6]** Open **Payments**. ✅ Cards "Goods supplied", "Paid to you", "Due" (seed numbers or zero) and the ledger list.
- [ ] **Step 91** **[W6]** Open **Purchase orders**. ✅ Tabs New, Accepted, All. Note what is there (seed POs).

(Vendor PO accept / adjust / decline comes later, in Phase 12 (web) and Phase 15 (phone).)


---

## PHASE 5 — Customer shops and places Order A (web)

### 5a. Profile and address (before shopping)
- [ ] **Step 92** **[W1 Customer]** Make sure you are logged in as `9876543210`. Open **Account**. ✅ Profile card (initial, name, phone), stats Orders / Coins / Member since, menu list.
- [ ] **Step 93** **[W1]** Open **Edit profile**. Change the name to `Anjali QA`, set email `anjali.qa@example.com`. ✅ "Profile updated". The phone number is read-only.
- [ ] **Step 94** **[W1]** Clear the name and try to save. ✅ Save is disabled. Type email `abc`. ✅ "Enter a valid email" on save. Restore name `Anjali QA`, clear the email field, Save. ✅ Saved with no email.
- [ ] **Step 95** **[W1]** Open **Saved addresses**. ✅ List (the seeded address in 482001, or "No saved addresses").
- [ ] **Step 96** **[W1]** Click **Add a new address**. Click "Use my current location" and allow. ✅ Pincode/city/street filled and a toast "Location filled in". (If the browser blocks it, just continue.)
- [ ] **Step 97** **[W1]** Fill: label **Home**, name `Anjali QA`, phone `9876543210`, line `12 Napier Town, QA Lane`, landmark `Near QA Temple`, city `Jabalpur`, pincode `482001`. Tick **Make default**. Save. ✅ "Address saved". It shows a "Default" badge.
- [ ] **Step 98** **[W1]** Add another address with pincode `110001`, label **Work**, other fields valid. ✅ "Saved. We don't deliver to this pincode yet." The card has a red **Not serviceable** badge.
- [ ] **Step 99** **[W1]** Add an address with a 5-digit pincode and one with phone `12345`. ✅ Error toast each time (nothing saved).
- [ ] **Step 100** **[W1]** Delete the `110001` address. ✅ Confirm dialog "Delete this address?" then it disappears.

### 5b. Browse and the item page
- [ ] **Step 101** **[W1]** Go to Home. ✅ Your **QA Banner** is in the banner carousel (it may take up to 30 s; reload). The `QA Veg` category tile is present.
- [ ] **Step 102** **[W1]** Click the `QA Veg` category. ✅ Three items: QA Tomato, QA Apple, QA Papaya with prices; each has an Add button.
- [ ] **Step 103** **[W1]** Type "qa tom" in the search bar and press Enter. ✅ `Results for "qa tom"` with QA Tomato. Search "zzzz". ✅ "No matches".
- [ ] **Step 104** **[W1]** Open **QA Tomato**. ✅ Name, source note "🌱 Local farm", description, "Availability for delivery <today>", two pack cards (500 g ₹22 with ₹25 struck through and "12% off"; 1 kg ₹40 with ₹50 struck through and "20% off"), the **Nutrition** card (per 100 g, calories 18, vitamin bars, benefits) and the freshness promise.

### 5c. Cart limits
- [ ] **Step 105** **[W1]** On QA Tomato click Add on the **500 g** pack once. ✅ A stepper replaces Add. The cart (header or bottom bar) shows 1 item and ₹22.
- [ ] **Step 106** **[W1]** Open **Cart**. ✅ Line "QA Tomato 500 g ₹22". Total ₹22.
- [ ] **Step 107** **[W1]** Press **Choose slot & pay** → Checkout. ✅ Red "Minimum order is ₹99" and the Place order button is disabled. Go back to the cart.
- [ ] **Step 108** **[W1]** Set the 500 g pack to 0 (trash icon). ✅ Line removed; cart empty ("Your cart is empty").
- [ ] **Step 109** **[W1]** Add QA Tomato **1 kg** and increase to **3**. ✅ Cart total ₹120.
- [ ] **Step 110** **[W1]** Add QA Apple 1 kg and try to increase to 4. ✅ Stops at **3** (all stock) with the toast "That is all we have for this slot". Reduce Apple to **2**. ✅ Cart total ₹360 (Tomato ₹120 + Apple ₹240). The "You save" line shows the MRP saving.

### 5d. Sold-out handling (needs the Admin window)
- [ ] **Step 111** **[W2 Admin]** Daily stock → Today tab → set QA Apple sellable to `0` → Save. ✅ Saved.
- [ ] **Step 112** **[W1]** Wait ~30 seconds, reload the Cart. ✅ The Apple line shows **Sold out** in red, a banner says some items are sold out, and **Choose slot & pay** is disabled.
- [ ] **Step 113** **[W2]** Set QA Apple sellable back to `3` → Save.
- [ ] **Step 114** **[W1]** Wait ~30 s, reload the Cart. ✅ The Apple line is normal and checkout is enabled again.

### 5e. Checkout rules (try before you place)
- [ ] **Step 115** **[W1]** Remove the QA Apple line from the cart (set it to 0) so the cart is Tomato ×3 = ₹120, then open Checkout. ✅ Address = your default 482001 address. "Delivery time" says "We deliver every day, 7 AM – 11 PM" and offers today / tomorrow / day after slots (first available is selected).
- [ ] **Step 116** **[W1]** Look at the Bill. ✅ Items ₹120, Delivery fee ₹25 with the hint "Add ₹179 more for free delivery", COD fee ₹5 (COD is the default), total ₹150.
- [ ] **Step 117** **[W1]** Apply coupon `WELCOME50`. ✅ A message that you need to add ₹79 more (minimum ₹199). The coupon is not applied.
- [ ] **Step 118** **[W1]** Apply `FRESH10`. ✅ Message that you need to add more (minimum ₹299).
- [ ] **Step 119** **[W1]** Apply `NOPE123`. ✅ "This coupon is not valid".
- [ ] **Step 120** **[W1]** Switch payment to **Pay online**. ✅ COD fee row disappears; total ₹145; button reads "Pay ₹145". Switch back to Cash on delivery. ✅ Total ₹150 again.
- [ ] **Step 121** **[W1]** Go back to Cart and add **QA Apple ×2**. Open Checkout again. ✅ Items ₹360, delivery fee **FREE**, COD ₹5.
- [ ] **Step 122** **[W1]** Apply `FRESH10`. ✅ "FRESH10 applied", discount **−₹36**, total **₹329**. Press Remove. ✅ Total ₹365. Apply again. ✅ ₹329.
- [ ] **Step 123** **[W1]** Look for the "Sabjii Coins" card. ✅ It is **not shown** (you have 0 coins). (If you already have coins, note the balance.)
- [ ] **Step 124** **[W1]** Check the ETA line and the open-box notice. ✅ An "Open-box delivery" note is shown. (An ETA line appears only if the address has map coordinates.)

### 5f. Place Order A
- [ ] **Step 125** **[W1]** Press **Place order**. ✅ An overlay "Placing your order…", then the order page with a green "Order placed! 🎉" banner, status **Placed**, your slot, and the bill: items ₹360, coupon −₹36, delivery FREE, COD fee ₹5, "To pay on delivery ₹329". **Write down the order number as Order A** (format `JBP000xxx`).
- [ ] **Step 126** **[W1]** Open **Orders**. ✅ Order A is in the list with its status and ₹329. The cart is now empty.
- [ ] **Step 127** **[W1]** Open the Order A page and look at the tracker. ✅ Five steps (Placed, Confirmed, Packed, Out for delivery, Delivered); "Placed" is the current step.

### 5g. Place Order T (online payment, left unpaid)
- [ ] **Step 128** **[W1]** Add **QA Papaya ×1** (₹150). Go to Checkout. ✅ Delivery ₹25. Total is ₹180 for COD or ₹175 online.
- [ ] **Step 129** **[W1]** Choose **Pay online** and place the order. ✅ A "Test payment" dialog (mock) or the Razorpay popup (real).
- [ ] **Step 130** **[W1]** **Cancel/close** the payment dialog. ✅ Toast "Payment not completed. You can retry from your order within 15 minutes."
- [ ] **Step 131** **[W1]** Open that order from Orders. ✅ Status **Payment pending**, a strip "Pay ₹175" button. **Write down the time as Order T** — it must auto-cancel 15 minutes later (checked in Phase 9).
- [ ] **Step 132** **[W2 Admin]** Open **Orders** (today). ✅ **Order A** is listed as **New** with your name and pincode. **Order T is not shown** (payment-pending orders are hidden).
- [ ] **Step 133** **[W2]** Open **Daily stock → Today**. ✅ QA Tomato Booked **3 kg**, QA Apple Booked **2 kg** (Left 1), QA Papaya Booked **1** (Order T's reserved Papaya).
- [ ] **Step 134** **[W2]** Open the **Dashboard**. ✅ "Placed today" went up by 1. Click the bell. ✅ A "New order … Order A" notification; click it and it opens Order A.

---

## PHASE 6 — Manager works Order A (confirm → pack → assign)

- [ ] **Step 135** **[W3 Manager]** Log in at `/login` with `9111111111` / `9999`. ✅ You land on `/dashboard`. The sidebar has: Dashboard, Orders, Pick list, Dispatch, Counter POS, Daily stock, Price board, Demand, Purchase orders, Reports, Ratings. **No** Items, Categories, Slots, Coupons, Banners, Staff, Area settings, COD, Vendor payouts, Refunds, Customer issues.
- [ ] **Step 136** **[W3]** On the Dashboard look at "Needs attention". ✅ "New orders to confirm" shows. There are **no** Refunds / Customer issues entries and no Team "Manage" button.
- [ ] **Step 137** **[W3]** Open **Orders**. ✅ Order A is listed with status **New**. Use the status chip "New". ✅ Only New orders.
- [ ] **Step 138** **[W3]** Open Order A. ✅ Header with order number, "APP" or "WEB" channel, slot; items; customer card (name, phone, address, note); bill card (items ₹360, coupon, delivery free, COD ₹5, payable ₹329); timeline with "Placed".
- [ ] **Step 139** **[W3]** Click **Mark confirmed**. ✅ Status **Confirmed**; the timeline adds an entry with your name.
- [ ] **Step 140** **[W1 Customer]** Reload Order A (wait up to 30 s). ✅ Tracker moved to **Confirmed**.
- [ ] **Step 141** **[W3]** Open **Pick list** for today. ✅ QA Tomato **3 kg** (3 × 1 kg pack), QA Apple **2 kg** (2 × 1 kg pack) with "1 order". Click Print. ✅ A print view without filters.
- [ ] **Step 142** **[W3]** Back on Order A click **Start packing**. Set **QA Tomato packed = 2** (one short) and QA Apple packed = 2. Press **Mark packed & generate bill**. ✅ Toast "Packed. Bill JBP/2026-27/0000x". The status is **Packed**. Tomato shows "Short 1". The payable is now **₹289** (items ₹320 − coupon ₹36 + COD ₹5).
- [ ] **Step 143** **[W3]** Press **Bill** (PDF). ✅ A PDF "BILL OF SUPPLY" with the invoice number, items at packed quantities and total ₹289. Press **Packing slip**. ✅ A packing slip PDF.
- [ ] **Step 144** **[W3]** Open **Daily stock → Today**. ✅ QA Tomato Booked is now **2 kg** (the short kg was released); Apple Booked 2.
- [ ] **Step 145** **[W1 Customer]** Reload Order A. ✅ Tomato shows **"1 unavailable"**, the payable is **₹289**, the bill shows item total ₹320, coupon −₹36, delivery FREE, COD ₹5. The status is **Packed**. The notification list has "Some items were unavailable".
- [ ] **Step 146** **[W3]** On Order A press **Assign rider**. ✅ A list of riders with Online/Offline, "N active". Choose **Ravi** → Assign. ✅ "1 order(s) assigned"; the status is **Assigned**.
- [ ] **Step 147** **[W1]** Reload Order A. ✅ "Ravi will deliver your order" and the tracker shows Packed.

---

## PHASE 7 — Rider delivers Order A (web)

- [ ] **Step 148** **[W5 Rider]** Log in at `/login` with `9444444444` / `9999`. ✅ You land on `/dashboard/deliveries`. The sidebar shows only "My deliveries".
- [ ] **Step 149** **[W5]** Look at the header. ✅ Name, an **Online/Offline** switch, cards "Delivered today", "Cash in hand", "Cash status". Note the Cash in hand figure.
- [ ] **Step 150** **[W5]** Switch to **Offline**, then **Online** again. ✅ The switch holds each time.
- [ ] **Step 151** **[W5]** Look at the **To deliver** list. ✅ **Order A** is there with "Collect ₹289", pincode, slot, item count.
- [ ] **Step 152** **[W5]** Open Order A. ✅ Customer name and address, **Call** and **Navigate** buttons, item list, a note about collecting cash.
- [ ] **Step 153** **[W5]** Press **Start delivery**. ✅ Status **Out for delivery**.
- [ ] **Step 154** **[W1 Customer]** Reload Order A (≤ 30 s). ✅ **Out for delivery**.
- [ ] **Step 155** **[W5]** Press **I've arrived at the door**. ✅ Toast "The customer has been told you are at the door". The open-box section appears.
- [ ] **Step 156** **[W1]** Reload Order A (≤ 10 s). ✅ An orange alert "Your delivery partner is at your door".
- [ ] **Step 157** **[W5]** In the open-box section leave all returns at 0. Check the payment card. ✅ "Collect cash ₹289". "Cash received" is prefilled with 289. Press **Mark delivered** → confirm. ✅ Toast "Delivered!" and you return to the list.
- [ ] **Step 158** **[W5]** Look at the lists. ✅ Order A is under **Done today**. "Delivered today" is 1 higher and "Cash in hand" increased by ₹289.
- [ ] **Step 159** **[W1 Customer]** Reload Order A. ✅ Status **Delivered**. A coins banner "You earned 5 Sabjii Coins on this order" (2% of ₹289 = 5). A **Download bill** button, a rating row, **Report an issue** and **Order again**.

---

## PHASE 8 — Accountant settles cash; customer after-delivery features

### 8a. COD cash
- [ ] **Step 160** **[W4 Accountant]** Log in at `/login` with `9222222222` / `9999`. ✅ You land on **COD cash** (`/dashboard/accounts/cod`). The sidebar: Orders, COD cash, Vendor payouts, Refunds, Customer issues, Reports, Ratings. No Dashboard link.
- [ ] **Step 161** **[W4]** Open **Orders** and open Order A. ✅ You can see everything but there are **no** action buttons (no confirm, pack, assign, cancel).
- [ ] **Step 162** **[W4]** Go to **COD cash** (date = today). ✅ A row for Ravi: COD deliveries, Expected (includes ₹289), Received 0, status open.
- [ ] **Step 163** **[W4]** Press **Receive cash** on Ravi. ✅ The amount defaults to the expected amount. Change it to **₹9 less** than expected. ✅ A red "Short by ₹9". Save. ✅ Toast "Recorded as short"; status **short**.
- [ ] **Step 164** **[W5 Rider]** Reload your list. ✅ "Cash status" shows **short**.
- [ ] **Step 165** **[W4]** Press **Edit**, enter the full expected amount, Save. ✅ Toast "Settled"; status **settled**.
- [ ] **Step 166** **[W5]** Reload. ✅ "Cash status" **settled**.
- [ ] **Step 167** **[W2 Admin]** Dashboard. ✅ "Cash to collect" no longer includes Ravi's amount. "Order value" and delivered counts moved.

### 8b. Customer after delivery
- [ ] **Step 168** **[W1 Customer]** Open **Account → Sabjii Coins**. ✅ Balance **5** coins ("worth ₹5"). History shows "+5 Earned" with Order A and "Balance 5". The "How it works" card is shown.
- [ ] **Step 169** **[W1]** On Order A press **Download bill**. ✅ A PDF opens/downloads named after the order number.
- [ ] **Step 170** **[W1]** Tap **4 stars**. ✅ "Thanks for the rating!" and "You rated this order ★★★★☆".
- [ ] **Step 171** **[W1]** Press **Report an issue**. Choose item **QA Apple**, type **Damaged**, details `One apple was bruised`, add a photo. Submit. ✅ "Thanks — we'll review it within a day". The issue shows under the order as **open**.
- [ ] **Step 172** **[W1]** Press **Order again**. ✅ Toast about items added and you land on the Cart with QA Tomato ×3 and QA Apple ×2.
- [ ] **Step 173** **[W1]** Clear the cart (set both to 0). ✅ Empty cart.
- [ ] **Step 174** **[W1]** Open **Orders**. ✅ Order A shows **Delivered**, thumbnails, final amount ₹289.
- [ ] **Step 175** **[W1]** Open **Notifications** (the bell). ✅ A list including Order placed, Confirmed, "Some items were unavailable", Out for delivery, At the door, Delivered. Unread items are highlighted. Press **Mark all read**. ✅ "All caught up" and the dot disappears.
- [ ] **Step 176** **[W1]** Open **Account → Settings**. Turn **Offers & deals** off and on. ✅ Toast "Preferences saved" each time. Check the account details card and the **Delete account** and **Log out** buttons are there (do **not** delete now).
- [ ] **Step 177** **[W4 Accountant]** Ratings. ✅ Order A's 4-star rating appears (the average includes it). Customer issues. ✅ The new issue is listed as open (you will resolve it in Phase 11).
- [ ] **Step 178** **[W3 Manager]** Ratings. ✅ The same rating is visible.


---

## PHASE 9 — Online payment, coins, returns and refunds (Orders B, C, D)

### 9a. Order T should have expired
- [ ] **Step 179** **[W1 Customer]** Check how long ago you created **Order T**. If under 15 minutes, continue with 9b and come back to this step. Open Order T. ✅ Status **Cancelled**, reason "Payment not completed". (If it still says Payment pending after 17+ minutes, mark this step failed.)
- [ ] **Step 180** **[W2 Admin]** Daily stock → Today. ✅ QA Papaya Booked is **0** again (Order T's reservation was released).

### 9b. Place Order B (online + coins)
- [ ] **Step 181** **[W1]** Open **Account → Sabjii Coins**. ✅ Balance is **5**. Add **QA Papaya ×4** to the cart (₹600). Open Checkout.
- [ ] **Step 182** **[W1]** Look for the Sabjii Coins card. ✅ "You have 5 coins · use up to 5 on this order". Switch it **on**. ✅ A "Sabjii Coins" row of −₹5.
- [ ] **Step 183** **[W1]** Choose **Pay online**. ✅ No COD fee; delivery **FREE** (₹600 is above ₹299); total **₹595**; the button says "Pay ₹595".
- [ ] **Step 184** **[W1]** Place the order and complete the payment (mock: **Pay successfully**; real: use a Razorpay test method). ✅ The order opens with status **Placed** and "Paid online ₹595". **This is Order B.**
- [ ] **Step 185** **[W1]** Open **Sabjii Coins**. ✅ Balance **0**; the history has a "Used 5" row for Order B.

### 9c. Place Orders C and D (online, no coins)
- [ ] **Step 186** **[W1]** Add **QA Papaya ×4**, Checkout, **Pay online**, place and pay successfully. ✅ Placed, ₹600, "Paid online". **This is Order C.**
- [ ] **Step 187** **[W1]** Repeat exactly the same. ✅ **This is Order D.**
- [ ] **Step 188** **[W3 Manager]** Open **Orders**. ✅ B, C and D are listed as **New** (all prepaid).

### 9d. Manager processes all three together
- [ ] **Step 189** **[W3]** Tick the checkboxes of B, C and D (only New orders have a checkbox). Press **Confirm 3 selected**. ✅ Toast "3 orders confirmed". All three show **Confirmed**.
- [ ] **Step 190** **[W3]** Open **Pick list** (today). ✅ QA Papaya **12 pieces**, 3 orders.
- [ ] **Step 191** **[W3]** Open Order B → **Start packing** → make sure Papaya packed = **4** → **Mark packed & generate bill**. ✅ "Packed. Bill …". Repeat for C and D.
- [ ] **Step 192** **[W3]** Open **Dispatch**. ✅ The three packed orders are listed with pincode, slot and a "Prepaid" badge. The rider panel shows Ravi online with the number of active orders.
- [ ] **Step 193** **[W3]** Tick all three, press **Assign 3 orders**, choose **Ravi** → Assign. ✅ Toast about 3 orders assigned. The dispatch list is empty ("Nothing waiting").

### 9e. Rider delivers with returns
- [ ] **Step 194** **[W5 Rider]** Reload your list. ✅ B, C and D under **To deliver**, each marked **Prepaid** (no cash to collect).
- [ ] **Step 195** **[W5]** Open **Order B** → Start delivery → I've arrived. In the open-box section set **QA Papaya return = 1**. ✅ A reason picker appears (Not fresh / Damaged / Wrong item / Short weight / Changed mind) and a photo upload.
- [ ] **Step 196** **[W5]** Choose **Not fresh**, upload a photo. Look at the payment card. ✅ "Prepaid" and "₹150 will be refunded to the customer".
- [ ] **Step 197** **[W5]** Press **Mark delivered** → confirm. ✅ Toast "Delivered!".
- [ ] **Step 198** **[W1 Customer]** Open Order B. ✅ Status **Partially delivered**. Papaya shows "1 returned · Not fresh", item total ₹450, coins −₹5, final **₹445**, "Paid online". A **Refunds** card: ₹150 with a green **processed** badge. You earned **8 coins** (2% of ₹445).
- [ ] **Step 199** **[W2 Admin]** Open Order B. ✅ The items card shows "Returned 1: Not fresh" with a **photo** link; the bill card shows a ₹150 refund. Because ₹150 is under the ₹200 limit it was refunded **instantly**.
- [ ] **Step 200** **[W4 Accountant]** Refunds → tab **All**. ✅ A ₹150 refund for Order B (source doorstep) with an "auto" tag, status processed.
- [ ] **Step 201** **[W5 Rider]** Open **Order C** → Start → Arrived. Set Papaya return = **2**, reason **Damaged**, no photo. ✅ The payment card says "₹300 will be refunded to the customer". Mark delivered → confirm. (A photo is optional.)
- [ ] **Step 202** **[W5]** Open **Order D** and do the same: Start, Arrived, return **2** (reason **Wrong item**), Mark delivered.
- [ ] **Step 203** **[W1 Customer]** Open Order C. ✅ **Partially delivered**; Papaya "2 returned"; item total ₹300; a Refunds card ₹300 with a **yellow "requested"** badge (above the ₹200 limit, so it waits for approval). Same for Order D.
- [ ] **Step 204** **[W4 Accountant]** Refunds → tab **Waiting**. ✅ Two ₹300 refunds (C and D).
- [ ] **Step 205** **[W4]** Press **Approve** on Order C's refund → confirm. ✅ "Refund approved — The customer has been notified."
- [ ] **Step 206** **[W4]** Press **Reject** on Order D's refund; try to submit with an empty reason. ✅ A reason is required. Enter `QA reject test` → submit. ✅ "Refund rejected".
- [ ] **Step 207** **[W1]** Reload Orders C and D. ✅ C refund **processed** (green); D refund **rejected** (red). The notification list has "Refund processed" (C) and a declined refund message (D).
- [ ] **Step 208** **[W1]** Open **Sabjii Coins**. ✅ Balance is about **20** (8 + 6 + 6). Note the exact number.
- [ ] **Step 209** **[W2 Admin]** Stock board (today): QA Papaya **Booked** is **12** and Left 38. (Known gap: the 5 returned Papayas are **not** added back to stock. Write down what you see.)

---

## PHASE 10 — Cancel orders at every stage (Orders F, E2–E7)

### 10a. Order F: paid order with coupon + coins, then cancelled
- [ ] **Step 210** **[W2 Admin]** Coupons → note `QA20` "Used" (should be 0).
- [ ] **Step 211** **[W1 Customer]** Add **QA Papaya ×1**, Checkout, apply `QA20` ✅ discount **−₹30** (20% of ₹150), turn on **Sabjii Coins** (uses up to ~20 coins), choose **Pay online**. ✅ Total = 150 − 30 − coins + 25 delivery. Place and pay. **This is Order F.** ✅ Coins balance drops.
- [ ] **Step 212** **[W2]** Coupons. ✅ `QA20` Used = **1**.
- [ ] **Step 213** **[W1]** Open Order F → **Cancel order** → reason "Ordered by mistake". ✅ The dialog mentions the full amount goes back to your payment method and coins come back. Confirm. ✅ Toast "Cancelled. Your refund has been started." Status **Cancelled**.
- [ ] **Step 214** **[W1]** Open **Sabjii Coins**. ✅ The coins used came back (history "Returned"; balance back to ~20).
- [ ] **Step 215** **[W2]** Coupons. ✅ `QA20` Used back to **0**.
- [ ] **Step 216** **[W4 Accountant]** Refunds → **All**. ✅ A cancel refund for Order F for the amount paid, processed automatically.

### 10b. Place six COD orders (E2–E7)
- [ ] **Step 217** **[W2 Admin]** Stock board (today): write down QA Papaya **Booked** = ___ (should be 12). 
- [ ] **Step 218** **[W1 Customer]** Place **six** COD orders, each with **QA Papaya ×1** (₹150 + ₹25 delivery + ₹5 COD = ₹180). Write down their order numbers in the order placed: **E2, E3, E4, E5, E6, E7**. ✅ Each shows Placed; the cart empties each time.
- [ ] **Step 219** **[W2]** Stock board (today). ✅ Papaya Booked is now **18**.

### 10c. Move them to different stages
- [ ] **Step 220** **[W3 Manager]** Orders → tick **E3, E4, E5, E6** (not E2, not E7) → **Confirm 4 selected**. ✅ "4 orders confirmed".
- [ ] **Step 221** **[W3]** Open and pack **E4, E5, E6** fully (Start packing → Mark packed). ✅ Three packed. (E3 stays Confirmed.)
- [ ] **Step 222** **[W3]** Dispatch → select **E5, E6** → assign to **Ravi**. ✅ Assigned.
- [ ] **Step 223** **[W5 Rider]** Reload. ✅ E5 and E6 in the list. Open **E6** → **Start delivery**. ✅ E6 is **Out for delivery**; E5 stays **Assigned**.
- [ ] **Step 224** **[you]** Now the states are: **E2 Placed · E3 Confirmed · E4 Packed · E5 Assigned · E6 Out for delivery · E7 Placed**.

### 10d. Customer cancels five of them
- [ ] **Step 225** **[W1 Customer]** Cancel **E2** (reason "Ordered by mistake"). ✅ "Order cancelled". Status **Cancelled** with "Cancelled: Ordered by mistake". No cancel button anymore.
- [ ] **Step 226** **[W1]** Cancel **E3** (Confirmed). ✅ Same.
- [ ] **Step 227** **[W1]** Cancel **E4** (Packed). ✅ Same.
- [ ] **Step 228** **[W5 Rider]** Reload — E5 is still assigned. Now **[W1]** cancel **E5** (Assigned). ✅ Cancelled.
- [ ] **Step 229** **[W5 Rider]** Reload the list / open E5. ✅ E5 shows a **red banner** "This order was cancelled… take it back to the store" and no action buttons. The bell has "Order cancelled … return it to the store".
- [ ] **Step 230** **[W1]** Cancel **E6** (Out for delivery). ✅ The dialog title is **"Reject this order?"**. Confirm. ✅ Cancelled.
- [ ] **Step 231** **[W5]** Stay on E6 (or reopen it) for up to 15 seconds. ✅ The red cancelled banner appears and **Mark delivered** disappears.
- [ ] **Step 232** **[W1]** Open the notification list. ✅ **No** notification exists for your own cancellations (known gap — write what you see).

### 10e. Admin cancels E7
- [ ] **Step 233** **[W3 Manager]** Open **E7** → **Cancel order** → reason `Out of stock QA` → confirm. ✅ Toast "Order cancelled, stock released".
- [ ] **Step 234** **[W1]** Open E7. ✅ **Cancelled: Out of stock QA**; the notifications list has "Order cancelled: Out of stock QA".
- [ ] **Step 235** **[W2 Admin]** Stock board (today). ✅ QA Papaya **Booked back to 12**. Dashboard: the **Cancelled** pipeline tile increased. Orders → "Cancelled" chip shows T, F, E2–E7.
- [ ] **Step 236** **[W2]** Try to cancel a delivered order (open Order A). ✅ There is no Cancel button.

### 10f. Slot capacity and the cutoff
- [ ] **Step 237** **[W2 Admin]** Delivery slots → Edit "Delivery" → set **Max orders per day = 1** → Save. ✅ "Slot saved".
- [ ] **Step 238** **[W1]** Add Papaya ×1 and open Checkout. ✅ Today's slot is shown as **Full** (disabled); tomorrow is selectable.
- [ ] **Step 239** **[W2]** Set capacity back to **400** → Save. ✅ Saved. **[W1]** reload Checkout ✅ today's slot is available again.
- [ ] **Step 240** **[W1]** Clear the cart.

---

## PHASE 11 — Accountant: issues, reports, ratings

- [ ] **Step 241** **[W1 Customer]** Open Order B → **Report an issue** → whole order, type **Wrong item**, details `QA reject issue`, no photo → submit. ✅ Issue appears as **open**.
- [ ] **Step 242** **[W4 Accountant]** Open **Customer issues** (tab **Open**). ✅ Two issues: Order A (Apple, Damaged, **with a photo**, payment COD) and Order B (Whole order, Wrong item, no photo, payment online). Click the photo. ✅ Opens full size.
- [ ] **Step 243** **[W4]** On Order A's issue press **Review**. ✅ The refund amount is prefilled with a suggestion (the Apple line value). Change it to **₹60**, note `Partial QA refund`, press **Approve refund**. ✅ "Issue resolved".
- [ ] **Step 244** **[W4]** On Order B's issue press **Review** → **Reject** with the note `Item was correct`. ✅ "Issue resolved" (rejected).
- [ ] **Step 245** **[W4]** Switch the tab to **All**. ✅ Both appear as resolved (approved / rejected).
- [ ] **Step 246** **[W1 Customer]** Open Order A. ✅ The issue shows **approved** and a Refunds card ₹60. Open Order B ✅ issue **rejected**. Notifications list "Issue reviewed" twice.
- [ ] **Step 247** **[W1]** Try **Report an issue** on Order A again. ✅ It is still allowed within 24 hours (you can file another). Do **not** file it.
- [ ] **Step 248** **[W4]** Open **Reports**. ✅ Default range is the last 7 days. Cards: Net sales, Gross item value, Discounts, Refunds; "Net sales by day" (today has orders A–D); "By payment & channel" (COD and online, web); "Top items" (QA Papaya, QA Tomato, QA Apple near the top).
- [ ] **Step 249** **[W4]** Download **Orders CSV**, **Items CSV**, **Purchases CSV**. ✅ Three files named `orders-…`, `items-…`, `purchases-…`. Open the Orders CSV in Excel. ✅ It contains Orders A–F and E2–E7 with status and amounts.
- [ ] **Step 250** **[W4]** Set **From** later than **To**. ✅ An error (no data) — note what you see.
- [ ] **Step 251** **[W4]** Ratings. ✅ Average and count include the 4-star rating on Order A; "No comment" shown.
- [ ] **Step 252** **[W4]** Notifications bell. ✅ Items such as "Issue reported on …". Click one. ✅ It opens the order.
- [ ] **Step 253** **[W4]** Open the Profile page and change the name to `Pooja QA`, then back to `Pooja`. ✅ Saved. The phone is not editable.

---

## PHASE 12 — Supply chain: demand → purchase order → vendor → stock → payment

### 12a. Create demand with Order S (tomorrow)
- [ ] **Step 254** **[W1 Customer]** Add **QA Tomato 1 kg ×2** and **QA Papaya ×1**. Open Checkout and select **tomorrow's** slot (not today's). Choose COD and place. ✅ Order placed; the slot line shows tomorrow's date. Total ₹260 (₹230 + ₹25 + ₹5). **This is Order S.**

### 12b. Manager reads demand and sends a PO
- [ ] **Step 255** **[W3 Manager]** Open **Demand** (default = tomorrow). ✅ The subtitle says confirmed orders + 10% buffer. QA Tomato: Ordered **2 kg**, buffer **0.2 kg**, To buy **2.2 kg**, Best rate **₹25 per kg · Patel Fresh Traders**. QA Papaya: Ordered 1, To buy 2 (1 + rounded-up buffer).
- [ ] **Step 256** **[W3]** Tick **QA Tomato** only → **Create PO**. ✅ A modal: vendor defaults to Patel; quantity 2.2 kg; rate ₹25; total ₹55. Change the vendor dropdown to the other vendor and back. ✅ Rates update with the vendor.
- [ ] **Step 257** **[W3]** Enter the note `Deliver by 5 AM`, press **Send to vendor**. ✅ Toast "PO-JBP-… sent to Patel Fresh Traders", you land on the PO page with status **Sent**. **This is PO 1.**
- [ ] **Step 258** **[W3]** Go back to Demand. ✅ QA Tomato's "On POs" column shows 2.2 kg (green: covered).

### 12c. Vendor responds (adjust)
- [ ] **Step 259** **[W6 Vendor]** Reload **Purchase orders**. ✅ PO 1 in **New**. The bell shows "New purchase order …".
- [ ] **Step 260** **[W6]** Open PO 1. ✅ Item QA Tomato, rate ₹25/kg, Requested **2.2**, "You can supply" editable (2.2), the store's note "Deliver by 5 AM".
- [ ] **Step 261** **[W6]** Change "You can supply" to **2**. ✅ The primary button changes to **Send adjusted quantities**; order value updates to ₹50.
- [ ] **Step 262** **[W6]** Add the note `Only 2 kg available` and press the button. ✅ "Response sent". The status is **Adjusted**.
- [ ] **Step 263** **[W3 Manager]** Open PO 1. ✅ Status **Adjusted**; the column "Vendor accepted" shows **2** in orange; the vendor's note is shown. The bell has "… adjusted".

### 12d. Receive goods
- [ ] **Step 264** **[W3]** Press **Receive goods**. ✅ The received quantity is prefilled with 2. The toggle "Add to sellable stock for <tomorrow>" is on and a payable total of ₹50 shows.
- [ ] **Step 265** **[W3]** Press **Confirm receipt**. ✅ "Goods received. ₹50 added to vendor payable." Status **Received**. The Receive and Close buttons are gone.
- [ ] **Step 266** **[W3]** Open **Daily stock → Tomorrow**. ✅ QA Tomato sellable increased by **2 kg** (from 100 to 102).
- [ ] **Step 267** **[W6 Vendor]** Open **Payments**. ✅ "Goods supplied" rose by **₹50** and "Due" rose by ₹50; a ledger line "Supplied (PO-JBP-…)". The bell has "Goods received…".

### 12e. Accountant pays the vendor
- [ ] **Step 268** **[W4 Accountant]** Open **Vendor payouts**. ✅ Patel's "Goods received" rose by ₹50 and the Balance rose by ₹50.
- [ ] **Step 269** **[W4]** Press **Ledger** on Patel. ✅ Entries show the PO and earlier items. Close it.
- [ ] **Step 270** **[W4]** Press **Pay** on Patel. ✅ The vendor's UPI and bank details are shown; the amount defaults to the full balance. Change the amount to **₹30**, reference `UTR-QA-1`, press **Record payment**. ✅ "Payment recorded".
- [ ] **Step 271** **[W4]** Open the Ledger again. ✅ A "Payment" row −₹30 and the balance is ₹30 less.
- [ ] **Step 272** **[W6 Vendor]** Payments. ✅ "Paid to you" is ₹30 higher, "Due" ₹30 lower, an entry "Payment received · UTR-QA-1". The bell has "Payment sent".

### 12f. Decline and Close flows
- [ ] **Step 273** **[W3 Manager]** Demand → tick **QA Papaya** → Create PO → Patel, accept the default quantity → Send. ✅ **PO 2** created.
- [ ] **Step 274** **[W6]** Open PO 2 → press **Decline** → confirm. ✅ Status **Rejected**.
- [ ] **Step 275** **[W3]** Open PO 2. ✅ **Rejected** badge with the vendor's note. There is no Receive button.
- [ ] **Step 276** **[W3]** Create **PO 3** for QA Papaya the same way. **[W6]** open it and press **Accept order** (no changes). ✅ "Response sent"; status **Accepted**.
- [ ] **Step 277** **[W3]** Open PO 3 → press **Close PO** → confirm. ✅ Status **Closed**. **[W4]** Vendor payouts ✅ Patel's balance did **not** change.
- [ ] **Step 278** **[W3]** Purchase orders tabs: **All, Awaiting vendor, To receive, Received, Closed**. ✅ PO 1 under Received, PO 2 under Closed (rejected), PO 3 under Closed.
- [ ] **Step 279** **[W6]** Purchase orders tabs **New / Accepted / All**. ✅ PO 3 under All only (closed); PO 2 under All (declined).

---

## PHASE 13 — Counter POS (Manager)

- [ ] **Step 280** **[W3 Manager]** Open **Counter POS**. ✅ A search box and an item grid on the left, a bill panel on the right with **Cash / UPI** tabs.
- [ ] **Step 281** **[W3]** Search "QA Tomato" and click the **500 g** pack twice. ✅ A bill line with quantity 2 and ₹44.
- [ ] **Step 282** **[W3]** Enter customer phone `12345` and press **Complete sale**. ✅ An error "Enter a valid 10-digit mobile number" (nothing is created).
- [ ] **Step 283** **[W3]** Clear the phone, set discount **₹4**, choose **Cash**, received **₹100**. ✅ Total ₹40 and a "Return" (change) of **₹60**. Press **Complete sale**. ✅ Toast "Sale … recorded" and the bill PDF opens. The form resets.
- [ ] **Step 284** **[W3]** Open **Orders** (today). ✅ A new order with the **Counter** label, status **Delivered**, Paid. Open it. ✅ Channel POS and an invoice.
- [ ] **Step 285** **[W3]** Open **Daily stock → Today**. ✅ QA Tomato Booked rose by **1 kg**.
- [ ] **Step 286** **[W3]** Make a second POS sale: 1× QA Papaya, payment **UPI**, customer phone `9876543210`, name `Anjali QA`. ✅ Recorded.
- [ ] **Step 287** **[W1 Customer]** Look at **Orders** and **Sabjii Coins**. ✅ Note whether the POS order is visible (record what you see). ✅ **No coins** are earned for POS sales.
- [ ] **Step 288** **[W4 Accountant]** Reports → "By payment & channel". ✅ A **POS** row appears (cash and UPI).


---

## PHASE 14 — Who is allowed to do what (access and isolation tests)

For every "Try URL" step below: write down (1) **does the page open?** and (2) **does it show data or an error/403?** The correct result is "cannot use it". If the page opens and works, it is a bug; if it opens but only shows an error or empty data, note it as a "weak guard" (the watch list in `MANUAL_TEST_GUIDE.md` explains why).

### 14a. Manager and Accountant
- [ ] **Step 289** **[W3 Manager]** Try the URLs `/dashboard/catalog`, `/dashboard/categories`, `/dashboard/slots`, `/dashboard/coupons`, `/dashboard/banners`, `/dashboard/staff`, `/dashboard/settings`. ✅ Must not work for a manager (no data / error).
- [ ] **Step 290** **[W3]** Try `/dashboard/accounts/refunds`, `/dashboard/accounts/cod`, `/dashboard/accounts/vendors`. ✅ Must not work.
- [ ] **Step 291** **[W3]** Open the shop home `/`. ✅ The header shows **My portal** (not Login). Click Add on any item. ✅ Toast "Staff accounts cannot order".
- [ ] **Step 292** **[W4 Accountant]** Try `/dashboard/stock`, `/dashboard/prices`, `/dashboard/pos`, `/dashboard/supply/demand`, `/dashboard/dispatch`, `/dashboard/staff`. ✅ Must not work.
- [ ] **Step 293** **[W4]** Open `/dashboard`. ✅ You are redirected to the COD page.

### 14b. Rider, vendor and customer cannot see other people's data
- [ ] **Step 294** **[W5 Rider]** Copy the web address of **Order A** from your list (`/dashboard/deliveries/<id>`). Log out. Log in as **Sunil** (`9444444445` / 9999). Paste the address. ✅ Error "This order is not assigned to you".
- [ ] **Step 295** **[W5]** As Sunil try `/dashboard/orders` and `/dashboard/staff`. ✅ Must not work. Sunil's list is empty ("No deliveries assigned"). Log out.
- [ ] **Step 296** **[W6 Vendor]** Copy the address of **PO 1** (`/dashboard/vendor/orders/<id>`). Log out. Log in as the other vendor **Kisan** (`9555555556` / 9999). Paste. ✅ "Not found" / error. Kisan's PO list does not contain PO 1. Try `/dashboard/orders`. ✅ Must not work. Log out.
- [ ] **Step 297** **[W1 Customer]** Copy the address of Order A (`/orders/<id>`). Log out. Log in with a **brand-new number `9000011111`** (OTP 9999). ✅ A new customer with no name; Account says "Add your name". Paste Order A's address. ✅ Error / not found (you cannot see another customer's order).
- [ ] **Step 298** **[W1]** Set your location to `482001`, open Orders. ✅ "No orders yet". Keep this account for Phase 16 (do not delete it yet).

### 14c. HR
- [ ] **Step 299** **[W8 HR]** Log in at `/login` with `9333333333` / 9999. ✅ You land on `/dashboard/hr`. The sidebar has only **HR**.
- [ ] **Step 300** **[W8]** Read the page. ✅ A "Coming soon" placeholder (staff onboarding, KYC, attendance, payroll). HR has no working features.
- [ ] **Step 301** **[W8]** Try `/dashboard/orders`, `/dashboard/staff`, `/dashboard/deliveries`. ✅ Must not work.
- [ ] **Step 302** **[W8]** Open Profile, Help, Terms, Privacy and the bell. ✅ They open. Log out.

### 14d. Another area's admin (Satna) cannot see Jabalpur
- [ ] **Step 303** **[W2 Admin]** Open Order A in Orders and copy the address (`/dashboard/orders/<id>`).
- [ ] **Step 304** **[W9 SatnaAdmin]** Log in at `/login` with `7797897897` / 9999. ✅ Dashboard for **Satna** (sidebar badge "SAT"). Orders list does not contain any QA orders.
- [ ] **Step 305** **[W9]** Paste Order A's address. ✅ Error "This belongs to another area" (403).
- [ ] **Step 306** **[W9]** Open Items. ✅ **QA Tomato / QA Apple / QA Papaya are not there** (Satna has its own catalog). Log out.
- [ ] **Step 307** **[W1 Customer]** (customer `9000011111`) Change the location to `485001`, search "QA". ✅ No results: Satna does not sell the QA items. Set the location back to `482001`.

### 14e. Block, unblock and change role (Admin)
- [ ] **Step 308** **[W5]** Log in with the QA rider you created: `9000088888` / 9999. ✅ You land on `/dashboard/deliveries` with an empty list.
- [ ] **Step 309** **[W2 Admin]** Staff → find **QA Rider** → **Block** → confirm. ✅ Status **Blocked**.
- [ ] **Step 310** **[W5]** Reload the page. ✅ You are signed out and sent to the login page. (A blocked user's old session token can keep working for up to 15 minutes — if the page still works, reload again after a few minutes and note it.)
- [ ] **Step 311** **[W5]** Try to log in again with `9000088888`. ✅ "This account is blocked. Contact support."
- [ ] **Step 312** **[W2]** Press **Unblock** on QA Rider. ✅ Status **Active**. **[W5]** log in again ✅ works.
- [ ] **Step 313** **[W2]** Edit QA Rider and change the role to **Manager** → save. **[W5]** log out and log in again. ✅ You land on `/dashboard` with the **Manager** sidebar.
- [ ] **Step 314** **[W2]** Customer → staff conversion: first log in once as customer `9000022222` in any profile (creates the customer) and log out. Then **[W2]** Staff → Add staff: phone `9000022222`, name `QA Converted`, role **Accountant**. ✅ Saved with the note that it converts a customer. Log in with `9000022222` ✅ you land on the Accountant COD page.
- [ ] **Step 315** **[W2]** Block `QA Converted` and `QA Rider` at the end of the session (cleanup) — or leave them blocked. ✅ Status Blocked.

---

## PHASE 15 — MOBILE app (Android) — customer, rider, vendor

Skip this phase if you have no phone. Use the **preview APK**. Allow notifications when asked. Push notifications only work on a real phone.

### 15a. First launch and login
- [ ] **Step 316** **[Phone1 Customer]** Install and open the app. ✅ A cream splash with the logo, then the login screen "Login or sign up", a "+91" box and a "Get OTP" button.
- [ ] **Step 317** **[Phone1]** Enter `98765` → Get OTP. ✅ "Enter a valid 10-digit mobile number".
- [ ] **Step 318** **[Phone1]** Enter `9111111111` (a manager) → Get OTP → `9999`. ✅ "Your role uses the Sabjii Le Lo web portal. Please sign in on the web."
- [ ] **Step 319** **[Phone1]** Go back, enter `9876543210` → Get OTP. ✅ Four OTP boxes, "Resend OTP in 30s", green "Testing mode: OTP is 9999". Enter `1111`. ✅ "Incorrect OTP"; boxes clear. Enter `9999`. ✅ Signs in automatically.
- [ ] **Step 320** **[Phone1]** On the notification permission prompt choose **Allow**. ✅ Accepted (real phone only).
- [ ] **Step 321** **[Phone1]** You are sent to **Delivery location** (no saved location on a new install). ✅ Title "Where should we deliver?".
- [ ] **Step 322** **[Phone1]** Type `12345` → Check availability. ✅ "Enter a 6-digit pincode". Type `110001`. ✅ "We're not delivering here yet — coming soon!".
- [ ] **Step 323** **[Phone1]** Tap **Use my current location**, choose **Deny**. ✅ A friendly message and the pincode field still works. Tap again and **Allow**. ✅ A pincode is detected; if it is not served you get "We don't deliver to <city> yet".
- [ ] **Step 324** **[Phone1]** Type `482001` → Check availability. ✅ You land on **Home**.

### 15b. Home, browse, item page
- [ ] **Step 325** **[Phone1]** Read the Home screen. ✅ "Deliver to Jabalpur 482001" button, coin chip with your coins, bell, "Hi Anjali 👋", a search bar, the banner carousel (**QA Banner**), the delivery card ("Delivery 7 AM – 11 PM · Open-box delivery"), the coins banner, "Shop by category", "Fresh picks for you", and the "Not fresh? Don't pay for it." card. Pull down to refresh.
- [ ] **Step 326** **[Phone1]** Open the **Browse** tab. Type `qa`. ✅ Live results with your three QA items. Tap the `QA Veg` chip. ✅ Still the three items. Type `zzzz`. ✅ "No matches".
- [ ] **Step 327** **[Phone1]** Open **QA Tomato**. ✅ Hero image, "✨ Rich in Vitamin C" and "🌱 Local farm" pills, the pack-size radio cards (500 g / 1 kg with "% off"), the **Nutrition** card (macros, vitamin bars, benefits), the freshness card and a sticky Add bar.
- [ ] **Step 328** **[Phone1]** Select the **1 kg** pack and tap ADD, then increase to 2. ✅ A stepper; haptic tick; a bottom cart bar "2 items · ₹80 · View cart" (or similar) and a cart badge.
- [ ] **Step 329** **[Phone1]** Open **QA Papaya** and ADD 1. ✅ Cart bar updates. Open **QA Apple** and tap + until it stops. ✅ It stops at the remaining stock (1 kg, because Order A used 2 of 3). Reduce Apple to 0 and remove it.

### 15c. Order M1 on the phone
- [ ] **Step 330** **[Phone1]** Open the **Cart** tab. ✅ Lines QA Tomato 1 kg ×2 (₹80) and QA Papaya ×1 (₹150); item total ₹230; "You save"; "Choose slot & pay · ₹230".
- [ ] **Step 331** **[Phone1]** Tap **Choose slot & pay**. ✅ Sections: Deliver to (your addresses in this area), Delivery time (7 AM – 11 PM), Payment, Offers, Sabjii Coins (if you have coins), Bill details.
- [ ] **Step 332** **[Phone1]** If no address exists, tap **+ Add new**, press **Use my current location** and fill the missing fields (house number), save. ✅ "Address saved" and it is selected.
- [ ] **Step 333** **[Phone1]** In Offers type `QA20` and **Apply**. ✅ "QA20 applied", discount **−₹46** (20% of ₹230). Turn on **Sabjii Coins**. ✅ A coins row; Payment = **Cash on delivery** with "+₹5 extra". Delivery fee ₹25. Total ≈ ₹214 minus coins.
- [ ] **Step 334** **[Phone1]** Tap **Place order**. ✅ "Placing your order…", then the order screen with a green "Order placed! 🎉" banner, status **Placed**, the tracker. **This is Order M1.** (Note the coins used and the total.)
- [ ] **Step 335** **[Phone1]** Open the **Orders** tab. ✅ M1 in the list with its status and amount.

### 15d. Web team processes M1 (watch the phone)
- [ ] **Step 336** **[W2 Admin / W3 Manager]** Orders → M1 appears as New with the channel **APP**. Press **Mark confirmed**. ✅ On the phone (pull to refresh, or wait ≤ 20 s) the tracker shows **Confirmed**, and a push "Order confirmed" arrives.
- [ ] **Step 337** **[W3]** Start packing M1, pack everything, Mark packed. Assign rider **Ravi**. ✅ The phone shows "Ravi is delivering your order" (after assignment) and the tracker advances.

### 15e. Mobile rider delivers M1 with a return
- [ ] **Step 338** **[Phone2 Rider]** On Phone2 (or after logging out on Phone1: Account → Log out → confirm) log in as `9444444444` / 9999. Allow notifications. ✅ You land on the **Deliveries** tab. A push "1 new delivery" arrives when assigned.
- [ ] **Step 339** **[Phone2]** Look at the screen. ✅ "Hi Ravi 👋", the **Online/Offline** switch, cards "Delivered today" and "Cash in hand", the list "To deliver (1)" with **M1** and "Collect ₹…".
- [ ] **Step 340** **[Phone2]** Tap M1. ✅ Customer name and address, **Call** and **Navigate** buttons (Call opens the dialer; Navigate opens Maps), items, status **Assigned**.
- [ ] **Step 341** **[Phone2]** Tap **Start delivery**. ✅ Status **Out for delivery**. (Phone1 customer sees Out for delivery and a push.)
- [ ] **Step 342** **[Phone2]** Tap **I've arrived**. ✅ Toast "Customer notified: you are at the door". (Phone1 sees the door banner.)
- [ ] **Step 343** **[Phone2]** Set the **QA Tomato** return quantity to **1**. ✅ A reason chip row (Not fresh, Damaged, Wrong item, Short weight, Changed mind) and a photo tile. Choose **Damaged**. Tap the photo tile and choose **Camera**; **Allow** camera access. Take a photo. ✅ A thumbnail appears.
- [ ] **Step 344** **[Phone2]** Look at the payment card. ✅ "Collect cash" with the reduced amount (items ₹190 after the return, minus discounts, plus ₹25 delivery and ₹5 COD fee). The "Cash received" field is prefilled.
- [ ] **Step 345** **[Phone2]** Tap **Mark delivered** → confirm. ✅ Toast "Delivered ✅" and you return to the list. Open the **Done** tab. ✅ M1 is listed.
- [ ] **Step 346** **[Phone2]** Open the **Me** tab. ✅ Your name, area, "Today's cash" (Collected, Handed to accountant, status), the menu: Edit profile, Notifications, Settings, Help, Terms, Privacy, About, Log out.
- [ ] **Step 347** **[Phone2]** Settings → toggle **Work updates** off and on. ✅ "Preferences saved". Log out.
- [ ] **Step 348** **[W4 Accountant]** COD cash. ✅ Ravi's expected amount rose by the M1 collected amount. Settle it in full. ✅ Settled.

### 15f. Customer after delivery on the phone
- [ ] **Step 349** **[Phone1 Customer]** Log in again as `9876543210` if needed. Open M1. ✅ Status **Partially delivered**; the Tomato line shows a red "1 returned · Damaged"; the bill shows the reduced amounts; "You earned N Sabjii Coins on this order".
- [ ] **Step 350** **[Phone1]** Tap **View bill**. ✅ The PDF opens (in-app browser). Go back.
- [ ] **Step 351** **[Phone1]** Tap **4 stars**. ✅ "Thanks for rating!" and the stars show.
- [ ] **Step 352** **[Phone1]** Tap **Report an issue**. Choose an item, type **Poor quality**, add a photo from the **library** (or deny the camera and use the library), Submit. ✅ "Thanks — we'll review it within a day".
- [ ] **Step 353** **[Phone1]** Tap **Order again**. ✅ You land in the Cart with the items re-added. Clear the cart.
- [ ] **Step 354** **[Phone1]** Place a **small order M2** (QA Papaya ×1, COD). Open it and tap **Cancel order**, choose a reason. ✅ A reason picker, then "Order cancelled". Status **Cancelled**.
- [ ] **Step 355** **[Phone1]** Open **Account**. ✅ The header card, quick tiles (Orders, Coins, Addresses, Alerts), Your account menu, Help & information, Log out, "Version 1.0.0". Tap **Sabjii Coins**. ✅ Balance, "How it works" and the history (earned, used, returned).
- [ ] **Step 356** **[Phone1]** Account → **Edit profile**: change the name to `Anjali Mobile`, Save. ✅ "Profile updated"; Home now says "Hi Anjali 👋". Change back to `Anjali QA`.
- [ ] **Step 357** **[Phone1]** Account → **Settings**: toggle both notification switches; check the account details. ✅ "Preferences saved". Do **not** delete the account.
- [ ] **Step 358** **[Phone1]** Account → **Saved addresses**: open, **Edit** one (change the landmark), Save; add one with **Use my current location**; delete one. ✅ "Address saved" / the delete confirm.
- [ ] **Step 359** **[Phone1]** Account → **Help**: search "refund", check the Call / WhatsApp / Email tiles open the right apps. ✅ FAQ matches expand. Open **Terms**, **Privacy**, **About**. ✅ Each shows text. (Write down the phone/email shown: they are placeholders.)
- [ ] **Step 360** **[Phone1]** Open the **bell / Notifications**. ✅ The list; unread rows are highlighted and cleared when opened. Tap a row. ✅ It opens that order.
- [ ] **Step 361** **[Phone1]** Turn on **Airplane mode** and open Home. ✅ An error / empty state appears (the wording may mention "same Wi-Fi", write it down). Turn it off and pull to refresh. ✅ It recovers.
- [ ] **Step 362** **[Phone1]** Close the app completely and open it again. ✅ You are still logged in and land on Home (no login needed).

### 15g. Push notification taps
- [ ] **Step 363** **[W3 Manager]** Place and process another small order from the phone (M3: QA Papaya ×1 COD), then confirm it. ✅ Lock the phone first. A push "Order confirmed" appears on the lock screen. Tap it. ✅ The app opens on that order.
- [ ] **Step 364** **[Phone1]** Log out, then have the manager cancel M3. Tap the push later after logging in. ✅ Note what happens (the tap while logged out is not replayed: known gap).

### 15h. Mobile vendor
- [ ] **Step 365** **[W3 Manager]** Demand (tomorrow) → tick **QA Tomato** → **Create PO**, set the quantity to `1` kg, vendor Patel → Send. ✅ **PO 4** is created.
- [ ] **Step 366** **[Phone2 Vendor]** Log in on the phone as `9555555555` / 9999 (allow notifications). ✅ You land on the **Orders** tab with chips New / Accepted / All. A push "New purchase order PO-JBP-…" arrives.
- [ ] **Step 367** **[Phone2]** Tap the PO. ✅ "Deliver for <date>", QA Tomato, rate ₹25/kg, "Requested 1", a "You supply" box, "Order value".
- [ ] **Step 368** **[Phone2]** Change "You supply" to `0.5`. ✅ The button becomes **Send adjusted quantities** and the value updates. Change it back to `1`. ✅ **Accept order**. Tap it. ✅ "Response sent to the store". Status accepted.
- [ ] **Step 369** **[W3]** PO 4 shows **Accepted**. ✅ The bell has the PO notification. **Close** PO 4 without receiving.
- [ ] **Step 370** **[Phone2]** Open the **Rates** tab. ✅ Chips **Today / Tomorrow**, a rate field per item. Search to QA Apple, enter `90`. ✅ The row gets a green border and the button says "Save 1 rates". Tap Save. ✅ "1 rates saved". Switch to **Tomorrow**. ✅ Rates there are separate. (Editing then switching chips drops unsaved edits — note it.)
- [ ] **Step 371** **[Phone2]** Open the **Payments** tab. ✅ "Amount due to you", "Supplied", "Paid" and the entries including "Payment received · UTR-QA-1".
- [ ] **Step 372** **[Phone2]** Open the **Me** tab. ✅ Business name, GSTIN, UPI, bank/IFSC shown read-only ("To change payout details, contact your area admin."). Edit profile, Settings, Help, Log out work. Log out.

---

## PHASE 16 — A brand-new area, end to end (Super Admin → new Admin → new Customer)

- [ ] **Step 373** **[W7 SuperAdmin]** Overview. ✅ **QA Test Area (TST)** is listed with admin "QA TST Admin 2", 2 pincodes, Live.
- [ ] **Step 374** **[W8]** Log in with the new admin `9000099999` / 9999. ✅ You land on `/dashboard`; the sidebar badge shows **TST / QA Test Area**.
- [ ] **Step 375** **[W8]** Open **Delivery slots**. ✅ A default slot "Delivery" 07:00–23:00 already exists (created with the area). **Area settings** ✅ pincodes 999001 and 999002 are read-only.
- [ ] **Step 376** **[W8]** Create a category `TST Veg`. Create an item `TST Item` (sold by kg, one pack 1 kg, price ₹60, MRP ₹70). Set **Daily stock → Today** to `10`. ✅ Saved.
- [ ] **Step 377** **[W1 Customer]** (customer `9000011111`) Change the location to **999001**. ✅ "Delivering to QA Test Area". The shop shows **only TST Item** and the TST Veg category (no QA Tomato etc.).
- [ ] **Step 378** **[W1]** Add an address (pincode `999001`, city `QA City`). Add **TST Item ×2** (₹120), Checkout, COD, place. ✅ Total ₹150 (₹120 + ₹25 + ₹5). **This is Order TST1.** The order number starts with `TST`.
- [ ] **Step 379** **[W8]** Orders. ✅ Order TST1 is there. The bell shows "New order". **[W2 Admin Jabalpur]** Orders ✅ TST1 is **not** listed. Paste TST1's address in W2. ✅ "This belongs to another area".
- [ ] **Step 380** **[W7 SuperAdmin]** Refresh Overview. ✅ TST shows **1 order today** and its revenue.
- [ ] **Step 381** **[W7]** Edit TST → turn **Area is live** off → Save. ✅ Status **Paused**.
- [ ] **Step 382** **[W1]** Reload the shop, then re-enter the pincode `999001`. ✅ "We're not in your area yet" (not serviceable while paused). Re-activate TST in W7 ("Live"), then re-check. ✅ Serviceable again.
- [ ] **Step 383** **[W7]** Area admins → **Block** QA TST Admin 2 → confirm. **[W8]** reload. ✅ You are signed out; login gives "This account is blocked". **[W7]** **Unblock**. ✅ **[W8]** can log in again.

---

## PHASE 17 — Hide / delete / clean up (this also tests hide and delete features)

- [ ] **Step 384** **[W1 Customer]** (customer `9000011111`, with the placed TST1 order) Open Account → Settings → **Delete account** → type `DELETE` → confirm. ✅ Refused: "You have orders in progress…".
- [ ] **Step 385** **[W8 TST Admin]** Cancel order TST1 (reason `QA cleanup`). **[W1]** Delete the account again. ✅ Signed out and a toast "Account deleted". Log in again with `9000011111`. ✅ A brand-new customer with no name and no orders (old data is gone).
- [ ] **Step 386** **[W2 Admin]** Banners → **Delete** `QA Banner` → confirm. ✅ It disappears. **[W1]** reload the shop home (≤ 30 s). ✅ The banner is gone.
- [ ] **Step 387** **[W2]** Coupons → edit `QA20` → turn **Active** off → Save. **[W1]** try `QA20` at checkout. ✅ "This coupon is not valid".
- [ ] **Step 388** **[W2]** Items → edit **QA Apple** → turn **Visible to customers** off → Save. **[W1]** search "QA Apple". ✅ No result.
- [ ] **Step 389** **[W2]** Categories → edit `QA Veg` → turn **Visible** off. **[W1]** reload. ✅ The category tile is gone from the shop.
- [ ] **Step 390** **[W2]** Price board → untick **On sale** for the **QA Tomato 500 g** pack. ✅ Saved (the pack disappears for customers; the 1 kg pack stays).
- [ ] **Step 391** **[W2]** Log out. ✅ Confirmation dialog, toast "Logged out", you are on the login page. Do the same for W3, W4, W5, W6, W7, W1.
- [ ] **Step 392** **[any]** Use the browser **Back** button after logout. ✅ You are not shown any staff data (you are asked to log in again).

### Optional extras (do these if you have time)
- [ ] **Step 393** **[W2 Admin]** Area settings: change **Instant doorstep refund limit** to ₹100, place and deliver a prepaid order with a ₹150 return. ✅ The refund now waits for approval (Accountant → Waiting). Set the limit back to ₹200.
- [ ] **Step 394** **[W2 Admin]** Area settings: change **Purchase buffer** to 20 %. ✅ Demand shows a 20 % buffer. Set it back to 10 %.
- [ ] **Step 395** **[W2 Admin]** Area settings: raise **Minimum order** to ₹199 and **Delivery fee** to ₹30; check the customer's checkout shows the new values; restore ₹99 and ₹25.
- [ ] **Step 396** **[W2 Admin]** Delivery slots: create a second slot "Evening", 17:00–21:00, cutoff 30, capacity 5, all days. ✅ Checkout shows two slots. Turn it off after testing.
- [ ] **Step 397** **[Razorpay real mode only]** If real Razorpay keys are set, repeat Order B with a real test payment. ✅ The Razorpay popup (web) / WebView (phone) opens; success verifies; failure shows "Payment failed"; closing shows "Payment not completed".
- [ ] **Step 398** **[Staff users]** Use **Mark all read** on the bell for each role and check the "Profile / Settings / Help" pages open for every role including Vendor and Rider.
- [ ] **Step 399** **[Any role]** Sign in with the same phone in two browsers and log out in one. ✅ Note whether the other stays signed in (it should until its token refresh fails).

---

## FINISH — Results

### Sign-off table
| Phase | Steps passed | Steps failed | Tester | Date |
|---|---|---|---|---|
| 0 System check | | | | |
| 1 Public visitor | | | | |
| 2 Super Admin | | | | |
| 3 Admin setup | | | | |
| 4 Vendor rates | | | | |
| 5 Customer + Order A/T | | | | |
| 6 Manager (confirm/pack/assign) | | | | |
| 7 Rider (web) | | | | |
| 8 Accountant + customer after delivery | | | | |
| 9 Online payment, coins, refunds | | | | |
| 10 Cancellations, slot capacity | | | | |
| 11 Accountant issues/reports | | | | |
| 12 Supply chain | | | | |
| 13 Counter POS | | | | |
| 14 Access and isolation | | | | |
| 15 Mobile (customer, rider, vendor) | | | | |
| 16 New area end to end | | | | |
| 17 Cleanup | | | | |

### Bug log (copy one block per bug)
```
Step number:
Role / device (e.g. W3 Manager, Chrome 130 / Phone1 Android 14):
What I did:
Expected:
What happened:
Screenshot / video:
Severity: Blocker / Major / Minor / Cosmetic
```

### Things to compare with the "watch list"
After the run, read section 15 of `docs/MANUAL_TEST_GUIDE.md` and mark each suspected gap as "confirmed bug", "by design" or "could not reproduce".
