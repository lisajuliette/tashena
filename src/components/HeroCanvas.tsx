'use client';

import {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useRef,
} from 'react';
import { HeroRenderer } from '@/hero/HeroRenderer';
import type { Theme } from '@/lib/theme';

export type HeroCanvasHandle = {
  renderer: () => HeroRenderer | null;
};

type Props = {
  theme: Theme;
  reducedMotion?: boolean;
  onTilt?: (x: number, y: number) => void;
  disabled?: boolean;
};

const HeroCanvas = forwardRef<HeroCanvasHandle, Props>(function HeroCanvas(
  { theme, reducedMotion = false, onTilt, disabled = false },
  ref,
) {
  const hostRef = useRef<HTMLDivElement>(null);
  const rendererRef = useRef<HeroRenderer | null>(null);
  const onTiltRef = useRef(onTilt);
  onTiltRef.current = onTilt;

  useImperativeHandle(ref, () => ({
    renderer: () => rendererRef.current,
  }));

  useEffect(() => {
    if (disabled) return;
    const host = hostRef.current;
    if (!host) return;

    // Fresh canvas per mount: destroy() calls loseContext(), which poisons the
    // element. React Strict Mode remounts the effect on the same node in dev.
    const canvas = document.createElement('canvas');
    canvas.className = 'gl';
    canvas.setAttribute('aria-hidden', 'true');
    host.appendChild(canvas);

    // Read data-theme from the DOM (set by THEME_INIT_SCRIPT), not React state:
    // HomePage seeds theme as 'light' and syncs after mount, so using the prop
    // here would leave the WebGL scene on the wrong theme at night.
    const dark =
      document.documentElement.dataset.theme === 'dark' || theme === 'dark';

    const renderer = new HeroRenderer(canvas, {
      dark,
      reducedMotion,
      onTilt: (x, y) => onTiltRef.current?.(x, y),
    });
    rendererRef.current = renderer;

    if (!renderer.ok) {
      canvas.style.display = 'none';
    }

    const onVisibility = () => {
      renderer.setPaused(document.hidden);
    };
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      document.removeEventListener('visibilitychange', onVisibility);
      renderer.destroy();
      rendererRef.current = null;
      canvas.remove();
    };
    // Create once on mount; theme/reducedMotion updates go through the imperative API.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [disabled]);

  useEffect(() => {
    rendererRef.current?.setReducedMotion(!!reducedMotion);
  }, [reducedMotion]);

  return (
    <div
      ref={hostRef}
      aria-hidden="true"
      style={
        disabled
          ? { display: 'none' }
          : { position: 'absolute', inset: 0, zIndex: 0 }
      }
    />
  );
});

export default HeroCanvas;
