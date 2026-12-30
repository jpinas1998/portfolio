import type { CSSProperties } from 'react';
import { FAMILY_COLORS } from '../../art/plate';
import { SKILLS, type FamilyId, type SkillId } from '../../content/skills';
import { useCopy } from '../../i18n/lang';

const colors = (family: FamilyId): CSSProperties => {
  const { fill, edge, ink } = FAMILY_COLORS[family];
  return { '--fill': fill, '--edge': edge, '--ink': ink } as CSSProperties;
};

/** A competition plate seen from the front, with its weight. */
export const PlateDisc = ({ family, children }: { family: FamilyId; children: string | number }) => (
  <span className="disc" style={colors(family)} aria-hidden="true">
    {children}
  </span>
);

export function SkillList({ skills, label }: { skills: readonly SkillId[]; label: string }) {
  const tr = useCopy();
  return (
    <ul className="skills" aria-label={label}>
      {skills.map((id) => (
        <li key={id} style={colors(SKILLS[id].family)}>
          {tr(SKILLS[id].name)}
        </li>
      ))}
    </ul>
  );
}
