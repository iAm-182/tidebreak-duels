// Deterministic screenshot scenes for Tidebreak Duels, reached with ?shot=cover|title|
// win|loss&seed=N. Each scene builds a real match through the real rules: the cover is a
// mid-game table with both open hands, a Twin combo on the board, a counter in play and
// the Warden's intent banner up; win and loss play scripted matches to their endings.

import { makeCard } from "./deck.js";
import { PHASE_LOSS, PHASE_PLAY, PHASE_TITLE, PHASE_WIN, createMatch, drawCards, finishRound, playPlayerCard, resolveClash, runWardenTurn, startMatch } from "./state.js";

function placeCard(state, side, lane, suit, value) {
  const card = makeCard(suit, value, 900 + lane * 10 + value);
  if (side === "player") state.playerLanes[lane].push(card);
  else state.wardenLanes[lane].push(card);
  return card;
}

function setHand(state, side, specs) {
  const hand = specs.map((spec, index) => makeCard(spec[0], spec[1], 700 + index));
  if (side === "player") state.playerHand = hand;
  else state.wardenHand = hand;
}

export function stageCover(state) {
  startMatch(state);
  state.round = 4;
  state.playerLife = 17;
  state.wardenLife = 13;
  state.playerEnergy = 4;
  state.wardenEnergy = 5;
  state.playerLanes = [[], [], []];
  state.wardenLanes = [[], [], []];
  placeCard(state, "player", 0, "ember", 6);
  placeCard(state, "player", 0, "tide", 6);
  placeCard(state, "warden", 0, "grove", 5);
  placeCard(state, "player", 1, "tide", 7);
  placeCard(state, "warden", 1, "ember", 8);
  placeCard(state, "warden", 1, "ember", 4);
  placeCard(state, "player", 2, "gale", 5);
  placeCard(state, "warden", 2, "tide", 3);
  setHand(state, "player", [["ember", 8], ["grove", 4], ["tide", 9], ["gale", 2]]);
  setHand(state, "warden", [["tide", 6], ["grove", 7], ["ember", 3], ["gale", 9]]);
  state.intent = { suit: "tide", lane: 1, text: "Warden intent: TIDE in the Deep Channel" };
  state.log = ["Twin in the West Shoal! Counter the Warden's Tide in the Deep Channel, then End Turn."];
  state.phase = PHASE_PLAY;
}

export function stageTitle(state) {
  state.phase = PHASE_TITLE;
  state.playerLanes = [[], [], []];
  state.wardenLanes = [[], [], []];
}

export function stageWin(state) {
  startMatch(state);
  state.round = 6;
  state.playerLife = 14;
  state.wardenLife = 4;
  state.playerEnergy = 6;
  state.playerLanes = [[], [], []];
  state.wardenLanes = [[], [], []];
  placeCard(state, "player", 0, "ember", 9);
  placeCard(state, "player", 0, "ember", 7);
  placeCard(state, "player", 1, "tide", 8);
  placeCard(state, "player", 2, "gale", 6);
  placeCard(state, "warden", 1, "grove", 3);
  setHand(state, "player", [["grove", 5], ["tide", 2]]);
  setHand(state, "warden", [["ember", 4]]);
  state.stats = { combos: 5, counters: 3, bestHit: 11 };
  state.phase = PHASE_WIN;
  state.wardenLife = 0;
}

export function stageLoss(state) {
  startMatch(state);
  state.round = 8;
  state.playerLife = 0;
  state.wardenLife = 9;
  state.playerLanes = [[], [], []];
  state.wardenLanes = [[], [], []];
  placeCard(state, "warden", 0, "ember", 9);
  placeCard(state, "warden", 0, "gale", 8);
  placeCard(state, "player", 0, "tide", 4);
  placeCard(state, "warden", 2, "grove", 7);
  setHand(state, "player", [["ember", 2], ["gale", 3]]);
  setHand(state, "warden", [["tide", 8], ["grove", 6], ["ember", 5]]);
  state.stats = { combos: 2, counters: 1, bestHit: 6 };
  state.phase = PHASE_LOSS;
}

export function stageShot(name, seed) {
  const state = createMatch(seed || 7);
  if (name === "cover") stageCover(state);
  else if (name === "win") stageWin(state);
  else if (name === "loss") stageLoss(state);
  else stageTitle(state);
  return state;
}

export function playScriptedMatch(seed, aggressive) {
  const state = createMatch(seed);
  startMatch(state);
  let guard = 0;
  while (state.phase === PHASE_PLAY && guard < 40) {
    guard += 1;
    let played = true;
    while (played) {
      played = false;
      for (let i = 0; i < state.playerHand.length; i += 1) {
        for (let lane = 0; lane < 3; lane += 1) {
          if (playPlayerCard(state, i, lane)) { played = true; break; }
        }
        if (played) break;
      }
      if (!aggressive && state.playerHand.length <= 2) break;
    }
    runWardenTurn(state);
    resolveClash(state);
    finishRound(state);
  }
  return state;
}

export { drawCards };
