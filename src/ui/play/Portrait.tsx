import { useEffect, useRef } from 'react';
import { drawFigure } from '../../art/rig';
import type { SkinId } from '../../art/skins';
import { toSprite } from '../../render/brush';

const WIDTH = 30;
const HEIGHT = 40;

/** A character standing still; only its shape if it is locked. */
export function Portrait({ skin, locked }: { skin: SkinId; locked: boolean }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const { grid } = drawFigure(skin, 'idle', 0);
    if (locked) grid.tint('#a9bab1');
    const { image, originX, originY } = toSprite(grid);
    const context = canvas.current?.getContext('2d');
    context?.clearRect(0, 0, WIDTH, HEIGHT);
    context?.drawImage(image, WIDTH / 2 - originX, HEIGHT - 2 - originY);
  }, [skin, locked]);
  return <canvas ref={canvas} width={WIDTH} height={HEIGHT} aria-hidden="true" />;
}
