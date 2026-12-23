# The Crave & Crumble

Landing page for The Crave & Crumble, a homemade bakery. *Every Crave, Worth Every Crumb.*

A mobile-responsive, single-page site in plain HTML, CSS and JavaScript. There is nothing to install or build.

## Features

- Product cards for Blueberry Cheesecake, BTN Muffin, Banana Cake Overload and Cookies
- 5-step order form: details, goodies, allergies, downpayment, review
- 20% minimum downpayment worked out automatically, plus a deposit calculator
- Ordering policies, allergy notice and bulk order contacts
- Playful animations, switched off for visitors who prefer reduced motion

## Run it locally

With Python installed, run this in the project folder:

```bash
python -m http.server 5173
```

Then open http://localhost:5173.

## Files

| Path | What it is |
| --- | --- |
| `index.html` | The whole site: markup, styles and script |
| `assets/logo.webp` | Logo shown in the header |

## How orders work

The site has no backend. Submitting the form opens the customer's email app with an order summary addressed to thecraveandcrumblebakes@gmail.com, and the customer has to press send. Orders are not stored anywhere, and payments are not verified by the site.

## Before going live

- [ ] **Prices:** the current ones are placeholders. Edit `PRODUCTS` in `index.html`.
- [ ] **Payment QR code:** replace the placeholder box marked `TODO` in `index.html`.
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
