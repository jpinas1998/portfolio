import type { CSSProperties } from 'react';
import { FAMILY_COLORS } from '../../art/plate';
import { barbellKg, SKILLS, type SkillId } from '../../content/skills';

/** The bar loaded with the technologies, the heaviest inside, as in competition. */
export function Barbell({ skills }: { skills: readonly SkillId[] }) {
  const sorted = skills.map((id) => SKILLS[id]).sort((a, b) => b.kg - a.kg);
  // One of each pair, the same on both sides: nobody lifts a lopsided bar.
  const side = sorted
    .filter((_, index) => index % 2 === 0)
    .map(({ id, family, kg }) => {
      const { fill, edge } = FAMILY_COLORS[family];
      return <i key={id} style={{ '--fill': fill, '--edge': edge, '--size': 0.5 + kg / 50 } as CSSProperties} />;
    });
  return (
    <div className="barbell" aria-hidden="true">
      <span className="barbell-side">{side}</span>
      <span className="barbell-weight">{barbellKg(skills)} kg</span>
      <span className="barbell-side">{side}</span>
    </div>
  );
}
