// Deck building for Tidebreak Duels: four suits told apart by colour AND shape,
// values 1-9, energy cost by tier, and four Warden cards (value 8) with abilities.

export const SUITS = [
  { id: "ember", name: "Ember", shape: "▲", color: "#ff5a3c", beats: "grove" },
  { id: "tide", name: "Tide", shape: "●", color: "#1fb6c9", beats: "ember" },
  { id: "grove", name: "Grove", shape: "◆", color: "#3ecf6e", beats: "tide" },
  { id: "gale", name: "Gale", shape: "★", color: "#b07fe8", beats: null },
];

export const WARDEN_ABILITIES = {
  ember: "Strike: 2 dmg",
  tide: "Mend: +2 life",
  grove: "Bloom: +1 ⚡",
  gale: "Gust: draw 1",
};

export function suitById(id) {
  return SUITS.find((suit) => suit.id === id);
}

export function costOfValue(value) {
  if (value <= 3) return 1;
  if (value <= 6) return 2;
  return 3;
}

export function makeCard(suitId, value, serial) {
  const suit = suitById(suitId);
  return {
    uid: suitId + "-" + value + "-" + serial,
    suit: suitId,
    shape: suit.shape,
    suitName: suit.name,
    value: value,
    cost: costOfValue(value),
    warden: value === 8,
    ability: value === 8 ? WARDEN_ABILITIES[suitId] : "",
  };
}

export function buildDeck() {
  const deck = [];
  let serial = 0;
  for (const suit of SUITS) {
    for (let value = 1; value <= 9; value += 1) {
      deck.push(makeCard(suit.id, value, serial));
      serial += 1;
      if (value <= 6) {
        deck.push(makeCard(suit.id, value, serial));
        serial += 1;
      }
    }
  }
  return deck;
}

export function seededRandom(seed) {
  let state = seed >>> 0 || 1;
  return function nextRandom() {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

export function shuffleDeck(deck, random) {
  const cards = deck.slice();
  for (let i = cards.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    const held = cards[i];
    cards[i] = cards[j];
    cards[j] = held;
  }
  return cards;
}
