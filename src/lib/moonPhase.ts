/**
 * Moon phase helpers for the footer indicator.
 * Phase f: 0 = new, 0.25 = first quarter, 0.5 = full, 0.75 = last quarter.
 * Reference new moon 2000-01-06 18:14 UTC, synodic month 29.530588853 days (accurate to about half a day).
 */
const SYNODIC = 29.530588853;
const REF_NEW_MOON = Date.UTC(2000, 0, 6, 18, 14);

export function moonPhase(date: Date = new Date()): number {
  const days = (date.getTime() - REF_NEW_MOON) / 86_400_000;
  return (((days / SYNODIC) % 1) + 1) % 1;
}

/** Percentage of the disc that is lit, 0 to 100. */
export function illumination(f: number): number {
  return Math.round(((1 - Math.cos(2 * Math.PI * f)) / 2) * 100);
}

export function phaseName(f: number): string {
  if (f < 0.03 || f >= 0.97) return 'New moon';
  if (f < 0.22) return 'Waxing crescent';
  if (f < 0.28) return 'First quarter';
  if (f < 0.47) return 'Waxing gibbous';
  if (f < 0.53) return 'Full moon';
  if (f < 0.72) return 'Waning gibbous';
  if (f < 0.78) return 'Last quarter';
  return 'Waning crescent';
}

/**
 * SVG path for the lit part of a moon of radius r centred on (0,0), northern-hemisphere view
 * (waxing lit on the right). Returns '' for a new moon.
 */
export function moonPath(f: number, r = 7): string {
  if (f < 0.015 || f > 0.985) return '';
  const c = Math.cos(2 * Math.PI * f);
  const rx = (Math.abs(c) * r).toFixed(3);
  const wax = f < 0.5;
  const crescent = c > 0;
  const s1 = wax ? 1 : 0;
  const s2 = wax ? (crescent ? 0 : 1) : crescent ? 1 : 0;
  return `M0 ${-r} A${r} ${r} 0 0 ${s1} 0 ${r} A${rx} ${r} 0 0 ${s2} 0 ${-r}Z`;
}

/** Five dots: today's phase in the centre, eighth-cycle steps (about 3.7 days) either side. */
export function moonDots(date: Date = new Date()) {
  const f0 = moonPhase(date);
  return [-2, -1, 0, 1, 2].map((k) => {
    const f = (((f0 + k / 8) % 1) + 1) % 1;
    return { key: k, today: k === 0, d: moonPath(f, 7) };
  });
}
