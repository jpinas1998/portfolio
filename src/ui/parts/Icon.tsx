/** Pixel icons on a 9×9 grid: `#` is a filled pixel. */
const ICONS = {
  left: ['.....#...', '....##...', '...###...', '..#######', '.########', '..#######', '...###...', '....##...', '.....#...'],
  up: ['....#....', '...###...', '..#####..', '.#######.', '#########', '...###...', '...###...', '...###...', '...###...'],
  act: ['..#####..', '.#######.', '###...###', '##..#..##', '##.###.##', '##..#..##', '###...###', '.#######.', '..#####..'],
  pause: ['.........', '.##...##.', '.##...##.', '.##...##.', '.##...##.', '.##...##.', '.##...##.', '.##...##.', '.........'],
  sound: ['....#....', '...##..#.', '..###...#', '#####.#.#', '#####.#.#', '#####.#.#', '..###...#', '...##..#.', '....#....'],
  muted: ['....#....', '...##....', '..###....', '#####.#.#', '#####..#.', '#####.#.#', '..###....', '...##....', '....#....'],
  check: ['.........', '........#', '.......##', '......##.', '#....##..', '##..##...', '.####....', '..##.....', '.........'],
} as const;

const TURNS: Partial<Record<string, [keyof typeof ICONS, number]>> = { right: ['left', 180], down: ['up', 180] };

export type IconName = keyof typeof ICONS | 'right' | 'down';

export function Icon({ name }: { name: IconName }) {
  const [shape, turn] = TURNS[name] ?? [name as keyof typeof ICONS, 0];
  const path = ICONS[shape]
    .flatMap((row, y) => [...row].map((cell, x) => (cell === '#' ? `M${x} ${y}h1v1h-1z` : '')))
    .join('');
  return (
    <svg className="icon" viewBox="0 0 9 9" shapeRendering="crispEdges" aria-hidden="true">
      <path d={path} fill="currentColor" transform={turn ? `rotate(${turn} 4.5 4.5)` : undefined} />
    </svg>
  );
}
