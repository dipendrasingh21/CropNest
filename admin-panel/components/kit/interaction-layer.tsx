"use client";

import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";
import { createPortal } from "react-dom";
import {
  CELEBRATE_EVENT,
  RIPPLE_EVENT,
  beginViewTransition,
  centerOf,
  prefersReducedMotion,
  revealRadius,
  spawnRipple,
  supportsViewTransitions,
  type OriginPoint,
  type RippleVariant,
} from "@/lib/motion";

type RippleItem = { id: number; x: number; y: number; radius: number; variant: RippleVariant };
type Piece = {
  dx: number;
  dy: number;
  rot: number;
  delay: number;
  color: string;
  leaf: boolean;
  size: number;
};
type BurstItem = { id: number; x: number; y: number; pieces: Piece[] };

const PIECE_COLORS = [
  "var(--brand)",
  "var(--warning)",
  "var(--info)",
  "var(--chart-3)",
  "var(--brand-dark)",
];
const CONTROL_SELECTOR =
  'button, a[href], select, [role="button"], [role="tab"], [role="switch"], [role="option"]';

function makePieces(): Piece[] {
  const count = 15;
  return Array.from({ length: count }, (_, index) => {
    const spread = -165 + (150 * index) / (count - 1);
    const angle = (spread * Math.PI) / 180;
    const distance = 46 + Math.random() * 74;
    return {
      dx: Math.cos(angle) * distance + (Math.random() - 0.5) * 26,
      dy: Math.sin(angle) * distance - 6,
      rot: (Math.random() > 0.5 ? 1 : -1) * (120 + Math.random() * 220),
      delay: Math.random() * 70,
      color: PIECE_COLORS[index % PIECE_COLORS.length],
      leaf: index % 3 === 0,
      size: 6 + Math.random() * 4,
    };
  });
}

