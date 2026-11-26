'use client';

import { forwardRef } from 'react';

const LETTERS = [
  { ch: 'T', alt: false, kt: true },
  { ch: 'a', alt: false, kt: false },
  { ch: 's', alt: false, kt: false },
  { ch: 'h', alt: true, kt: false },
  { ch: 'e', alt: false, kt: false },
  { ch: 'n', alt: false, kt: false },
  { ch: 'a', alt: true, kt: false },
] as const;

function letterClass(base: 'l' | 's', letter: (typeof LETTERS)[number]) {
  return [base, letter.alt ? 'alt' : null, letter.kt ? 'kt' : null]
    .filter(Boolean)
    .join(' ');
}

const Wordmark = forwardRef<HTMLDivElement>(function Wordmark(_props, ref) {
  return (
    <main className="hero">
      <div className="wm-wrap" ref={ref}>
        <svg
          className="orbit"
          viewBox="0 0 1000 300"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <ellipse
            cx="500"
            cy="150"
            rx="492"
            ry="96"
            fill="none"
            stroke="currentColor"
            strokeWidth="1"
            vectorEffect="non-scaling-stroke"
            opacity=".55"
            transform="rotate(-5 500 150)"
          />
        </svg>
        <h1 className="wm" aria-label="Tashena">
          <span className="wm-row" aria-hidden="true">
            {LETTERS.map((letter, i) => (
              <span
                key={`l-${letter.ch}-${i}`}
                className={letterClass('l', letter)}
                style={{ animationDelay: `${0.25 + i * 0.1}s` }}
              >
                {letter.ch}
              </span>
            ))}
          </span>
          <span className="wm-row wm-sheen" aria-hidden="true">
            {LETTERS.map((letter, i) => (
              <span
                key={`s-${letter.ch}-${i}`}
                className={letterClass('s', letter)}
                style={{ animationDelay: `${2.6 + i * 0.06}s` }}
              >
                {letter.ch}
              </span>
            ))}
          </span>
        </h1>
      </div>
      <p className="tag">
        Animation{' '}
        <i aria-hidden="true">
          <svg viewBox="-1 -1 2 2">
            <path
              d="M0,-1 C.07,-.07 .07,-.07 1,0 C.07,.07 .07,.07 0,1 C-.07,.07 -.07,.07 -1,0 C-.07,-.07 -.07,-.07 0,-1Z"
              fill="currentColor"
            />
          </svg>
        </i>{' '}
        Creative engineering
      </p>
    </main>
  );
});

export default Wordmark;
