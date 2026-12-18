// Input for Tidebreak Duels: mouse clicks (card, then lane) and full keyboard control
// (1-5 select, Q/W/E lanes, Enter end turn, D discard mode, Esc cancel, R restart).
// Input only reports intents; main.js applies them to the match state.

export function bindInput(root, handlers) {
  root.addEventListener("click", (event) => {
    const card = event.target.closest("[data-hand-index]");
    if (card) { handlers.onCard(Number(card.dataset.handIndex)); return; }
    const lane = event.target.closest("[data-lane]");
    if (lane) { handlers.onLane(Number(lane.dataset.lane)); return; }
    if (event.target.id === "btn-end") handlers.onEndTurn();
    else if (event.target.id === "btn-discard") handlers.onDiscardToggle();
    else if (event.target.id === "btn-restart" || event.target.id === "btn-again") handlers.onRestart();
    else if (event.target.id === "btn-start") handlers.onStart();
  });

  window.addEventListener("keydown", (event) => {
    const key = event.key;
    if (key >= "1" && key <= "9") handlers.onCard(Number(key) - 1);
    else if (key === "q" || key === "Q") handlers.onLane(0);
    else if (key === "w" || key === "W") handlers.onLane(1);
    else if (key === "e" || key === "E") handlers.onLane(2);
    else if (key === "Enter") handlers.onConfirm();
    else if (key === "d" || key === "D") handlers.onDiscardToggle();
    else if (key === "Escape") handlers.onCancel();
    else if (key === "r" || key === "R") handlers.onRestart();
  });
}
