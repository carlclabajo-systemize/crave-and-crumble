// The Crave & Crumble goodies, shared by the website (index.html) and the admin page (admin/).
// Prices are in pesos (₱ per unit). Prices marked TBC are placeholders.
// No DOM access here, so the tests can import this file in Node.

// Optional pink pill shown under a goodie's name (tag). Leave it out for goodies without one.
const BITE_BOX = '1×1 bite size · 30 pieces per box';

export const GOODIES = [
  { id: 'cheesecake', name: 'Blueberry Cheesecake', kind: 'drawing', image: 'assets/goodies/cheesecake.svg', price: 350,
    desc: 'Creamy, dreamy, and topped with blueberry goodness. A delightful treat for cheesecake lovers and special little celebrations.',
    quip: 'A creamy little moment of happiness.', crumbs: ['#5B5FA8', '#F7E3C8', '#D9A066'] },
  { id: 'muffin', name: 'BTN Muffin', kind: 'drawing', image: 'assets/goodies/muffin.svg', price: 80,
    desc: 'Your muffin moment, made extra special. A cozy baked treat for snack breaks, sharing, or whenever a little sweetness sounds just right.',
    quip: 'Small treat, happy heart.', crumbs: ['#C98B5B', '#5A3325', '#F2B6BE'] },
  { id: 'banana', name: 'Banana Cake Overload', kind: 'drawing', image: 'assets/goodies/banana.svg', price: 300,
    desc: "Comforting banana cake for those days when one little slice simply isn't enough. Perfect for sharing—or keeping all to yourself.",
    quip: 'Banana goodness in every bite.', crumbs: ['#FFE59A', '#E9C58A', '#B9773F'] },
  { id: 'cookies', name: 'Cookies', kind: 'drawing', image: 'assets/goodies/cookies.svg', price: 60,
    desc: 'Little bites of happiness with a delightful crunch and comforting homemade charm. Perfect for gifting, sharing, or satisfying a cookie craving.',
    quip: 'One more cookie? Absolutely.', crumbs: ['#E8B77A', '#5A3325', '#D9A066'] },
  // TBC: name, caption and price for the three goodies below are placeholders until the client confirms them.
  { id: 'crispy', name: 'Butterscotch', tag: BITE_BOX, kind: 'photo', image: 'assets/goodies/crispy.jpg', price: 250, // TBC
    desc: "Golden, buttery and crisp from edge to edge. A light, crunchy treat that's easy to share, if you're feeling generous.", // TBC
    quip: 'Crunch now, smile later.', crumbs: ['#E8B77A', '#D9A066', '#F7E3C8'] }, // TBC
  { id: 'crumblebars', name: 'Revel Bar', tag: BITE_BOX, kind: 'photo', image: 'assets/goodies/crumblebars.jpg', price: 320, // TBC
    desc: 'Buttery crumble layered with rich, glossy chocolate. Every square is a little bit crunchy and a little bit gooey.', // TBC
    quip: 'Chocolate and crumble, best friends forever.', crumbs: ['#3B2418', '#F2D59A', '#D9A066'] }, // TBC
  { id: 'smores', name: "S'mores Brownie", tag: BITE_BOX, kind: 'photo', image: 'assets/goodies/smores.jpg', price: 380, // TBC
    desc: "Fudgy brownies under toasted marshmallow, half with chocolate drizzle and almonds, half with Biscoff crumble. Can't choose? You don't have to.", // TBC
    quip: 'Two toppings, zero regrets.', crumbs: ['#5A3325', '#FFF4E6', '#C98B5B'] }, // TBC
  // Several photos of one goodie: list them in `images` (the first is also `image`). The card shows a swipe gallery.
  { id: 'brownie', name: 'Brownie', tag: BITE_BOX, kind: 'photo', image: 'assets/goodies/brownie.jpg',
    images: ['assets/goodies/brownie.jpg', 'assets/goodies/brownie-2.jpg'], price: 350, // TBC
    desc: 'Rich, fudgy brownies topped with your favourite crunchy toppings: glossy chocolate with almonds, or golden caramel with Biscoff crumble.',
    quip: 'Fudgy inside, crunchy on top.', crumbs: ['#3B2418', '#F3E6C8', '#E59A3C'] },
];

// Every photo of a goodie, in order. One-photo goodies give a list of one.
export const photosOf = g => (g.images && g.images.length ? g.images : [g.image]);

// availability: { id: boolean } from Firebase, or null when it couldn't be loaded (then everything shows).
// A goodie missing from availability counts as on, so a newly added goodie never hides by mistake.
export function visibleGoodies(goodies, availability) {
  if (availability === null) return goodies.slice();
  return goodies.filter(g => availability[g.id] !== false);
}

// Turns a Firestore REST document into { id: boolean }.
export function parseAvailability(restJson) {
  const fields = restJson?.fields?.items?.mapValue?.fields;
  if (!fields) return {};
  const out = {};
  for (const [id, v] of Object.entries(fields)) {
    if (typeof v?.booleanValue === 'boolean') out[id] = v.booleanValue;
  }
  return out;
}

// Reads the switches. {} when the document doesn't exist yet; null on any failure or timeout.
export async function fetchAvailability({ url, fetchImpl = fetch, timeoutMs = 4000 }) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetchImpl(url, { signal: ctrl.signal, cache: 'no-store' });
    if (res.status === 404) return {};
    if (!res.ok) return null;
    return parseAvailability(await res.json());
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

// Ids of goodies that aren't on the menu (used to drop them from a cart started before the switches loaded).
export function hiddenIds(goodies, menu) {
  const shown = new Set(menu.map(g => g.id));
  return goodies.filter(g => !shown.has(g.id)).map(g => g.id);
}
