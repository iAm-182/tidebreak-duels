// Scoring rules for Tidebreak Duels: lane power, combo bonuses and the counter wheel.
// A lane holds at most two cards per side. Combos: Twin (same value), Flow (consecutive
// values), Resonance (same suit). A card whose suit beats an opposing card's suit in the
// same lane gains Counter +2, which is how the Warden's telegraphed intent is answered.

import { suitById } from "./deck.js";

export const LANE_NAMES = ["West Shoal", "Deep Channel", "East Shoal"];
export const LANE_KEYS = ["Q", "W", "E"];
export const MAX_PER_LANE = 2;
export const MAX_ROUNDS = 12;
export const START_LIFE = 30;

export function comboBonus(cards) {
  if (cards.length < 2) return { bonus: 0, label: "" };
  const a = cards[0];
  const b = cards[1];
  if (a.value === b.value) return { bonus: 4, label: "TWIN +4" };
  if (Math.abs(a.value - b.value) === 1) return { bonus: 3, label: "FLOW +3" };
  if (a.suit === b.suit) return { bonus: 2, label: "RESONANCE +2" };
  return { bonus: 0, label: "" };
}

export function counterBonus(cards, opposingCards) {
  let bonus = 0;
  for (const card of cards) {
    const beats = suitById(card.suit).beats;
    if (beats && opposingCards.some((foe) => foe.suit === beats)) bonus += 2;
    if (card.suit === "gale" && opposingCards.length > 0) bonus += 1;
  }
  return bonus;
}

export function lanePower(cards, opposingCards) {
  const base = cards.reduce((sum, card) => sum + card.value, 0);
  const combo = comboBonus(cards);
  const counter = counterBonus(cards, opposingCards);
  return { total: base + combo.bonus + counter, base: base, combo: combo, counter: counter };
}

export function clashLane(playerCards, wardenCards) {
  const player = lanePower(playerCards, wardenCards);
  const warden = lanePower(wardenCards, playerCards);
  return {
    playerPower: player,
    wardenPower: warden,
    damageToWarden: Math.max(0, player.total - warden.total),
    damageToPlayer: Math.max(0, warden.total - player.total),
  };
}

export function tidefrontBonus(lanes) {
  const filled = lanes.filter((lane) => lane.length > 0).length;
  return filled === 3 ? 2 : 0;
}

export function describeLane(cards, opposingCards) {
  const power = lanePower(cards, opposingCards);
  const parts = [String(power.base)];
  if (power.combo.bonus > 0) parts.push(power.combo.label);
  if (power.counter > 0) parts.push("COUNTER +" + power.counter);
  return { total: power.total, text: parts.join(" · ") };
}
