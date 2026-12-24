// Customer reviews for the "Cravings, Satisfied" carousel on the home page.
// Quotes are kept word for word, as the customers wrote them.
// `screenshot` is the original review, shown as proof. `photo` is the customer's profile picture, cut from it
// (leave it out when they have none: their initials show instead). Add `stars` only when they gave a rating.
// To add a review: copy one entry, paste it before the placeholders, and fill it in.
// Placeholders (placeholder: true) show a "more coming soon" card. Delete them once real reviews replace them.

export const REVIEWS = [
  { name: 'Jeralyn Siase', stars: 5, source: 'Facebook',
    screenshot: 'assets/reviews/jeralyn-review.png', photo: 'assets/reviews/jeralyn-photo.png',
    quote: 'Thank you! Lami kaayo, cravings satisfied jud 😊' },
  { name: 'Arnie Bulat-ag Grajo', source: 'Facebook', date: 'November 3',
    screenshot: 'assets/reviews/arnie-review.png', photo: 'assets/reviews/arnie-photo.png',
    quote: 'If you are looking for pastries sa Digos, HIGHLY RECOMMENDED kaayu ni. Why?? She knows what she is baking/making. She loves what she is doing. So expect ka na masarap yung foods. Sulit pa sa presyo and wala gi tipid. TRY NYU NA' },
  { name: 'Jorex Gacang', source: 'Facebook', date: 'October 31',
    screenshot: 'assets/reviews/jorex-review.png',
    quote: 'I can highly recommend The Crave & Crumble’s Revel Bar, and it definitely did not disappoint! Soft, chewy, and just the right amount of sweetness. You can taste the goodness in every bite, and it surely satisfied my sweet cravings. 💗🤩 10/10!!!' },
  { placeholder: true }, // TBC: replace with a real review
  { placeholder: true }, // TBC: replace with a real review
];

export const realReviews = list => list.filter(r => !r.placeholder);

const parts = name => name.trim().split(/\s+/);

// "Jeralyn Siase" → "JS", for the round avatar
export function initials(name) {
  const p = parts(name);
  return (p[0][0] + (p.length > 1 ? p[p.length - 1][0] : '')).toUpperCase();
}

// The small line under the customer's name
export const sourceLine = r => (r.source ? `Happy customer · ${r.source}` : 'Happy customer');
