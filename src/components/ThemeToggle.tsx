'use client';

import { useId, type Ref } from 'react';
import type { Theme } from '@/lib/theme';

type Props = {
  theme: Theme;
  onToggle: () => void;
  buttonRef?: Ref<HTMLButtonElement>;
};

export default function ThemeToggle({ theme, onToggle, buttonRef }: Props) {
  const maskId = useId().replace(/:/g, '');
  const next = theme === 'dark' ? 'light' : 'dark';

  return (
    <button
      ref={buttonRef}
      type="button"
      className="tg"
      aria-label={`Switch to ${next} mode`}
      onClick={onToggle}
    >
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <mask id={maskId}>
          <rect x="-6" y="-6" width="36" height="36" fill="#fff" />
          <circle className="tg-bite" cx="17" cy="8" r="7.5" fill="#000" />
        </mask>
        <circle
          className="tg-core"
          cx="12"
          cy="12"
          r="5"
          fill="currentColor"
          mask={`url(#${maskId})`}
        />
        <g
          className="tg-rays"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinecap="round"
        >
          <path d="M12 1.8v2.4M12 19.8v2.4M1.8 12h2.4M19.8 12h2.4M4.8 4.8l1.7 1.7M17.5 17.5l1.7 1.7M4.8 19.2l1.7-1.7M17.5 6.5l1.7-1.7" />
        </g>
        <path
          className="tg-star"
          d="M20.5 1.5 C20.65 4.2 20.65 4.2 23.3 4.5 C20.65 4.8 20.65 4.8 20.5 7.5 C20.35 4.8 20.35 4.8 17.7 4.5 C20.35 4.2 20.35 4.2 20.5 1.5Z"
          fill="currentColor"
        />
      </svg>
    </button>
  );
}
