const STAR_PATH =
  'M0,-1 C.07,-.07 .07,-.07 1,0 C.07,.07 .07,.07 0,1 C-.07,.07 -.07,.07 -1,0 C-.07,-.07 -.07,-.07 0,-1Z';

const SPARKLES = [
  { left: '9%', top: '24%', size: 26, filled: false, delay: '-0.5s' },
  { left: '17%', top: '68%', size: 14, filled: true, delay: '-2.1s' },
  { left: '82%', top: '19%', size: 34, filled: false, delay: '-1.2s' },
  { left: '90%', top: '57%', size: 18, filled: false, delay: '-3.4s' },
  { left: '72%', top: '79%', size: 12, filled: true, delay: '-0.8s' },
  { left: '27%', top: '13%', size: 10, filled: true, delay: '-4.1s' },
  { left: '63%', top: '11%', size: 16, filled: false, delay: '-2.7s' },
  { left: '6%', top: '80%', size: 20, filled: false, delay: '-1.6s' },
  { left: '95%', top: '35%', size: 10, filled: true, delay: '-5.0s' },
  { left: '38%', top: '85%', size: 14, filled: false, delay: '-3.0s' },
] as const;

export default function Sparkles() {
  return (
    <>
      {SPARKLES.map((sp, i) => (
        <svg
          key={i}
          className="sp"
          viewBox="-1 -1 2 2"
          aria-hidden="true"
          style={{
            left: sp.left,
            top: sp.top,
            width: sp.size,
            height: sp.size,
            animationDelay: sp.delay,
          }}
        >
          <path
            d={STAR_PATH}
            fill={sp.filled ? 'currentColor' : 'none'}
            stroke="currentColor"
            strokeWidth="1"
          />
        </svg>
      ))}
    </>
  );
}
