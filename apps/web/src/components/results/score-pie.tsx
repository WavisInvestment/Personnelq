import { TRAITS } from '@/lib/traits';
import type { TraitKey } from '@/lib/assessments';

/**
 * Polar-area ("rose") chart of the five dimension scores: equal wedges, each as long as its score,
 * over 25/50/75/100 rings. Dependency-free SVG.
 */
export function ScorePie({ traits }: { traits: { trait: TraitKey; score: number }[] }) {
  const rows = TRAITS.map((t) => ({ ...t, score: traits.find((x) => x.trait === t.key)?.score ?? 0 }));
  if (rows.every((r) => r.score <= 0)) return null;

  const C = 100;
  const R = 84;
  const step = (Math.PI * 2) / rows.length;
  const pt = (a: number, r: number) => `${(C + r * Math.cos(a)).toFixed(2)} ${(C + r * Math.sin(a)).toFixed(2)}`;
  const wedge = (i: number, r: number) => {
    const a0 = -Math.PI / 2 + i * step + 0.02;
    const a1 = -Math.PI / 2 + (i + 1) * step - 0.02;
    return `M${C} ${C} L${pt(a0, r)} A${r} ${r} 0 0 1 ${pt(a1, r)} Z`;
  };

  return (
    <aside aria-labelledby="pie-heading" className="rounded-2xl bg-paper-soft p-6">
      <h2 id="pie-heading" className="font-display text-xl font-bold tracking-[-0.02em]">
        Your score by dimension
      </h2>
      <svg viewBox="0 0 200 200" role="img" aria-label="Chart of your five dimension scores" className="mx-auto mt-4 w-full max-w-[16rem]">
        {[25, 50, 75, 100].map((p) => (
          <circle key={p} cx={C} cy={C} r={(R * p) / 100} fill="none" stroke="currentColor" strokeOpacity={p === 100 ? 0.25 : 0.12} strokeDasharray={p === 100 ? undefined : '2 3'} className="text-ink" />
        ))}
        {rows.map((r, i) => (
          <path key={r.key} d={wedge(i, Math.max(6, (R * r.score) / 100))} fill={r.color} fillOpacity="0.9" className="transition-opacity hover:opacity-75">
            <title>{`${r.name}: ${Math.round(r.score)}`}</title>
          </path>
        ))}
      </svg>
      <ul className="mt-5 space-y-2.5">
        {rows.map((r) => (
          <li key={r.key} className="flex items-center gap-3 text-[15px]">
            <span aria-hidden="true" className="h-3 w-3 shrink-0 rounded-sm" style={{ background: r.color }} />
            <span className="flex-1 font-medium">{r.name}</span>
            <span className="font-display text-lg font-bold tabular-nums">{Math.round(r.score)}</span>
          </li>
        ))}
      </ul>
    </aside>
  );
}
