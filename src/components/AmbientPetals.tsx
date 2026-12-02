import React from 'react';

interface PetalSpec {
  id: number;
  left: string;
  size: number;
  duration: string;
  delay: string;
  color: string;
}

const PETALS: PetalSpec[] = [
  { id: 1, left: '6%', size: 13, duration: '17s', delay: '0s', color: '#D9B8B0' },
  { id: 2, left: '16%', size: 10, duration: '21s', delay: '3.5s', color: '#E4CAC3' },
  { id: 3, left: '28%', size: 14, duration: '19s', delay: '7s', color: '#D9B8B0' },
  { id: 4, left: '42%', size: 11, duration: '23s', delay: '1.5s', color: '#C6A46A' },
  { id: 5, left: '58%', size: 13, duration: '18s', delay: '5s', color: '#D9B8B0' },
  { id: 6, left: '72%', size: 10, duration: '22s', delay: '9s', color: '#E4CAC3' },
  { id: 7, left: '84%', size: 14, duration: '16s', delay: '2.5s', color: '#D9B8B0' },
  { id: 8, left: '93%', size: 11, duration: '20s', delay: '6s', color: '#C6A46A' },
];

const SPARKLES = [
  { id: 1, top: '18%', left: '12%', duration: '4.5s', delay: '0s' },
  { id: 2, top: '34%', left: '88%', duration: '5.2s', delay: '1.2s' },
  { id: 3, top: '52%', left: '7%', duration: '4.8s', delay: '2.4s' },
  { id: 4, top: '70%', left: '91%', duration: '5.5s', delay: '0.7s' },
  { id: 5, top: '85%', left: '22%', duration: '4.2s', delay: '1.9s' },
];

export const AmbientPetals: React.FC<{ active?: boolean }> = ({ active = true }) => {
  if (!active) return null;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-10 overflow-hidden"
    >
      {PETALS.map((petal) => (
        <div
          key={petal.id}
          className="animate-petal-drift absolute -top-8 will-change-transform"
          style={
            {
              left: petal.left,
              '--petal-duration': petal.duration,
              '--petal-delay': petal.delay,
            } as React.CSSProperties
          }
        >
          <svg
            width={petal.size}
            height={petal.size * 1.3}
            viewBox="0 0 16 22"
            fill="none"
          >
            <path
              d="M8 1C12.5 5 15 10.5 13.5 15.5C12.2 19.8 9.2 21 8 21C6.8 21 3.8 19.8 2.5 15.5C1 10.5 3.5 5 8 1Z"
              fill={petal.color}
              fillOpacity="0.45"
            />
          </svg>
        </div>
      ))}

      {SPARKLES.map((dot) => (
        <div
          key={dot.id}
          className="animate-gold-shimmer absolute h-1.5 w-1.5 rounded-full bg-[#C6A46A]/55"
          style={
            {
              top: dot.top,
              left: dot.left,
              '--shimmer-duration': dot.duration,
              '--shimmer-delay': dot.delay,
            } as React.CSSProperties
          }
        />
      ))}
    </div>
  );
};
