# The Crave & Crumble

Landing page for The Crave & Crumble, a homemade bakery. *Every Crave, Worth Every Crumb.*

A mobile-responsive, single-page site in plain HTML, CSS and JavaScript, with a small admin page at `/admin`. There is nothing to install or build.

## Features

- Eight goodies: Blueberry Cheesecake, BTN Muffin, Banana Cake Overload, Cookies, Butterscotch, Revel Bar, S'mores Brownie and Brownie (Brownie has a two-photo swipe gallery)
- On/off switches at `/admin`, so the baker chooses which goodies show on the site (for seasonal or weekly treats)
- 3-step order form: your details (email optional), goodies with a notes box for allergies or special requests, then the downpayment
- 50% minimum downpayment worked out automatically in the order form
- Ordering policies, allergy notice and bulk order contacts
- Playful animations, switched off for visitors who prefer reduced motion

## Run it locally

With Python installed, run this in the project folder:

```bash
python -m http.server 5173
```

Then open http://localhost:5173 (the website) or http://localhost:5173/admin/ (the switches).

The site must be served over http like this. Opening `index.html` straight from the folder won't load the goodies, because browsers block JavaScript modules on `file://`.

To run the tests (Node 22 or newer):

```bash
node --test "tests/*.test.mjs"
```

## Files

| Path | What it is |
| --- | --- |
| `index.html` | The website: markup, styles and script |
| `goodies.js` | The goodies list (names, prices, descriptions, pictures) and the "which ones show" logic, shared by both pages |
| `order-logic.js` | The order form rules: which details are required, and the order email it builds |
| `api/order.js` | The Vercel function behind **Submit Order Request**: checks the order and emails it through Resend (to the baker always, to the customer if they gave an email). Needs `RESEND_API_KEY` in Vercel's settings |
| `order-check.js` | The server's check of every order: prices come from `goodies.js`, never from the page; cash is for pick-up only |
| `invoice.js` | The invoice email (HTML and plain text), copying the bakery's paper invoice. Header image: `assets/email/header.jpg` |
| `package.json` | Marks the files as JS modules for Vercel, and `npm test` runs the checks |
| `reviews.js` | The customer reviews shown in the "Cravings, Satisfied" carousel: each has its screenshot (in `assets/reviews/`), the words, and a profile photo if there is one |
| `firebase-config.js` | Firebase project settings and the two admin logins |
| `admin/` | The admin page with the on/off switches |
| `assets/goodies/` | Goodie pictures (photos and drawings) |
| `assets/logo.webp` | Logo shown in the header |
| `tests/` | Automatic checks (`npm test`) for the goodies, order form, order check, invoice email and email function |

## How orders work

The site has no backend. Submitting the form opens the customer's email app with an order summary addressed to thecraveandcrumble@gmail.com, and the customer has to press send. Orders are not stored anywhere, and payments are not verified by the site.

## How the on/off switches work

- The baker logs in at `/admin` and taps a switch. A goodie that's on shows its picture in colour; one that's off turns grey.
- Each tap saves straight away to Firebase (project `crave-and-crumble`, document `menu/availability`).
- The website reads the switches when it loads. The goodie cards, the scrolling name strip and the order form only show goodies that are on.
- If every goodie is off, the site shows "Fresh treats are on their way - check back soon!"
- If Firebase can't be reached, every goodie shows, so the menu is never empty.
- Only the baker's and Carl's logins can change the switches (Firestore security rules). Anyone can read them, so no personal details are stored there.
- To add a new goodie, add it to `GOODIES` in `goodies.js` with a picture in `assets/goodies/`. New goodies start switched on.

## Before going live

- [ ] **Prices:** the current ones are placeholders. Edit `GOODIES` in `goodies.js`.
- [ ] **New goodies:** confirm the captions and prices of Butterscotch, Revel Bar, S'mores Brownie and Brownie (marked `TBC` in `goodies.js`; names confirmed).
- [ ] **Reviews:** replace the two "More sweet words on the way" placeholders in `reviews.js` with real reviews (marked `TBC`).
- [ ] **Photos:** add photos for Blueberry Cheesecake, BTN Muffin, Banana Cake Overload and Cookies (they use drawings for now).
- [x] **Payment QR code:** InstaPay QR added (`assets/payment/instapay-qr.png`). To change it, replace that file.
- [ ] **Lead time:** the earliest delivery date is 3 days out. Confirm it or change `LEAD_DAYS` in `index.html`.
- [ ] **Product descriptions:** confirm ingredients, flavors and variations.
- [ ] **Policies:** decide on deposit refunds, cancellations and when the balance is due.

## Brand

| Color | Hex |
| --- | --- |
| Dusty Rose | `#C96A73` |
| Blush Pink | `#F2B6BE` |
| Baby Pink | `#FCE9EC` |
| Nude Pink | `#E3C0C2` |
| Rose Mauve | `#A64D61` |

Headings use Playfair Display. Body text and buttons use Poppins.
