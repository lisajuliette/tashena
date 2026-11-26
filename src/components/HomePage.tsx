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

export default function HomePage() {
  // Spec: never compute theme during SSR; seed after mount from data-theme.
  const [theme, setTheme] = useState<Theme>('light');
  const rootRef = useRef<HTMLDivElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const toggleRef = useRef<HTMLButtonElement>(null);
  const heroRef = useRef<HeroCanvasHandle>(null);
  const nogl = useNoGl();
  const reducedMotion = useReducedMotion();

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- SPEC: theme from data-theme after mount only
    setTheme(readDomTheme());
  }, []);

  useEffect(() => {
    heroRef.current?.renderer()?.setReducedMotion(reducedMotion);
  }, [reducedMotion]);

  const applyTheme = useCallback((next: Theme, withReveal: boolean) => {
    document.documentElement.dataset.theme = next;
    setTheme(next);
    if (withReveal) {
      heroRef.current
        ?.renderer()
        ?.setTheme(next === 'dark', toggleRef.current);
    }
  }, []);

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
