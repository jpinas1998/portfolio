import type { SkinId } from '../art/skins';
import type { SkillId } from '../content/skills';
import { Camera } from '../engine/camera';
import { Particles } from '../engine/particles';
import { liftingWorld } from '../game/showcase';
import type { Lang } from '../i18n/text';
import { SceneRenderer } from './scene';

/** What the networks ask for. */
export const PICTURE = { width: 1200, height: 630 } as const;
const BOARD = { x: 54, y: 66, width: 600, height: 498, frame: 9, margin: 42 } as const;
const DISPLAY = "Numbers, 'Pixelify Sans Variable', sans-serif";
const TEXT = "'Atkinson Hyperlegible Next Variable', sans-serif";

export interface Score {
  /** The line over the name. */
  title: string;
  name: string;
  level: string;
  /** Up to three: what it is and how much. */
  figures: readonly (readonly [name: string, value: string])[];
  address: string;
  skin: SkinId;
  skills: readonly SkillId[];
  lang: Lang;
}

/** As the whiteboard of the pages: an aluminium frame with notched corners. */
function drawBoard(context: CanvasRenderingContext2D): void {
  const { x, y, width, height, frame } = BOARD;
  context.fillStyle = '#b4c1bc';
  context.fillRect(x - frame, y, width + frame * 2, height);
  context.fillRect(x, y - frame, width, height + frame);
  context.fillStyle = '#7c8d87';
  context.fillRect(x, y + height, width, frame);
  context.fillStyle = '#f2f6f1';
  context.fillRect(x, y, width, height);
}

/** The character with the bar that whoever played has loaded and, on the board, how it went. */
export async function drawResult({ title, name, level, figures, address, skin, skills, lang }: Score): Promise<Blob> {
  await Promise.all([document.fonts.load(`600 40px ${DISPLAY}`, 'A0'), document.fonts.load(`500 24px ${TEXT}`)]);
  const canvas = document.createElement('canvas');
  const renderer = new SceneRenderer(canvas, true);
  // Half of it, twice as thick: the character has to be seen in a list of posts.
  const { viewWidth } = renderer.resize(PICTURE.width / 2, PICTURE.height / 2, 2);
  const world = liftingWorld();
  const camera = new Camera(true);
  camera.x = world.spot.x - viewWidth * 0.78;
  camera.previousX = camera.x;
  renderer.draw({ world, camera, particles: new Particles(true), skin, lang, skills, quiet: true }, 1);

  const context = canvas.getContext('2d') as CanvasRenderingContext2D;
  context.setTransform(1, 0, 0, 1, 0, 0);
  context.textAlign = 'left';
  context.textBaseline = 'alphabetic';
  drawBoard(context);
  const left = BOARD.x + BOARD.margin;
  /** Smaller, if it does not fit. */
  const write = (text: string, x: number, y: number, size: number, font: string, color: string, room: number) => {
    const set = (pixels: number) => (context.font = `${font === DISPLAY ? 600 : 500} ${pixels}px ${font}`);
    set(size);
    const { width } = context.measureText(text);
    if (width > room) set(Math.floor((size * room) / width));
    context.fillStyle = color;
    context.fillText(text, x, y);
  };
  const room = BOARD.width - BOARD.margin * 2;
  write(title, left, BOARD.y + 62, 29, TEXT, '#47605a', room);
  write(name, left, BOARD.y + 114, 50, DISPLAY, '#17302a', room);
  write(level, left, BOARD.y + 262, 132, DISPLAY, '#17704a', room);
  figures.forEach(([what, value], index) => {
    const column = room / figures.length;
    const x = left + column * index;
    write(value, x, BOARD.y + 358, 54, DISPLAY, '#17302a', column - 16);
    write(what, x, BOARD.y + 394, 26, TEXT, '#47605a', column - 16);
  });
  write(address, left, BOARD.y + 460, 29, TEXT, '#17302a', room);
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('The picture could not be saved'))), 'image/png');
  });
}
