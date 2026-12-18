// Rendering for Tidebreak Duels: builds the table DOM from match state — both open
// hands, three lanes with live power readouts, life totals, the Warden's telegraphed
// intent, combo labels, and the title / win / loss screens. Cards are CSS-drawn with
// big numerals and suit shapes so they stay legible at thumbnail size.

import { suitById } from "./deck.js";
import { LANE_KEYS, LANE_NAMES, START_LIFE, describeLane } from "./rules.js";
import { PHASE_LOSS, PHASE_TITLE, PHASE_WIN } from "./state.js";
import { burstParticles, clearParticles, markDealt, markJustPlayed } from "./animation.js";

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

export function buildCardElement(card, options) {
  const opts = options || {};
  const suit = suitById(card.suit);
  const node = el("div", "card suit-" + card.suit + (card.warden ? " warden" : ""));
  node.style.setProperty("--suit", suit.color);
  node.dataset.uid = card.uid;
  const top = el("div", "card-top");
  top.appendChild(el("span", "card-value", String(card.value)));
  top.appendChild(el("span", "card-shape", card.shape));
  node.appendChild(top);
  node.appendChild(el("div", "card-art", card.shape));
  node.appendChild(el("div", "card-name", card.suitName + (card.warden ? " Warden" : "")));
  if (card.warden) node.appendChild(el("div", "card-ability", card.ability));
  const cost = el("div", "card-cost", "◆".repeat(0) + "⚡" + card.cost);
  node.appendChild(cost);
  if (opts.keyHint) node.appendChild(el("div", "card-key", opts.keyHint));
  if (opts.selected) node.classList.add("selected");
  if (opts.dimmed) node.classList.add("dimmed");
  if (opts.dealtIndex !== undefined) markDealt(node, opts.dealtIndex);
  if (opts.justPlayed) markJustPlayed(node);
  return node;
}

function buildHandRow(cards, side, ui) {
  const row = el("div", "hand hand-" + side);
  cards.forEach((card, index) => {
    const node = buildCardElement(card, {
      keyHint: side === "player" ? String(index + 1) : "",
      selected: side === "player" && ui.selected === index,
      dimmed: side === "player" && card.cost > ui.energy,
      dealtIndex: index,
    });
    if (side === "player") {
      node.dataset.handIndex = String(index);
      node.setAttribute("role", "button");
      node.setAttribute("aria-label", card.suitName + " " + card.value + ", cost " + card.cost);
    }
    row.appendChild(node);
  });
  if (cards.length === 0) row.appendChild(el("div", "hand-empty", side === "player" ? "No cards — End Turn" : "Warden hand empty"));
  return row;
}

function buildLane(state, laneIndex, ui) {
  const lane = el("div", "lane" + (ui.armed ? " armed" : ""));
  lane.dataset.lane = String(laneIndex);
  const head = el("div", "lane-head");
  head.appendChild(el("span", "lane-name", LANE_NAMES[laneIndex]));
  head.appendChild(el("span", "lane-key", LANE_KEYS[laneIndex]));
  lane.appendChild(head);
  const wardenSide = el("div", "lane-side lane-warden");
  state.wardenLanes[laneIndex].forEach((card) => {
    wardenSide.appendChild(buildCardElement(card, { justPlayed: ui.justPlayedUids.has(card.uid) }));
  });
  lane.appendChild(wardenSide);
  const wardenPower = describeLane(state.wardenLanes[laneIndex], state.playerLanes[laneIndex]);
  const playerPower = describeLane(state.playerLanes[laneIndex], state.wardenLanes[laneIndex]);
  const versus = el("div", "lane-versus");
  versus.appendChild(el("span", "power power-warden", "Warden " + wardenPower.total));
  versus.appendChild(el("span", "versus-mark", "⚔"));
  versus.appendChild(el("span", "power power-player", "You " + playerPower.total));
  lane.appendChild(versus);
  const detail = el("div", "lane-detail", "You: " + playerPower.text + "  ·  Warden: " + wardenPower.text);
  lane.appendChild(detail);
  const playerSide = el("div", "lane-side lane-player");
  state.playerLanes[laneIndex].forEach((card) => {
    playerSide.appendChild(buildCardElement(card, { justPlayed: ui.justPlayedUids.has(card.uid) }));
  });
  if (state.playerLanes[laneIndex].length === 0) playerSide.appendChild(el("div", "lane-empty", ui.armed ? "Click / " + LANE_KEYS[laneIndex] + " to play here" : "Empty lane"));
  lane.appendChild(playerSide);
  if (state.intent && state.intent.lane === laneIndex) lane.classList.add("intent-lane");
  return lane;
}

function lifeBar(label, life, className) {
  const wrap = el("div", "life " + className);
  wrap.appendChild(el("span", "life-label", label));
  wrap.appendChild(el("span", "life-value", "♥ " + Math.max(0, life)));
  const bar = el("div", "life-bar");
  const fill = el("div", "life-fill");
  fill.style.width = String(Math.max(0, Math.min(100, (life / START_LIFE) * 100))) + "%";
  bar.appendChild(fill);
  wrap.appendChild(bar);
  return wrap;
}

