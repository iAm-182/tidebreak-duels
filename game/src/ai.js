// The Warden: a readable, counterable opponent. At each round start it COMMITS to a
// plan and telegraphs its lead play as the intent (suit + lane), so the player moves
// with full knowledge and can counter it. The plan is greedy by lane swing and combo
// gain, sometimes takes its second-best play, and holds Warden cards early — sensible,
// never perfect, and it cannot react to the player's plays.

import { LANE_NAMES, MAX_PER_LANE, lanePower } from "./rules.js";

export function chooseWardenIntent(state) {
  const plan = state.committedPlays || [];
  if (plan.length > 0) {
    const lead = plan[0];
    return { suit: lead.card.suit, lane: lead.lane, text: "Warden intent: " + lead.card.suit.toUpperCase() + " in the " + LANE_NAMES[lead.lane] };
  }
  const counts = {};
  for (const card of state.wardenHand) counts[card.suit] = (counts[card.suit] || 0) + 1;
  let bestSuit = "tide";
  let bestCount = -1;
  for (const suit of Object.keys(counts)) {
    if (counts[suit] > bestCount) { bestCount = counts[suit]; bestSuit = suit; }
  }
  return { suit: bestSuit, lane: 1, text: "Warden intent: " + bestSuit.toUpperCase() + " in the " + LANE_NAMES[1] };
}

function scorePlay(state, card, lane) {
  const before = lanePower(state.wardenLanes[lane], state.playerLanes[lane]).total;
  const after = lanePower(state.wardenLanes[lane].concat([card]), state.playerLanes[lane]).total;
  let score = after - before - card.cost * 0.4;
  if (state.intent && lane === state.intent.lane) score += 1.5;
  if (state.intent && card.suit === state.intent.suit) score += 1;
  const foePower = lanePower(state.playerLanes[lane], state.wardenLanes[lane]).total;
  if (after > foePower && before <= foePower) score += 2.5;
  if (card.warden) score += 1.2;
  return score;
}

export function planWardenPlays(state) {
  const plays = [];
  const lanes = state.wardenLanes.map((lane) => lane.slice());
  let energy = state.wardenEnergy;
  const hand = state.wardenHand.slice();
  const snapshot = { wardenLanes: lanes, playerLanes: state.playerLanes, intent: state.intent };
  let guard = 0;
  while (guard < 8) {
    guard += 1;
    const candidates = [];
    for (const card of hand) {
      if (card.cost > energy) continue;
      if (card.warden && state.round < 2 && hand.length > 3) continue;
      for (let lane = 0; lane < 3; lane += 1) {
        if (lanes[lane].length >= MAX_PER_LANE) continue;
        candidates.push({ card: card, lane: lane, score: scorePlay(snapshot, card, lane) });
      }
    }
    candidates.sort((a, b) => b.score - a.score);
    let best = candidates[0] || null;
    if (best && candidates.length > 1 && state.random && state.random() < 0.25) best = candidates[1];
    if (!best || best.score < 0.8) break;
    plays.push({ card: best.card, lane: best.lane });
    lanes[best.lane].push(best.card);
    energy -= best.card.cost;
    hand.splice(hand.findIndex((card) => card.uid === best.card.uid), 1);
  }
  return plays;
}
