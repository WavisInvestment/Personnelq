import { TRAITS } from '@/lib/traits';
import { cn } from '@/lib/cn';

const SIZE = 360;
const CENTER = SIZE / 2;
const RADIUS = 108;
const LABEL_RADIUS = RADIUS + 24;
const PAD_X = 105;

function point(index: number, scale: number, radius = RADIUS) {
  const angle = (-90 + index * 72) * (Math.PI / 180);
  return {
    x: CENTER + Math.cos(angle) * radius * scale,
    y: CENTER + Math.sin(angle) * radius * scale,
  };
}

function polygon(scales: number[]) {
  return scales
    .map((s, i) => {
      const p = point(i, s);
      return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
    })
    .join(' ');
}

interface TraitRadarProps {
  values?: number[];
  tone?: 'light' | 'dark';
  muted?: boolean;
  className?: string;
}

export function TraitRadar({
  values = [0.82, 0.68, 0.55, 0.76, 0.38],
  tone = 'light',
  muted = false,
  className,
}: TraitRadarProps) {
  const dark = tone === 'dark';
  const gridStroke = dark ? 'rgba(255,255,255,0.16)' : '#d6cebf';
  const fill = dark ? 'rgba(123,209,189,0.22)' : 'rgba(39,157,136,0.16)';
  const stroke = dark ? '#7bd1bd' : '#1a7f6e';

  return (
    <svg
      viewBox={`${-PAD_X} 0 ${SIZE + PAD_X * 2} ${SIZE}`}
      className={cn('h-auto w-full', className)}
      role="img"
      aria-label="Radar chart of five personality dimensions: curiosity, discipline, energy, warmth and sensitivity"
    >
      {[1, 0.66, 0.33].map((scale) => (
        <polygon
          key={scale}
          points={polygon(Array(5).fill(scale))}
          fill="none"
          stroke={gridStroke}
          strokeWidth="1"
          strokeLinejoin="round"
        />
      ))}
      {TRAITS.map((trait, i) => {
        const end = point(i, 1);
        return (
          <line
            key={trait.key}
            x1={CENTER}
            y1={CENTER}
            x2={end.x}
            y2={end.y}
            stroke={gridStroke}
            strokeWidth="1"
          />
        );
      })}

      {!muted && (
        <g>
          <polygon
            points={polygon(values)}
            fill={fill}
            stroke={stroke}
            strokeWidth="2.5"
            strokeLinejoin="round"
          />
          {TRAITS.map((trait, i) => {
            const p = point(i, values[i]);
            return (
              <circle
                key={trait.key}
                cx={p.x}
                cy={p.y}
                r="6"
                fill={trait.color}
                stroke={dark ? '#0a2b26' : '#ffffff'}
                strokeWidth="2.5"
              />
            );
          })}
        </g>
      )}

      {TRAITS.map((trait, i) => {
        const p = point(i, 1, LABEL_RADIUS);
        const side = Math.abs(p.x - CENTER) < 8 ? 0 : p.x > CENTER ? 1 : -1;
        const dotX = side === 0 ? p.x - trait.name.length * 6.2 - 12 : p.x + side * 4;
        return (
          <g key={trait.key} opacity={muted ? 0.5 : 1}>
            <circle cx={side === 1 ? p.x + 6 : side === -1 ? p.x - 6 : dotX} cy={p.y} r="7" fill={trait.color} />
            <text
              x={side === 1 ? p.x + 20 : side === -1 ? p.x - 20 : p.x + 4}
              y={p.y}
              textAnchor={side === 1 ? 'start' : side === -1 ? 'end' : 'middle'}
              dominantBaseline="central"
              fontSize="22"
              fontWeight="600"
              fill={dark ? '#ffffff' : '#1c2b25'}
            >
              {trait.name}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
