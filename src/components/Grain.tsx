'use client';

import { useId } from 'react';

export default function Grain() {
  const grainId = useId().replace(/[^a-zA-Z0-9]/g, '');

  return (
    <svg className="grain" aria-hidden="true">
      <filter id={grainId}>
        <feTurbulence
          type="fractalNoise"
          baseFrequency=".8"
          numOctaves={3}
          stitchTiles="stitch"
        />
        <feColorMatrix type="saturate" values="0" />
      </filter>
      <rect width="100%" height="100%" filter={`url(#${grainId})`} />
    </svg>
  );
}
