import { INK } from '../art/grid';
import { drawArrow, drawRing } from '../art/items';
import type { Action } from '../engine/input';
import type { Cue } from '../game/exercises/types';
import type { World } from '../game/world';
import { say, t, type Lang } from '../i18n/text';
import type { Brush } from './brush';

type Of<K extends Cue['kind']> = Extract<Cue, { kind: K }>;

const GOOD = '#3b7';
const AMBER = '#fa0';
const DARK = '#223';
const HEIGHT = 9;
/** Room for the key beside the gauge. */
const CAP = 28;
/** From the floor to the top of all this, in art pixels. */
export const CUE_TOP = 96;
const SHOWING = t('Watch how it is done', 'Mira cómo se hace');
const YOURS = t('Your turn!', '¡Te toca!');

type KeyState = 'done' | 'next' | 'waiting' | 'pressed';

/** The target: green, taller than the rest and with a notch, so it is not only a colour. */
function target(brush: Brush, x: number, y: number, w: number): void {
  brush.rect(x - 1, y - 4, w + 2, HEIGHT + 8, INK);
  brush.rect(x, y - 3, w, HEIGHT + 6, GOOD);
  brush.rect(x, y - 3, w, 2, '#bec');
  brush.rect(x + w / 2 - 1, y - 7, 3, 4, GOOD);
}

/** A mark for each repetition and, under it, the ones that the best time had by now. */
function reps(brush: Brush, x: number, y: number, done: number, total: number, ghost: number): void {
  for (let index = 0; index < total; index += 1) {
    const left = x + (index - total / 2) * 9;
    brush.rect(left, y, 8, 8, INK);
    brush.rect(left + 1, y + 1, 6, 6, index < done ? GOOD : '#567');
    if (index < ghost) {
      brush.rect(left, y + 9, 8, 4, INK);
      brush.rect(left + 1, y + 10, 6, 2, '#d8f3ff');
    }
    if (index < done) {
      brush.rect(left + 2, y + 4, 2, 2, '#fff');
      brush.rect(left + 4, y + 2, 2, 3, '#fff');
    }
  }
}

/** A key to press: the next one is lit and a bit bigger; under a finger, it is all lit and goes down. */
function key(brush: Brush, action: Action, x: number, y: number, state: KeyState, touch: boolean): void {
  const pressed = state === 'pressed';
  const face = pressed ? INK : state === 'done' ? GOOD : state === 'next' ? AMBER : '#8aa';
  const half = state === 'next' || pressed ? 11 : 9;
  const top = y - half + (pressed ? 2 : 0);
  brush.rect(x - half, y - half, half * 2, half * 2 + 2, INK);
  brush.rect(x - half + 1, top + 1, half * 2 - 2, half * 2 - 2, pressed ? '#fd7' : state === 'waiting' ? '#344' : face);
  if (!pressed) brush.rect(x - half + 2, top + 2, half * 2 - 4, half * 2 - 4, DARK);
  const middle = top + half;
  if (action !== 'act') {
    const way = action === 'jump' ? 'up' : action;
    brush.draw(`arrow/${way}/${face}`, () => drawArrow(way, face), x, middle);
  } else if (touch) brush.draw(`ring/${face}`, () => drawRing(face), x, middle);
  else brush.text('E', x, middle + 0.5, { size: Math.round(brush.scale * 11), color: face });
}

/** Under the gauge: first somebody shows how it is done and then, in another colour and blinking, it is for the player to begin. */
function invitation(brush: Brush, middle: number, y: number, lang: Lang, time: number, showing: boolean): CueBox {
  const words = say(showing ? SHOWING : YOURS, lang);
  const size = brush.letters(8, 15, 21);
  const w = brush.measure(words, size) + 14;
  const x = brush.inside(middle - w / 2, w);
  brush.rect(x, y, w, 16, INK);
  brush.rect(x + 1, y + 1, w - 2, 14, showing ? DARK : time % 1 < 0.6 ? AMBER : '#fd7');
  brush.text(words, x + w / 2, y + 8.5, { size, color: showing ? '#fff' : INK });
  return { x, y, w, h: 16 };
}

/** It has to be remembered. */
function unknown(brush: Brush, x: number, y: number, next: boolean): void {
  brush.rect(x - 10, y - 10, 20, 20, INK);
  brush.rect(x - 9, y - 9, 18, 18, next ? AMBER : '#344');
  brush.rect(x - 7, y - 7, 14, 14, DARK);
  brush.text('?', x, y + 1, { size: Math.round(brush.scale * 11), color: next ? AMBER : '#8aa' });
}

