// Keyboard and button wiring for Spellchain.
//
// The game is keyboard-first: typing anywhere focuses the word box, Enter
// submits, Escape clears. Buttons mirror the same actions for mouse and
// touch. This module only translates events into callbacks; the game rules
// live in state.js.

export function bindInput(els, handlers) {
  const input = els.input;

  input.addEventListener("input", () => {
    input.value = input.value.toLowerCase().replace(/[^a-z]/g, "").slice(0, 12);
    handlers.onType(input.value);
  });

  input.addEventListener("keydown", (event) => {
    if (event.key === "Enter") {
      event.preventDefault();
      handlers.onSubmit();
    } else if (event.key === "Escape") {
      event.preventDefault();
      input.value = "";
      handlers.onType("");
    }
  });

  document.addEventListener("keydown", (event) => {
    if (event.key.length !== 1 || event.ctrlKey || event.metaKey || event.altKey) return;
    if (document.activeElement === input) return;
    if (!handlers.isPlaying()) return;
    input.focus();
  });

  // After a mouse click on an in-game button, hand focus straight back to
  // the word box so the keyboard flow never breaks mid-run.
  const refocus = (handler) => () => {
    handler();
    if (handlers.isPlaying()) input.focus({ preventScroll: true });
  };
  document.getElementById("submit-button").addEventListener("click", refocus(() => handlers.onSubmit()));
  document.getElementById("hint-button").addEventListener("click", refocus(() => handlers.onHint()));
  document.getElementById("skip-button").addEventListener("click", refocus(() => handlers.onSkip()));
  document.getElementById("start-button").addEventListener("click", () => handlers.onStart());
  document.getElementById("again-button").addEventListener("click", () => handlers.onStart());
  document.getElementById("cast-continue").addEventListener("click", () => handlers.onContinue());
  document.getElementById("sound-button").addEventListener("click", () => handlers.onToggleSound());
}

export function focusInput(els) {
  els.input.focus({ preventScroll: true });
}

export function clearInput(els) {
  els.input.value = "";
}

export function shakeInput(els) {
  els.input.classList.remove("shake");
  void els.input.offsetWidth; // restart the animation
  els.input.classList.add("shake");
}
