// Tidebreak Duels entry point: wires match state, rendering, input and sound into the
// full loop — title, deal, play against the telegraphing Warden, clash, win/loss, restart.
// Screenshot scenes (?shot=cover|title|win|loss) render deterministic staged matches.

import { PHASE_LOSS, PHASE_PLAY, PHASE_TITLE, PHASE_WIN, createMatch, discardAndRedraw, finishRound, playPlayerCard, resolveClash, runWardenTurn, startMatch } from "./state.js";
import { renderOverlay, renderTable } from "./render.js";
import { bindInput } from "./input.js";
import { shakeBoard } from "./animation.js";
import { playCardSound, playClashSound, playComboSound, playLossSound, playSelectSound, playWinSound, unlockAudio } from "./sound.js";
import { stageShot } from "./shots.js";

const root = document.getElementById("app");
const params = new URLSearchParams(window.location.search);
const shotName = params.get("shot");
const seed = Number(params.get("seed") || 7);

let state = shotName ? stageShot(shotName, seed) : createMatch(seed);
const ui = { selected: -1, discardMode: false, justPlayedUids: new Set(), armed: false };

function refresh() {
  ui.armed = ui.selected >= 0 && !ui.discardMode;
  ui.energy = state.playerEnergy;
  renderTable(root, state, ui);
  renderOverlay(root, state);
  const status = document.getElementById("status");
  if (status) status.textContent = state.log.length ? state.log[state.log.length - 1] : "";
}

function endTurnSequence() {
  if (state.phase !== PHASE_PLAY) return;
  ui.selected = -1;
  ui.discardMode = false;
  const plays = runWardenTurn(state);
  ui.justPlayedUids = new Set(plays.map((play) => play.card.uid));
  refresh();
  window.setTimeout(() => {
    const clash = resolveClash(state);
    playClashSound();
    if (clash.toWarden >= 6) playComboSound();
    const table = root.querySelector(".table");
    if (table) shakeBoard(table);
    refresh();
    window.setTimeout(() => {
      finishRound(state);
      ui.justPlayedUids = new Set();
      if (state.phase === PHASE_WIN) playWinSound();
      if (state.phase === PHASE_LOSS) playLossSound();
      refresh();
    }, 900);
  }, 800);
}

const handlers = {
  onCard(index) {
    unlockAudio();
    if (state.phase !== PHASE_PLAY) return;
    if (!state.playerHand[index]) return;
    if (ui.discardMode) {
      if (discardAndRedraw(state, index)) playCardSound();
      ui.discardMode = false;
      ui.selected = -1;
      refresh();
      return;
    }
    ui.selected = ui.selected === index ? -1 : index;
    playSelectSound();
    refresh();
  },
  onLane(lane) {
    unlockAudio();
    if (state.phase !== PHASE_PLAY || ui.selected < 0 || ui.discardMode) return;
    const card = playPlayerCard(state, ui.selected, lane);
    if (card) {
      ui.justPlayedUids = new Set([card.uid]);
      playCardSound();
      if (card.warden) playComboSound();
      ui.selected = -1;
      if (state.wardenLife <= 0 || state.playerLife <= 0) finishRound(state);
    }
    refresh();
  },
  onEndTurn() { unlockAudio(); endTurnSequence(); },
  onConfirm() {
    unlockAudio();
    if (state.phase === PHASE_TITLE) { startMatch(state); refresh(); return; }
    if (state.phase === PHASE_WIN || state.phase === PHASE_LOSS) { handlers.onRestart(); return; }
    endTurnSequence();
  },
  onDiscardToggle() {
    unlockAudio();
    if (state.phase !== PHASE_PLAY || state.discardUsed) return;
    ui.discardMode = !ui.discardMode;
    state.log.push(ui.discardMode ? "Discard mode: pick a card to cast away and redraw." : "Discard cancelled.");
    refresh();
  },
  onCancel() { ui.selected = -1; ui.discardMode = false; refresh(); },
  onStart() { unlockAudio(); startMatch(state); refresh(); },
  onRestart() {
    unlockAudio();
    state = createMatch(seed + Math.floor(Math.random() * 100000));
    ui.selected = -1;
    ui.discardMode = false;
    ui.justPlayedUids = new Set();
    startMatch(state);
    refresh();
  },
};

bindInput(root, handlers);
refresh();
window.__tidebreak = { getState: () => state, handlers: handlers };
