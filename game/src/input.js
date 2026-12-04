// Echo Chain input: typing anywhere focuses the word box; Enter submits.

export function focusWordInput() {
  const input = document.getElementById("wordInput");
  if (input) {
    input.focus();
    const end = input.value.length;
    try {
      input.setSelectionRange(end, end);
    } catch {
      // Some browsers refuse selection on a fresh focus; typing still works.
    }
  }
}

export function bindGameInput(handlers) {
  document.addEventListener("keydown", (event) => {
    const input = document.getElementById("wordInput");
    if (!input) return;
    if (event.key === "Enter") {
      event.preventDefault();
      handlers.onSubmit();
      return;
    }
    if (event.key === "Escape") {
      event.preventDefault();
      handlers.onClear();
      return;
    }
    if (event.key.length === 1 && document.activeElement !== input) {
      // Focus alone can swallow this first character, so carry it in by hand.
      event.preventDefault();
      input.focus();
      input.value += event.key;
      handlers.onType(input.value);
    }
  });

  document.addEventListener("input", (event) => {
    if (event.target && event.target.id === "wordInput") {
      handlers.onType(event.target.value);
    }
  });

  document.addEventListener("click", (event) => {
    const button = event.target.closest("[data-action]");
    if (!button) return;
    const action = button.getAttribute("data-action");
    if (action === "play") handlers.onPlay();
    if (action === "daily") handlers.onDaily();
    if (action === "copy") handlers.onCopy();
    if (action === "submit") handlers.onSubmit();
    if (action === "hint") handlers.onHint();
    if (action === "skip") handlers.onSkip();
    if (action === "mute") handlers.onMute();
  });
}