export function InteractionLayer() {
  const router = useRouter();
  const pathname = usePathname();
  const [mounted, setMounted] = useState(false);
  const [ripples, setRipples] = useState<RippleItem[]>([]);
  const [bursts, setBursts] = useState<BurstItem[]>([]);
  const seq = useRef(0);
  const timers = useRef<number[]>([]);
  const pendingNav = useRef<(() => void) | null>(null);

  useEffect(() => setMounted(true), []);

  useEffect(
    () => () => {
      timers.current.forEach((timer) => window.clearTimeout(timer));
    },
    [],
  );

  useEffect(() => {
    const finish = pendingNav.current;
    if (finish) finish();
  }, [pathname]);

  const schedule = useCallback((fn: () => void, delay: number) => {
    const timer = window.setTimeout(fn, delay);
    timers.current.push(timer);
  }, []);

  useEffect(() => {
    const onRipple = (event: Event) => {
      const detail = (event as CustomEvent<{ x: number; y: number; variant?: RippleVariant }>)
        .detail;
      if (!detail) return;
      const id = ++seq.current;
      const item: RippleItem = {
        id,
        x: detail.x,
        y: detail.y,
        radius: revealRadius(detail.x, detail.y),
        variant: detail.variant ?? "default",
      };
      setRipples((prev) => [...prev.slice(-2), item]);
      schedule(() => setRipples((prev) => prev.filter((ripple) => ripple.id !== id)), 560);
    };

    const onCelebrate = (event: Event) => {
      const detail = (event as CustomEvent<{ x: number; y: number }>).detail;
      if (!detail) return;
      const id = ++seq.current;
      const burst: BurstItem = { id, x: detail.x, y: detail.y, pieces: makePieces() };
      setBursts((prev) => [...prev.slice(-1), burst]);
      schedule(() => setBursts((prev) => prev.filter((item) => item.id !== id)), 1200);
    };

    window.addEventListener(RIPPLE_EVENT, onRipple);
    window.addEventListener(CELEBRATE_EVENT, onCelebrate);
    return () => {
      window.removeEventListener(RIPPLE_EVENT, onRipple);
      window.removeEventListener(CELEBRATE_EVENT, onCelebrate);
    };
  }, [schedule]);

  const navigate = useCallback(
    (url: URL, origin: OriginPoint) => {
      const done = new Promise<void>((resolve) => {
        let settled = false;
        const settle = () => {
          if (settled) return;
          settled = true;
          window.clearTimeout(timeout);
          if (pendingNav.current === settle) pendingNav.current = null;
          resolve();
        };
        // Safety valve: never hold the transition open if the route does not commit.
        const timeout = window.setTimeout(settle, 900);
        pendingNav.current = settle;
      });
      beginViewTransition(async () => {
        router.push(`${url.pathname}${url.search}${url.hash}`);
        await done;
      }, origin);
    },
    [router],
  );

  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey)
        return;
      if (prefersReducedMotion()) return;
      const target = event.target;
      if (!(target instanceof Element)) return;
      if (target.closest("[data-no-ripple]")) return;
      const control = target.closest(CONTROL_SELECTOR);
      if (!control) return;
      if (
        (control as HTMLButtonElement).disabled ||
        control.getAttribute("aria-disabled") === "true"
      )
        return;

      const origin =
        event.detail === 0 ? centerOf(control) : { x: event.clientX, y: event.clientY };
      const anchor = target.closest("a[href]") as HTMLAnchorElement | null;

      if (anchor) {
        const href = anchor.getAttribute("href");
        const skip =
          !href ||
          href.startsWith("#") ||
          href.startsWith("mailto:") ||
          href.startsWith("tel:") ||
          anchor.hasAttribute("download") ||
          anchor.getAttribute("target") === "_blank" ||
          anchor.hasAttribute("data-no-view-transition");
        if (!skip) {
          let url: URL | null = null;
          try {
            url = new URL(anchor.href, window.location.href);
          } catch {
            url = null;
          }
          // Path-changing links spread the new route with a View Transition; same-path query links stay native.
          if (
            url &&
            url.origin === window.location.origin &&
            url.pathname !== window.location.pathname &&
            supportsViewTransitions()
          ) {
            event.preventDefault();
            navigate(url, origin);
            return;
          }
        }
      }

      spawnRipple(origin, anchor ? "route" : "default");
    };

    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, [navigate]);

  if (!mounted) return null;

  return createPortal(
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-[118] overflow-hidden">
      {ripples.map((ripple) => (
        <span key={ripple.id} data-variant={ripple.variant}>
          <span
            className="ripple-surface"
            style={
              {
                "--ripple-x": `${Math.round(ripple.x)}px`,
                "--ripple-y": `${Math.round(ripple.y)}px`,
                "--ripple-r": `${ripple.radius}px`,
              } as CSSProperties
            }
          />
          <span
            className="ripple-ring"
            style={{
              left: ripple.x,
              top: ripple.y,
              width: ripple.radius * 2,
              height: ripple.radius * 2,
            }}
          />
        </span>
      ))}

      {bursts.map((burst) => (
        <span key={burst.id}>
          <span className="spring-tick" style={{ left: burst.x, top: burst.y }} />
          {burst.pieces.map((piece, index) => (
            <span
              key={index}
              className="confetti-piece"
              style={
                {
                  "--x": `${burst.x}px`,
                  "--y": `${burst.y}px`,
                  "--dx": `${piece.dx}px`,
                  "--dy": `${piece.dy}px`,
                  "--rot": `${piece.rot}deg`,
                  "--delay": `${piece.delay}ms`,
                  background: piece.color,
                  width: piece.leaf ? piece.size : piece.size,
                  height: piece.leaf ? piece.size + 3 : piece.size,
                  borderRadius: piece.leaf ? "70% 0 70% 0" : "9999px",
                } as CSSProperties
              }
            />
          ))}
        </span>
      ))}
    </div>,
    document.body,
  );
}
