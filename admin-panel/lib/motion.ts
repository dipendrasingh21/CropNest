"use client";

export type OriginPoint = { x: number; y: number };
export type RippleVariant = "default" | "theme" | "route";

type ViewTransitionDocument = Document & {
  startViewTransition?: (callback: () => void | Promise<void>) => { finished: Promise<void> };
};

export const RIPPLE_EVENT = "cropnest:ripple";
export const CELEBRATE_EVENT = "cropnest:celebrate";

let lastPointer: OriginPoint | null = null;
let pointerBound = false;

function bindPointerTracking() {
  if (pointerBound || typeof window === "undefined") return;
  pointerBound = true;
  window.addEventListener(
    "pointerdown",
    (event) => {
      lastPointer = { x: event.clientX, y: event.clientY };
    },
    { capture: true, passive: true },
  );
}
bindPointerTracking();

export function prefersReducedMotion() {
  if (typeof window === "undefined") return false;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export function supportsViewTransitions() {
  if (typeof document === "undefined") return false;
  return typeof (document as ViewTransitionDocument).startViewTransition === "function";
}

export function lastPointerOrigin(): OriginPoint {
  if (lastPointer) return lastPointer;
  if (typeof window === "undefined") return { x: 0, y: 0 };
  return { x: window.innerWidth / 2, y: window.innerHeight / 2 };
}

export function centerOf(element: Element): OriginPoint {
  const rect = element.getBoundingClientRect();
  return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
}

/** Radius that reaches the farthest viewport corner from the origin point. */
export function revealRadius(x: number, y: number) {
  const width = window.innerWidth;
  const height = window.innerHeight;
  return Math.ceil(Math.hypot(Math.max(x, width - x), Math.max(y, height - y)));
}

export function setRevealOrigin(origin: OriginPoint) {
  const root = document.documentElement;
  const x = Math.round(origin.x);
  const y = Math.round(origin.y);
  root.style.setProperty("--vt-x", `${x}px`);
  root.style.setProperty("--vt-y", `${y}px`);
  root.style.setProperty("--vt-r", `${revealRadius(x, y)}px`);
}

export function spawnRipple(origin: OriginPoint, variant: RippleVariant = "default") {
  if (typeof window === "undefined" || prefersReducedMotion()) return;
  window.dispatchEvent(
    new CustomEvent(RIPPLE_EVENT, { detail: { x: origin.x, y: origin.y, variant } }),
  );
}

export function celebrate(origin?: OriginPoint) {
  if (typeof window === "undefined" || prefersReducedMotion()) return;
  const point = origin ?? lastPointerOrigin();
  window.dispatchEvent(new CustomEvent(CELEBRATE_EVENT, { detail: { x: point.x, y: point.y } }));
}

/**
 * Runs a DOM update inside a View Transition so the new surface spreads from
 * the click origin with a clip-path circle. Falls back to a plain update when
 * the API is unavailable or the user prefers reduced motion.
 */
export function beginViewTransition(run: () => void | Promise<void>, origin?: OriginPoint) {
  if (typeof document === "undefined" || prefersReducedMotion()) {
    void run();
    return false;
  }
  const doc = document as ViewTransitionDocument;
  if (typeof doc.startViewTransition !== "function") {
    void run();
    return false;
  }
  const point = origin ?? lastPointerOrigin();
  setRevealOrigin(point);
  const root = document.documentElement;
  root.classList.add("vt-active");
  try {
    const transition = doc.startViewTransition(() => run());
    transition.finished.finally(() => {
      // Keep the freshly revealed page from replaying its own entrance animation once the snapshot ends.
      document
        .querySelectorAll("[data-page-enter]")
        .forEach((el) => el.classList.add("page-enter-revealed"));
      root.classList.remove("vt-active");
    });
    return true;
  } catch {
    root.classList.remove("vt-active");
    void run();
    return false;
  }
}
