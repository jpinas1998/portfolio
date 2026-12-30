import type { FamilyId } from '../content/skills';
import { FAMILIES, SKILLS, type SkillId } from '../content/skills';
import { Grid } from './grid';

/** Competition colours. `ink` is legible over `fill`: the CV uses them for its labels too. */
export const FAMILY_COLORS: Record<FamilyId, { fill: string; edge: string; ink: string }> = {
  backend: { fill: '#cf2f35', edge: '#8f1a24', ink: '#ffffff' },
  data: { fill: '#2563c9', edge: '#153f88', ink: '#ffffff' },
  cloud: { fill: '#ffc21a', edge: '#c98500', ink: '#2a1c00' },
  delivery: { fill: '#167a45', edge: '#0b4f2b', ink: '#ffffff' },
  product: { fill: '#f2f6f1', edge: '#a9b8b2', ink: '#17302a' },
};

const SHINE = '#ffffff66';

/** A plate face on, as it is collected. */
export function drawPlate(family: FamilyId, radius = 8): Grid {
  const { fill, edge } = FAMILY_COLORS[family];
  const g = new Grid(radius * 2 + 5, radius * 2 + 5, radius + 2, radius + 2);
  g.disc(0, 0, radius, edge);
  g.disc(0, 0, radius - 1, fill);
  g.line(-radius + 3, -2, -2, -radius + 2, SHINE);
  g.line(-radius + 2, 0, -radius + 2, 1, SHINE);
  return g.outline();
}

/** The bar seen from the front, with up to `room` plates per side: the heaviest go inside, as in the gym. */
export function drawBarbell(skills: readonly SkillId[], room = 7): Grid {
  const sorted = [...skills].sort((a, b) => SKILLS[b].kg - SKILLS[a].kg);
  // One of each pair of plates, so that the bar shows every family it carries.
  const perSide = Math.min(room, Math.ceil(sorted.length / 2));
  const side = Array.from({ length: perSide }, (_, index) => sorted[Math.floor((index * sorted.length) / perSide)]);
  const g = new Grid(100, 30, 50, 15);
  const reach = 23 + Math.max(4, side.length * 3 + 3);
  g.rect(-reach, -1, reach * 2 + 1, 2, '#c3ccd2');
  g.rect(-reach, 0, reach * 2 + 1, 1, '#8c979e');
  g.rects('#5b666d', [-22, -2, 2, 4], [21, -2, 2, 4], [-9, -1, 5, 2], [5, -1, 5, 2]);
  side.forEach((id, index) => {
    const { family } = SKILLS[id];
    const { fill, edge } = FAMILY_COLORS[family];
    const half = 6 + Math.round((FAMILIES[family].kg / 25) * 5);
    for (const x of [-25 - index * 3, 23 + index * 3]) {
      g.rect(x, -half, 3, half * 2 + 1, fill);
      g.rect(x + 2, -half, 1, half * 2 + 1, edge);
    }
  });
  return g.outline();
}
