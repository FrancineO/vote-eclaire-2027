import type { Valeur } from '../lib/types';

export function Meter({ valeur }: { valeur: Valeur | null | undefined }) {
  const on = valeur === null || valeur === undefined ? -1 : valeur + 2;
  return (
    <span class="meter" aria-hidden="true">
      {[0, 1, 2, 3, 4].map((i) => <i class={i === on ? 'on' : ''} />)}
    </span>
  );
}

export function Barre({ pct, c }: { pct: number; c?: string }) {
  return (
    <div class="bar" data-c={c} role="img" aria-label={`${pct} %`}>
      <svg viewBox="0 0 100 10" preserveAspectRatio="none" aria-hidden="true">
        <rect class="fill" x="0" y="0" width={pct} height="10" />
      </svg>
    </div>
  );
}
