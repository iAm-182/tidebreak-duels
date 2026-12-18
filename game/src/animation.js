// Motion helpers for Tidebreak Duels: deal-in stagger, play snap, clash shake and the
// win flourish. All motion is CSS classes toggled here; logic lives in state.js.

export function markDealt(element, index) {
  element.classList.add("dealt");
  element.style.animationDelay = String(index * 70) + "ms";
}

export function markJustPlayed(element) {
  element.classList.add("just-played");
}

export function shakeBoard(boardElement) {
  boardElement.classList.remove("shaking");
  void boardElement.offsetWidth;
  boardElement.classList.add("shaking");
}

export function burstParticles(container, count) {
  for (let i = 0; i < count; i += 1) {
    const spark = document.createElement("span");
    spark.className = "spark";
    spark.style.left = String(8 + Math.random() * 84) + "%";
    spark.style.animationDelay = String(Math.random() * 0.5) + "s";
    spark.style.background = ["#ffd76a", "#1fb6c9", "#ff5a3c", "#3ecf6e"][i % 4];
    container.appendChild(spark);
  }
}

export function clearParticles(container) {
  container.querySelectorAll(".spark").forEach((node) => node.remove());
}
