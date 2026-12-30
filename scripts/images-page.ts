// Runs inside the browser that `images.mjs` opens: draws one frame of the home scene, with the bar overhead.
import '@fontsource-variable/pixelify-sans';
import '@fontsource-variable/atkinson-hyperlegible-next';
import '../src/styles/base.css';
import { profile } from '../src/content/profile';
import { Camera } from '../src/engine/camera';
import { Particles } from '../src/engine/particles';
import { liftingWorld, SHOWN } from '../src/game/showcase';
import { SceneRenderer } from '../src/render/scene';

const query = new URLSearchParams(location.search);
const focus = Number(query.get('focus') ?? 0.72);

await document.fonts.load('600 40px "Pixelify Sans Variable"');
await document.fonts.load('20px "Atkinson Hyperlegible Next Variable"');

const world = liftingWorld();
const canvas = document.querySelector('canvas') as HTMLCanvasElement;
const renderer = new SceneRenderer(canvas, true);
const { viewWidth } = renderer.resize(innerWidth, innerHeight, 1);
const camera = new Camera(true);
camera.x = world.spot.x - viewWidth * focus;
camera.previousX = camera.x;
renderer.draw({ world, camera, particles: new Particles(true), skin: 'joaquin', lang: 'en', skills: SHOWN, quiet: true }, 1);

if (query.has('card')) {
  const board = document.createElement('div');
  board.className = 'board';
  const name = document.createElement('h1');
  name.textContent = profile.name;
  const title = document.createElement('p');
  title.textContent = profile.title.en;
  board.append(name, title);
  document.body.append(board);
}
document.body.dataset.ready = 'true';
