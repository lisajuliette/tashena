'use client';

import type { Ref } from 'react';
import Link from 'next/link';
import ThemeToggle from '@/components/ThemeToggle';
import type { Theme } from '@/lib/theme';

type Props = {
  theme: Theme;
  onToggle: () => void;
  toggleRef?: Ref<HTMLButtonElement>;
};

export default function TopBar({ theme, onToggle, toggleRef }: Props) {
  return (
    <header className="top">
      <Link className="mark" href="/" aria-label="Tashena, home">
        <svg viewBox="0 0 40 40" aria-hidden="true">
          <g className="mk-ring">
            <ellipse
              cx="20"
              cy="20"
              rx="18.5"
              ry="8"
              fill="none"
              stroke="currentColor"
              strokeWidth=".8"
              transform="rotate(-24 20 20)"
            />
            <circle cx="36.6" cy="12.6" r="1.4" fill="currentColor" />
          </g>
          <text
            x="20"
            y="27.5"
            textAnchor="middle"
            fontFamily="Depolia, Georgia, serif"
            fontSize="25"
            fill="currentColor"
          >
            T
          </text>
          <path
            d="M31 4 C31.2 6.8 31.2 6.8 34 7 C31.2 7.2 31.2 7.2 31 10 C30.8 7.2 30.8 7.2 28 7 C30.8 6.8 30.8 6.8 31 4Z"
            fill="currentColor"
          />
        </svg>
      </Link>
      <ThemeToggle theme={theme} onToggle={onToggle} buttonRef={toggleRef} />
    </header>
  );
}
