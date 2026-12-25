// Führt Schritt für Schritt durch ein Tutorial.
// Schritt: { text, button?, allow?, until?, when?, done?, hl?, mark?, enter? }

export function createCoach({ box, text, next, skip, point }) {
  let steps = null;
  let index = 0;
  let onEnd = null;
  const current = () => steps?.[index];

  function highlight() {
    document.querySelectorAll('.hl').forEach((el) => el.classList.remove('hl'));
    const selector = current()?.hl;
    if (selector) document.querySelector(selector)?.classList.add('hl');
  }

  function show() {
    const step = current();
    box.hidden = !step;
    if (step) {
      step.enter?.();
      text.textContent = step.text;
      next.hidden = !step.button;
      next.textContent = step.button || '';
    }
    point?.(step?.mark || null);
    highlight();
  }

  function finish(skipped) {
    const callback = onEnd;
    steps = null;
    onEnd = null;
    show();
    callback?.(skipped);
  }

  function advance() {
    index += 1;
    if (index >= steps.length) finish(false);
    else show();
  }

  next.addEventListener('click', advance);
  skip.addEventListener('click', () => finish(true));

  return {
    highlight,
    get active() { return !!steps; },
    start(list, end) {
      steps = list;
      index = 0;
      onEnd = end;
      show();
    },
    stop() {
      steps = null;
      onEnd = null;
      show();
    },
    // Darf diese Aktion jetzt ausgeführt werden?
    allows(action, data) {
      const step = current();
      if (!step) return true;
      return step.allow === action && (!step.when || step.when(data));
    },
    did(action, data) {
      const step = current();
      if (step && step.until === action && (!step.done || step.done(data))) advance();
    },
    nudge() {
      box.classList.remove('nudge');
      void box.offsetWidth;
      box.classList.add('nudge');
    },
  };
}
