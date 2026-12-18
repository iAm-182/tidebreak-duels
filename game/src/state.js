// Match state for Tidebreak Duels: dealing, energy, playing cards, the discard-and-redraw
// choice, Warden abilities, clash resolution and win/loss detection. Pure logic, no DOM.

import { buildDeck, seededRandom, shuffleDeck } from "./deck.js";
import { MAX_PER_LANE, MAX_ROUNDS, START_LIFE, clashLane, tidefrontBonus } from "./rules.js";
import { chooseWardenIntent, planWardenPlays } from "./ai.js";

export const PHASE_TITLE = "title";
export const PHASE_PLAY = "play";
export const PHASE_CLASH = "clash";
export const PHASE_WIN = "win";
export const PHASE_LOSS = "loss";

export function createMatch(seed) {
  const random = seededRandom(seed || 7);
  const state = {
    phase: PHASE_TITLE,
    seed: seed || 7,
    random: random,
    round: 1,
    playerLife: START_LIFE,
    wardenLife: START_LIFE,
    playerEnergy: 3,
    wardenEnergy: 3,
    playerDeck: shuffleDeck(buildDeck(), random),
    wardenDeck: shuffleDeck(buildDeck(), random),
    playerHand: [],
    wardenHand: [],
    playerLanes: [[], [], []],
    wardenLanes: [[], [], []],
    intent: null,
    discardUsed: false,
    bonusEnergyNext: 0,
    log: [],
    lastClash: null,
    wardenPlays: [],
    stats: { combos: 0, counters: 0, bestHit: 0 },
  };
  drawCards(state, "player", 5);
  drawCards(state, "warden", 5);
  state.committedPlays = planWardenPlays(state);
  state.intent = chooseWardenIntent(state);
  return state;
}

export function drawCards(state, side, count) {
  const deck = side === "player" ? state.playerDeck : state.wardenDeck;
  const hand = side === "player" ? state.playerHand : state.wardenHand;
  for (let i = 0; i < count && deck.length > 0; i += 1) hand.push(deck.pop());
}

export function startMatch(state) {
  state.phase = PHASE_PLAY;
  state.log = ["The Warden reveals its intent. Answer it, then End Turn."];
}

export function canPlayCard(state, card, laneIndex) {
  if (state.phase !== PHASE_PLAY) return false;
  if (card.cost > state.playerEnergy) return false;
  if (state.playerLanes[laneIndex].length >= MAX_PER_LANE) return false;
  return true;
}

export function playPlayerCard(state, handIndex, laneIndex) {
  const card = state.playerHand[handIndex];
  if (!card || !canPlayCard(state, card, laneIndex)) return null;
  state.playerHand.splice(handIndex, 1);
  state.playerEnergy -= card.cost;
  state.playerLanes[laneIndex].push(card);
  applyWardenAbility(state, card, "player");
  return card;
}

export function discardAndRedraw(state, handIndex) {
  if (state.phase !== PHASE_PLAY || state.discardUsed) return false;
  if (!state.playerHand[handIndex]) return false;
  state.playerHand.splice(handIndex, 1);
  state.discardUsed = true;
  drawCards(state, "player", 1);
  state.log.push("You cast one card to the tide and drew anew.");
  return true;
}

export function applyWardenAbility(state, card, side) {
  if (!card.warden) return;
  if (card.suit === "ember") {
    if (side === "player") state.wardenLife -= 2; else state.playerLife -= 2;
    state.log.push(card.suitName + " Warden strikes for 2!");
  } else if (card.suit === "tide") {
    if (side === "player") state.playerLife = Math.min(START_LIFE, state.playerLife + 2);
    else state.wardenLife = Math.min(START_LIFE, state.wardenLife + 2);
    state.log.push(card.suitName + " Warden mends 2 life.");
  } else if (card.suit === "grove") {
    if (side === "player") state.bonusEnergyNext += 1;
    state.log.push(card.suitName + " Warden blooms: +1 energy next round.");
  } else if (card.suit === "gale") {
    drawCards(state, side, 1);
    state.log.push(card.suitName + " Warden gusts: draw 1.");
  }
}

export function runWardenTurn(state) {
  const plays = state.committedPlays && state.committedPlays.length ? state.committedPlays : planWardenPlays(state);
  state.wardenPlays = plays;
  for (const play of plays) {
    const index = state.wardenHand.findIndex((card) => card.uid === play.card.uid);
    if (index < 0) continue;
    const card = state.wardenHand.splice(index, 1)[0];
    state.wardenEnergy -= card.cost;
    state.wardenLanes[play.lane].push(card);
    applyWardenAbility(state, card, "warden");
  }
  return plays;
}

export function resolveClash(state) {
  const results = [];
  let toWarden = 0;
  let toPlayer = 0;
  for (let lane = 0; lane < 3; lane += 1) {
    const result = clashLane(state.playerLanes[lane], state.wardenLanes[lane]);
    result.damageToWarden = Math.min(6, result.damageToWarden);
    result.damageToPlayer = Math.min(6, result.damageToPlayer);
    results.push(result);
    toWarden += result.damageToWarden;
    toPlayer += result.damageToPlayer;
    if (result.playerPower.combo.bonus > 0) state.stats.combos += 1;
    if (result.playerPower.counter > 0) state.stats.counters += 1;
    state.stats.bestHit = Math.max(state.stats.bestHit, result.damageToWarden);
    state.playerLanes[lane] = [];
    state.wardenLanes[lane] = [];
  }
  const front = tidefrontBonus(state.playerLanes);
  toWarden += front;
  state.wardenLife -= toWarden;
  state.playerLife -= toPlayer;
  state.lastClash = { results: results, toWarden: toWarden, toPlayer: toPlayer, tidefront: front };
  state.log.push("Clash! Warden takes " + toWarden + ", you take " + toPlayer + (front ? " (Tidefront +2)" : "") + ".");
  return state.lastClash;
}

export function finishRound(state) {
  if (state.wardenLife <= 0 || state.playerLife <= 0 || state.round >= MAX_ROUNDS) {
    state.phase = state.wardenLife <= state.playerLife && state.playerLife > 0 ? PHASE_WIN : PHASE_LOSS;
    if (state.wardenLife <= 0 && state.playerLife > 0) state.phase = PHASE_WIN;
    if (state.playerLife <= 0) state.phase = PHASE_LOSS;
    return state.phase;
  }
  state.round += 1;
  const base = Math.min(6, 2 + state.round);
  state.playerEnergy = base + state.bonusEnergyNext;
  state.bonusEnergyNext = 0;
  state.wardenEnergy = base;
  state.discardUsed = false;
  drawCards(state, "player", Math.max(0, 5 - state.playerHand.length));
  drawCards(state, "warden", Math.max(0, 5 - state.wardenHand.length));
  state.committedPlays = planWardenPlays(state);
  state.intent = chooseWardenIntent(state);
  state.phase = PHASE_PLAY;
  return state.phase;
}
