'use client';

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react';
import Footer from '@/components/Footer';
import Grain from '@/components/Grain';
import HeroCanvas, { type HeroCanvasHandle } from '@/components/HeroCanvas';
import Sparkles from '@/components/Sparkles';
import TopBar from '@/components/TopBar';
import Wordmark from '@/components/Wordmark';
import {
  readOverride,
  themeForTime,
  writeOverride,
  type Theme,
} from '@/lib/theme';
import { useReducedMotion } from '@/lib/useReducedMotion';

function useNoGl(): boolean {
  return useSyncExternalStore(
    () => () => {},
    () => new URLSearchParams(window.location.search).has('nogl'),
    () => false,
  );
}

function readDomTheme(): Theme {
  return document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light';
}

/** Must match HeroRenderer WAVE_MS / WAVE_MS_REDUCED. */
const THEME_REVEAL_MS = 1300;
const THEME_REVEAL_REDUCED_MS = 400;
/** Fade out/in around the wordmark chrome swap (gradients can't interpolate). */
const WORDMARK_FADE_MS = 100;

export default function HomePage() {
  // Spec: never compute theme during SSR; seed after mount from data-theme.
  const [theme, setTheme] = useState<Theme>('light');
  const rootRef = useRef<HTMLDivElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const toggleRef = useRef<HTMLButtonElement>(null);
  const heroRef = useRef<HeroCanvasHandle>(null);
  const themeTimersRef = useRef<number[]>([]);
  const nogl = useNoGl();
  const reducedMotion = useReducedMotion();

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- SPEC: theme from data-theme after mount only
    setTheme(readDomTheme());
  }, []);

  useEffect(() => {
    heroRef.current?.renderer()?.setReducedMotion(reducedMotion);
  }, [reducedMotion]);

  const clearThemeTimers = useCallback(() => {
    for (const id of themeTimersRef.current) window.clearTimeout(id);
    themeTimersRef.current = [];
  }, []);

  useEffect(() => () => clearThemeTimers(), [clearThemeTimers]);

  const applyTheme = useCallback(
    (next: Theme, withReveal: boolean) => {
      setTheme(next);
      clearThemeTimers();

      const wm = wrapRef.current?.querySelector('.wm');
      wm?.classList.remove('wm-swap');

      if (withReveal) {
        // WebGL reveal starts immediately. DOM theme (wordmark chrome + UI
        // colours) waits half the reveal, then the wordmark fades out, swaps,
        // and fades in — gradients can't ease, so opacity disguises the cut.
        heroRef.current
          ?.renderer()
          ?.setTheme(next === 'dark', toggleRef.current);

        const delay = Math.max(
          0,
          Math.round(
            (reducedMotion ? THEME_REVEAL_REDUCED_MS : THEME_REVEAL_MS) / 2 -
              100,
          ),
        );

        const commitDomTheme = () => {
          document.documentElement.dataset.theme = next;
        };

        if (reducedMotion || !wm) {
          themeTimersRef.current.push(
            window.setTimeout(commitDomTheme, delay),
          );
          return;
        }

        themeTimersRef.current.push(
          window.setTimeout(() => {
            wm.classList.add('wm-swap');
            themeTimersRef.current.push(
              window.setTimeout(() => {
                commitDomTheme();
                // Next frame so the browser paints new chrome at opacity 0.
                requestAnimationFrame(() => {
                  wm.classList.remove('wm-swap');
                });
              }, WORDMARK_FADE_MS),
            );
          }, delay),
        );
      } else {
        document.documentElement.dataset.theme = next;
      }
    },
    [reducedMotion, clearThemeTimers],
  );

  const onToggle = useCallback(() => {
    const next: Theme = theme === 'dark' ? 'light' : 'dark';
    writeOverride(next);
    applyTheme(next, true);
  }, [theme, applyTheme]);

  useEffect(() => {
    const id = window.setInterval(() => {
      if (readOverride()) return;
      const next = themeForTime();
      if (next !== readDomTheme()) applyTheme(next, true);
    }, 60_000);
    return () => window.clearInterval(id);
  }, [applyTheme]);

  const onTilt = useCallback(
    (x: number, y: number) => {
      if (reducedMotion) return;
      const el = wrapRef.current;
      if (!el) return;
      el.style.transform = `translate3d(${-x * 10}px, ${y * 7}px, 0)`;
    },
    [reducedMotion],
  );

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;

    const onMove = (e: PointerEvent) => {
      const renderer = heroRef.current?.renderer();
      if (!renderer?.ok) return;
      renderer.pointerMove(e.clientX, e.clientY, root.getBoundingClientRect());
    };

    const onDown = (e: PointerEvent) => {
      const target = e.target as Element | null;
      if (target?.closest('button, a')) return;
      const renderer = heroRef.current?.renderer();
      if (!renderer?.ok) return;
      renderer.pointerDown(e.clientX, e.clientY);
    };

    root.addEventListener('pointermove', onMove, { passive: true });
    root.addEventListener('pointerdown', onDown, { passive: true });
    return () => {
      root.removeEventListener('pointermove', onMove);
      root.removeEventListener('pointerdown', onDown);
    };
  }, []);

  return (
    <div className="ts" ref={rootRef}>
      <HeroCanvas
        ref={heroRef}
        theme={theme}
        reducedMotion={reducedMotion}
        disabled={nogl}
        onTilt={onTilt}
      />
      <Grain />
      <Sparkles />
      <TopBar theme={theme} onToggle={onToggle} toggleRef={toggleRef} />
      <Wordmark ref={wrapRef} />
      <Footer />
    </div>
  );
}