export function renderTable(root, state, ui) {
  root.innerHTML = "";
  const table = el("div", "table");
  const header = el("div", "header");
  header.appendChild(lifeBar("WARDEN", state.wardenLife, "life-warden"));
  const centre = el("div", "header-centre");
  centre.appendChild(el("div", "game-title", "TIDEBREAK DUELS"));
  centre.appendChild(el("div", "round-line", "Round " + state.round + " / 12 · Energy ⚡" + state.playerEnergy + " · Deck " + state.playerDeck.length));
  header.appendChild(centre);
  header.appendChild(lifeBar("YOU", state.playerLife, "life-player"));
  table.appendChild(header);

  const intent = el("div", "intent-banner");
  if (state.intent) {
    const suit = suitById(state.intent.suit);
    intent.appendChild(el("span", "intent-shape", suit.shape));
    intent.appendChild(el("span", "intent-text", state.intent.text + " — counter it: play the suit that beats " + suit.name + ", or outscore that lane."));
    intent.style.setProperty("--suit", suit.color);
  }
  table.appendChild(intent);

  table.appendChild(el("div", "hand-label", "WARDEN'S OPEN HAND"));
  table.appendChild(buildHandRow(state.wardenHand, "warden", ui));

  const lanes = el("div", "lanes");
  for (let lane = 0; lane < 3; lane += 1) lanes.appendChild(buildLane(state, lane, ui));
  table.appendChild(lanes);

  table.appendChild(el("div", "hand-label", "YOUR HAND — click a card (or keys 1-5), then a lane (or Q W E)"));
  table.appendChild(buildHandRow(state.playerHand, "player", ui));

  const controls = el("div", "controls");
  const endButton = el("button", "btn btn-end", "End Turn ⏎");
  endButton.id = "btn-end";
  const discardButton = el("button", "btn btn-discard", state.discardUsed ? "Discard used" : "Discard & redraw (D)");
  discardButton.id = "btn-discard";
  if (state.discardUsed) discardButton.disabled = true;
  const restartButton = el("button", "btn btn-restart", "Restart (R)");
  restartButton.id = "btn-restart";
  controls.appendChild(endButton);
  controls.appendChild(discardButton);
  controls.appendChild(restartButton);
  controls.appendChild(el("span", "controls-hint", "Combos: TWIN +4 · FLOW +3 · RESONANCE +2 · COUNTER +2 · Tidefront +2"));
  table.appendChild(controls);

  const log = el("div", "log-line", state.log.length ? state.log[state.log.length - 1] : "");
  log.id = "log-line";
  table.appendChild(log);
  const fx = el("div", "fx-layer");
  fx.id = "fx-layer";
  table.appendChild(fx);
  root.appendChild(table);
  return table;
}

const HOW_TO_PLAY = [
  "Open-hand duel: you see the Warden's hand and its intent every round.",
  "Spend ⚡ energy to play cards into 3 lanes (max 2 per lane). Keys 1-5 pick a card, Q W E pick a lane, Enter ends the turn.",
  "Combos in a lane: TWIN (same value) +4 · FLOW (consecutive) +3 · RESONANCE (same suit) +2.",
  "Counter wheel: ▲ Ember beats ◆ Grove beats ● Tide beats ▲ Ember (+2 per countering card). ★ Gale gains +1 against any foe.",
  "After you end your turn the Warden plays, then lanes clash: the higher lane power deals the difference as damage (max 6 per lane), played cards wash away, and filling all 3 lanes adds Tidefront +2.",
  "Once per round you may discard a card and redraw (D). Value-8 Wardens strike, mend, bloom or gust. Reduce the Warden to 0 life within 12 rounds!",
];

export function renderOverlay(root, state) {
  const old = root.querySelector(".overlay");
  if (old) old.remove();
  if (state.phase === PHASE_TITLE) {
    const overlay = el("div", "overlay overlay-title");
    overlay.appendChild(el("div", "overlay-kicker", "▲ ● ◆ ★"));
    overlay.appendChild(el("h1", "overlay-title-text", "TIDEBREAK DUELS"));
    overlay.appendChild(el("p", "overlay-sub", "Outplay the Warden across three tide lanes. Every hand is a decision."));
    const rules = el("div", "howto");
    HOW_TO_PLAY.forEach((line) => rules.appendChild(el("p", "howto-line", line)));
    overlay.appendChild(rules);
    const start = el("button", "btn btn-big", "Start Duel ⏎");
    start.id = "btn-start";
    overlay.appendChild(start);
    overlay.appendChild(el("p", "overlay-controls", "Mouse: click card, click lane · Keyboard: 1-5, Q W E, Enter, D, Esc, R"));
    root.appendChild(overlay);
  } else if (state.phase === PHASE_WIN || state.phase === PHASE_LOSS) {
    const win = state.phase === PHASE_WIN;
    const overlay = el("div", "overlay " + (win ? "overlay-win" : "overlay-loss"));
    overlay.appendChild(el("div", "overlay-kicker", win ? "★ ▲ ● ◆ ★" : "● ▲ ◆"));
    overlay.appendChild(el("h1", "overlay-title-text", win ? "THE TIDE IS YOURS!" : "THE WARDEN PREVAILS"));
    overlay.appendChild(el("p", "overlay-sub", win
      ? "You broke the Warden's guard with " + Math.max(0, state.playerLife) + " life to spare in round " + state.round + "."
      : "The Warden holds the shore. Your best hit was " + state.stats.bestHit + " — read its intent and counter harder."));
    const stats = el("div", "end-stats");
    stats.appendChild(el("span", "stat", "Combos landed: " + state.stats.combos));
    stats.appendChild(el("span", "stat", "Counters landed: " + state.stats.counters));
    stats.appendChild(el("span", "stat", "Best hit: " + state.stats.bestHit));
    stats.appendChild(el("span", "stat", "Final life — You " + Math.max(0, state.playerLife) + " · Warden " + Math.max(0, state.wardenLife)));
    overlay.appendChild(stats);
    const again = el("button", "btn btn-big", "Duel Again (R)");
    again.id = "btn-again";
    overlay.appendChild(again);
    root.appendChild(overlay);
    if (win) burstParticles(overlay, 26); else clearParticles(overlay);
  }
}
