'use client';

import { useEffect, useState } from 'react';
import {
  illumination,
  moonDots,
  moonPhase,
  phaseName,
} from '@/lib/moonPhase';

type Dot = ReturnType<typeof moonDots>[number];

export default function MoonPhase() {
  const [dots, setDots] = useState<Dot[] | null>(null);
  const [label, setLabel] = useState('Moon phase');

  useEffect(() => {
    const update = () => {
      const now = new Date();
      const f = moonPhase(now);
      setDots(moonDots(now));
      setLabel(
        `Moon phase today: ${phaseName(f)}, ${illumination(f)}% lit`,
      );
    };
    update();
    const id = window.setInterval(update, 60 * 60 * 1000);
    return () => window.clearInterval(id);
  }, []);

  return (
    <div className="moon" role="img" aria-label={label}>
      {(dots ?? [0, 1, 2, 3, 4].map((k) => ({ key: k - 2, today: k === 2, d: '' }))).map(
        (m) => (
          <svg
            key={m.key}
            className={m.today ? 'mn today' : 'mn'}
            viewBox="-10 -10 20 20"
            aria-hidden="true"
          >
            <circle className="mb" cx="0" cy="0" r="7" />
            {m.d ? <path className="ml" d={m.d} /> : null}
            {m.today ? <circle className="mr" cx="0" cy="0" r="9.5" /> : null}
          </svg>
        ),
      )}
    </div>
  );
}