/** A count of lamps: the green one is the moment to go. */
function beats(brush: Brush, x: number, y: number, { position, from, to, beats: count = 0 }: Of<'track'>): void {
  const lit = Math.floor((position / from) * count);
  for (let beat = 0; beat <= count; beat += 1) {
    const last = beat === count;
    const half = last ? 9 : 6;
    const at = x + (beat - count / 2) * 18;
    const on = last ? position >= from && position <= to : beat <= lit && position < from;
    brush.rect(at - half - 1, y - half - 1, half * 2 + 2, half * 2 + 2, INK);
    brush.rect(at - half, y - half, half * 2, half * 2, on ? (last ? GOOD : AMBER) : last ? '#253' : '#344');
    if (last) brush.rect(at - half + 2, y - half + 2, half * 2 - 4, 2, on ? '#fff' : '#475');
  }
}

export interface CueBox {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** Two things to choose from, each one with its arrow: side by side or, where they do not fit, one over the other. */
function choices(brush: Brush, middle: number, y: number, { options, wrong }: Of<'choose'>, lang: Lang, time: number, stateOf: (action: Action) => KeyState): CueBox {
  const size = brush.letters(6.4, 15, 20);
  const words = options.map((option) => say(option, lang));
  const wide = Math.max(...words.map((word) => brush.measure(word, size))) + 34;
  const across = wide * 2 + 6;
  // Lying down, the other half of the screen belongs to the project.
  const { viewWidth, viewHeight } = brush.viewport;
  const stacked = across > (viewWidth > viewHeight ? viewWidth * 0.52 : viewWidth - 6);
  const tall = stacked ? 18 : 22;
  const total = stacked ? wide : across;
  const left = brush.inside(middle - total / 2, total) + (wrong ? Math.round(Math.sin(time * 60) * 2) : 0);
  const top = stacked ? y - 14 : y - 6;
  words.forEach((word, index) => {
    const [x, at] = stacked ? [left, top + index * (tall + 3)] : [left + index * (wide + 6), top];
    brush.rect(x, at, wide, tall, INK);
    brush.rect(x + 1, at + 1, wide - 2, tall - 2, wrong ? '#a33' : '#eff');
    const way = index ? 'right' : 'left';
    key(brush, way, index && !stacked ? x + wide - 12 : x + 12, at + tall / 2, stateOf(way), false);
    brush.text(word, x + (index && !stacked ? (wide - 24) / 2 + 1 : (wide + 24) / 2 - 1), at + tall / 2 + 0.5, { size, color: wrong ? '#fff' : INK });
  });
  return { x: left, y: top, w: total, h: stacked ? tall * 2 + 3 : tall };
}

/** A level: the bubble has to stay in the green. */
function balance(brush: Brush, x: number, y: number, w: number, { value, zone }: Of<'balance'>): void {
  const middle = x + w / 2;
  brush.rect(middle - (w / 2) * zone, y - 3, w * zone, HEIGHT + 6, INK);
  brush.rect(middle - (w / 2) * zone + 1, y - 2, w * zone - 2, HEIGHT + 4, GOOD);
  brush.rect(middle, y - 2, 1, HEIGHT + 4, '#bec');
  const at = middle + (value * w) / 2;
  brush.rect(at - 5, y - 5, 10, HEIGHT + 10, INK);
  brush.rect(at - 4, y - 4, 8, HEIGHT + 8, Math.abs(value) <= zone ? '#fff' : AMBER);
}

/** The key of a gauge that is not a key itself: lit when it is its turn, and green when it has to be let go. */
function turnOf({ kind, ...cue }: Cue, time: number): KeyState {
  if (kind === 'stroke') return time % 0.2 < 0.1 ? 'next' : 'waiting';
  if (kind === 'track') {
    const { position, from, to } = cue as Of<'track'>;
    return position >= from && position <= to ? 'next' : 'waiting';
  }
  const { level, from } = cue as Of<'fill'>;
  return level < from ? 'next' : 'done';
}

/** The bar with its target, and what goes along it. */
function gauge(brush: Brush, x: number, y: number, w: number, cue: Of<'track'> | Of<'fill'> | Of<'stroke'> | Of<'balance'>): void {
  brush.rect(x - 2, y - 2, w + 4, HEIGHT + 4, INK);
  brush.rect(x - 1, y - 1, w + 2, HEIGHT + 2, '#eee');
  brush.rect(x, y, w, HEIGHT, DARK);
  if (cue.kind === 'balance') {
    balance(brush, x, y, w, cue);
    return;
  }
  if (cue.kind === 'stroke') {
    brush.rect(x, y, w * Math.min(1, cue.level), HEIGHT, AMBER);
    brush.rect(x, y, w * Math.min(1, cue.level), 2, '#fd7');
    for (let mark = 1; mark < 4; mark += 1) brush.rect(x + (w * mark) / 4, y, 1, HEIGHT, INK);
    return;
  }
  const value = Math.min(1, cue.kind === 'fill' ? cue.level : cue.position);
  if (cue.kind === 'fill') {
    brush.rect(x, y, w * value, HEIGHT, AMBER);
    target(brush, x + w * cue.from, y, w * (cue.to - cue.from));
  } else marks(brush, x, y, w, cue);
  const needle = x + w * value;
  brush.rect(needle - 3, y - 6, 6, HEIGHT + 12, INK);
  brush.rect(needle - 2, y - 5, 4, HEIGHT + 10, value >= cue.from && value <= cue.to ? '#fff' : AMBER);
}

function marks(brush: Brush, x: number, y: number, w: number, { zones, hits }: Of<'track'>): void {
  for (const from of new Set(zones.map(([start]) => start))) {
    const mine = zones.filter((zone) => zone[0] === from);
    const wide = w * (mine[0][1] - from);
    target(brush, x + w * from, y, wide);
    // One light for each press that it takes.
    if (zones.length < 2) continue;
    mine.forEach((zone, index) => {
      const at = x + w * from + (wide * (index + 1)) / (mine.length + 1);
      brush.rect(at - 3, y + 1, 7, 7, INK);
      brush.rect(at - 2, y + 2, 5, 5, zones.indexOf(zone) < hits ? '#fff' : '#253');
    });
  }
}

/**
 * What the workout asks for right now, over the character's head however high it jumps, and within the screen, with the
 * keys that it takes. Before starting, how it is done. Returns the place that it fills.
 */
export function drawCue(brush: Brush, { exercise, training, player, time, waiting, ghost, run }: World, touch: boolean, lang: Lang): CueBox | null {
  const { shown, demo, round } = training;
  if (!round || !exercise || !shown) return null;
  const { cue } = shown;
  const [main] = round.keys;
  const stateOf = (action: Action, state: KeyState = 'next'): KeyState => (demo?.pressed.includes(action) ? 'pressed' : state);
  /** Before the first press, the key that starts it is lit; while somebody shows it, only the one that is down. */
  const first = waiting && !demo;
  const upcoming = demo?.pressed.length ? 'waiting' : 'next';
  const wide = Math.round(Math.min(150, brush.viewport.viewWidth * 0.62));
  const y = Math.min(-88, player.y - 50);
  const left = brush.inside(player.x - wide / 2, wide);
  const middle = left + wide / 2;
  const picking = cue.kind === 'choose' && training.celebrating <= 0 ? choices(brush, middle, y, cue, lang, time, stateOf) : null;
  const under = picking ? picking.y + picking.h + 3 : y + 17;
  let box: CueBox = { x: left, y: y - 6, w: wide, h: 34 };
  if (waiting) {
    const words = invitation(brush, middle, under, lang, time, Boolean(demo));
    box = { x: Math.min(left, words.x), y: y - 6, w: Math.max(wide, words.w), h: words.y + words.h - y + 6 };
  } else reps(brush, middle, under + 3, exercise.done, exercise.total, ghost ? ghost.at(run.time).reps - (training.done - exercise.done) : 0);
  if (picking) {
    const top = Math.min(picking.y, box.y);
    return { x: Math.min(picking.x, box.x), y: top, w: Math.max(picking.w, box.w), h: Math.max(box.y + box.h, picking.y + picking.h) - top };
  }
  if (training.celebrating > 0 || cue.kind === 'choose') return box;

  if (cue.kind === 'moves') {
    cue.moves.forEach((move, index) => {
      const at = middle + (index - (cue.moves.length - 1) / 2) * 23;
      const next = index === cue.entered;
      // Whoever shows it hides nothing, and the key that goes down is the one that has just been counted.
      if (cue.hidden && !demo && index >= cue.entered) unknown(brush, at, y + 5, next);
      else key(brush, move, at, y + 5, index < cue.entered ? (index === cue.entered - 1 ? stateOf(move, 'done') : 'done') : next ? upcoming : 'waiting', touch);
    });
    return box;
  }
  if (cue.kind === 'turns') {
    cue.keys.forEach((action, index) => key(brush, action, middle + (index ? 15 : -15), y + 5, stateOf(action, index === cue.next ? upcoming : 'waiting'), touch));
    return box;
  }
  if (cue.kind === 'balance') {
    gauge(brush, left + CAP, y, wide - CAP * 2, cue);
    const lean = Math.abs(cue.value) < 0.12 ? null : cue.value > 0 ? 'left' : 'right';
    for (const way of ['left', 'right'] as const) {
      key(brush, way, way === 'left' ? left + 11 : left + wide - 11, y + 5, stateOf(way, first || way === lean ? 'next' : 'waiting'), touch);
    }
    return box;
  }
  key(brush, main, left + 11, y + 5, stateOf(main, first ? 'next' : turnOf(cue, time)), touch);
  if (cue.kind === 'track' && cue.beats) beats(brush, middle + CAP / 2, y + 4, cue);
  else gauge(brush, left + CAP, y, wide - CAP, cue);
  return box;
}
