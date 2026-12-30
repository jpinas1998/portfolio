import { describe, expect, it, vi } from 'vitest';
import { Camera } from './camera';
import { Input, type KeyLike } from './input';
import { Particles } from './particles';
import { moveBody, type Body, type Solid } from './physics';
import { computeViewport, tallestScene } from './viewport';

const key = (code: string, extra: Partial<KeyLike> = {}): KeyLike => ({ code, preventDefault: vi.fn(), ...extra });

describe('input', () => {
  it('keeps an action down while any of its keys is down', () => {
    const input = new Input();
    input.keyDown(key('ArrowRight'));
    input.keyDown(key('KeyD'));
    input.keyUp(key('ArrowRight'));
    expect(input.direction).toBe(1);
    input.keyUp(key('KeyD'));
    expect(input.direction).toBe(0);
  });

  it('reports a press for one step only', () => {
    const input = new Input();
    input.keyDown(key('Space'));
    expect(input.wasPressed('jump')).toBe(true);
    input.endStep();
    expect(input.wasPressed('jump')).toBe(false);
    expect(input.isDown('jump')).toBe(true);
  });

  it('releases everything when the window loses focus', () => {
    const input = new Input();
    const target = new EventTarget();
    const detach = input.attach(target);
    input.press('right');
    target.dispatchEvent(new Event('blur'));
    expect(input.direction).toBe(0);
    detach();
  });

  it.each(['button', 'a'])('leaves Enter and Space to a focused %s', (tagName) => {
    const input = new Input();
    input.keyDown(key('Space', { target: { tagName } }));
    input.keyDown(key('Enter', { target: { tagName } }));
    expect(input.isDown('jump') || input.isDown('act')).toBe(false);
    input.keyDown(key('ArrowRight', { target: { tagName } }));
    expect(input.direction).toBe(1);
  });

  it('leaves what moves a text to the text, once it is focused, but not the way on', () => {
    const input = new Input();
    const target = { tagName: 'DIV', closest: (selector: string) => (selector === '[data-reading]' ? {} : null) };
    const events = ['ArrowDown', 'ArrowUp', 'Space', 'ArrowRight'].map((code) => key(code, { target }));
    for (const event of events) input.keyDown(event);
    expect(events.map(({ preventDefault }) => vi.mocked(preventDefault).mock.calls.length)).toEqual([0, 0, 0, 1]);
    expect([input.isDown('down'), input.isDown('jump'), input.direction]).toEqual([false, false, 1]);
  });

  it('counts each finger on the same button, and holds it until the last one leaves', () => {
    const input = new Input();
    input.press('act', 'touch1');
    input.endStep();
    input.press('act', 'touch2');
    expect(input.wasPressed('act')).toBe(true);
    input.release('act', 'touch1');
    expect([input.isDown('act'), input.wasReleased('act')]).toEqual([true, false]);
    input.release('act', 'touch2');
    expect([input.isDown('act'), input.wasReleased('act')]).toEqual([false, true]);
  });

  it('lets everything go with Cmd, because macOS never says what was let go under it', () => {
    const input = new Input();
    input.keyDown(key('ArrowRight'));
    input.keyUp(key('MetaLeft'));
    expect(input.direction).toBe(0);
  });

  it('gives the game nothing while a panel or a text field has the keys', () => {
    const input = new Input();
    input.keyDown(key('KeyD', { target: { tagName: 'INPUT' } }));
    input.enabled = false;
    input.keyDown(key('KeyD'));
    expect(input.direction).toBe(0);
  });

  it('leaves browser shortcuts alone', () => {
    const input = new Input();
    const event = key('KeyD', { metaKey: true });
    input.keyDown(event);
    expect(input.direction).toBe(0);
    expect(event.preventDefault).not.toHaveBeenCalled();
  });
});

describe('physics', () => {
  const body = (extra: Partial<Body> = {}): Body => ({ x: 0, y: 0, w: 12, h: 34, vx: 0, vy: 0, ground: null, bumped: null, ...extra });
  const floor: Solid = { x: -100, y: 0, w: 400, h: 50 };

  it('lands on whatever is under its feet', () => {
    const box: Solid = { x: -20, y: -30, w: 40, h: 30 };
    const falling = body({ y: -32, vy: 300 });
    moveBody(falling, [floor, box], 1 / 60);
    expect(falling).toMatchObject({ y: -30, vy: 0, ground: box });
  });

  it('stops at a wall and notes what its head hits', () => {
    const wall: Solid = { x: 10, y: -20, w: 20, h: 20 };
    const walking = body({ x: 2, vx: 200 });
    moveBody(walking, [floor, wall], 1 / 60);
    expect(walking).toMatchObject({ x: 4, vx: 0 });
    const crate: Solid = { x: -10, y: -60, w: 20, h: 20 };
    const jumping = body({ y: -4, vy: -300 });
    moveBody(jumping, [crate], 1 / 60);
    expect(jumping).toMatchObject({ y: -6, vy: 0, bumped: crate });
  });
});

describe('viewport', () => {
  it.each([
    [1440, 900, 2],
    [1440, 900, 1],
    [1280, 640, 1],
    [844, 390, 3],
    [390, 440, 3],
    [320, 300, 2],
    [320, 300, 1],
    [2560, 1440, 1],
  ])('keeps whole pixels and the character between 10 %% and 20 %% at %ix%i @%i', (width, height, ratio) => {
    const { scale, viewHeight } = computeViewport(width, height, ratio);
    expect(Number.isInteger(scale)).toBe(true);
    expect(34 / viewHeight).toBeGreaterThanOrEqual(0.1);
    expect(34 / viewHeight).toBeLessThanOrEqual(0.2);
  });
});

describe('an upright phone', () => {
  // The controls take 18.5rem, as in `play.css`.
  it.each([
    [320, 568, 2],
    [360, 800, 3],
    [375, 667, 2],
    [375, 812, 3],
    [390, 844, 3],
    [393, 873, 2.75],
    [412, 915, 2.625],
    [414, 896, 2],
    [430, 932, 3],
    [460, 900, 1],
  ])('keeps the character between 10 %% and 20 %% of the scene at %ix%i @%f', (width, height, ratio) => {
    const scene = Math.min(height - 296, width * 1.28, tallestScene(width, ratio));
    const { viewHeight } = computeViewport(width, scene, ratio);
    expect(34 / viewHeight).toBeGreaterThanOrEqual(0.0995);
    expect(34 / viewHeight).toBeLessThanOrEqual(0.2);
  });
});

describe('reduced motion', () => {
  it('creates no particles and never shakes', () => {
    const particles = new Particles(true);
    particles.burst({ x: 0, y: 0, count: 50, colors: ['#fff'] });
    expect(particles.items).toHaveLength(0);
    const camera = new Camera(true);
    camera.shake(1);
    camera.follow(0, 300, 1000, 1 / 120);
    expect([camera.shakeX, camera.shakeY]).toEqual([0, 0]);
  });

  it('does both for everyone else, and particles fade away', () => {
    const particles = new Particles(false);
    particles.burst({ x: 0, y: 0, count: 50, colors: ['#fff'], life: 0.2 });
    expect(particles.items).toHaveLength(50);
    for (let step = 0; step < 60; step += 1) particles.update(1 / 60);
    expect(particles.items).toHaveLength(0);
  });
});
