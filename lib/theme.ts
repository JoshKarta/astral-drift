export type Theme = "site" | "lake";

export const DEFAULT_THEME: Theme = "site";
const STORAGE_KEY = "thinkfast_theme";
const CHANGE_EVENT = "thinkfast-theme-change";

// Must match the height of .theme-wave in globals.css
const WAVE_HEIGHT = 360;
const WAVE_SEAM = 220;
const WAVE_DURATION = 1100;

/** Runs in <head>, before the first paint, so the saved theme never flashes. */
export const themeScript = `try{if(localStorage.getItem("${STORAGE_KEY}")==="lake")document.documentElement.dataset.theme="lake"}catch(e){}`;

export function getTheme(): Theme {
  return document.documentElement.dataset.theme === "lake" ? "lake" : "site";
}

export function subscribeToTheme(onChange: () => void) {
  window.addEventListener(CHANGE_EVENT, onChange);
  return () => window.removeEventListener(CHANGE_EVENT, onChange);
}

function applyTheme(theme: Theme) {
  document.documentElement.dataset.theme = theme;
  try {
    localStorage.setItem(STORAGE_KEY, theme);
  } catch {
    // Storage can be blocked; the theme then lasts until the page closes
  }
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

function createWave() {
  const wave = document.createElement("div");
  wave.className = "theme-wave";
  wave.setAttribute("aria-hidden", "true");
  document.body.append(wave);
  return wave;
}

let isSwitching = false;

/**
 * Switches theme. Water rises over the page to reveal the lake, and drains
 * away again on the way back. Browsers without view transitions get a fade,
 * and people who prefer reduced motion get an instant change.
 */
export function switchTheme(theme: Theme) {
  if (isSwitching || theme === getTheme()) return;
  const root = document.documentElement;

  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    applyTheme(theme);
    return;
  }

  isSwitching = true;

  if (!document.startViewTransition) {
    root.classList.add("theme-fade");
    applyTheme(theme);
    setTimeout(() => {
      root.classList.remove("theme-fade");
      isSwitching = false;
    }, 450);
    return;
  }

  const isRising = theme === "lake";
  root.dataset.wave = isRising ? "rise" : "drain";
  let wave: HTMLElement | null = null;
  const animations: Animation[] = [];

  const transition = document.startViewTransition(() => {
    applyTheme(theme);
    wave = createWave();
  });

  transition.ready
    .then(() => {
      const height = window.innerHeight;
      const timing: KeyframeAnimationOptions = {
        duration: WAVE_DURATION,
        easing: "cubic-bezier(0.6, 0.05, 0.3, 1)",
        fill: "both",
        direction: isRising ? "normal" : "reverse",
      };
      // The lake is only visible below the wave, so both move together
      const reveal = root.animate(
        {
          clipPath: [
            `inset(${height + WAVE_SEAM}px 0 0 0)`,
            `inset(${WAVE_SEAM - WAVE_HEIGHT}px 0 0 0)`,
          ],
        },
        {
          ...timing,
          pseudoElement: isRising
            ? "::view-transition-new(root)"
            : "::view-transition-old(root)",
        },
      );
      const sweep = root.animate(
        {
          transform: [
            `translateY(${height}px)`,
            `translateY(${-WAVE_HEIGHT}px)`,
          ],
        },
        { ...timing, pseudoElement: "::view-transition-new(theme-wave)" },
      );
      animations.push(reveal, sweep);
    })
    .catch(() => {
      // The browser skipped the animation; the theme itself is applied
    });

  transition.finished.finally(() => {
    // Otherwise they would still apply during the next switch
    animations.forEach((animation) => animation.cancel());
    wave?.remove();
    delete root.dataset.wave;
    isSwitching = false;
  });
}
