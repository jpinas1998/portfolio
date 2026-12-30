import { defineSong } from '../types';

/** Noon over the panels: D major, wide open, with bells for the light. */
export default defineSong({
  bpm: 120,
  scale: 'd e f# g a b c#',
  gain: 0.68,
  echo: 3,
  instruments: { lead: 'chip', answer: 'bell', comp: 'pad', arp: 'pluck', bass: 'bass' },
  order: 'A B A C',
  sections: {
    A: {
      chords: 'D | A | Bm | G | D | A | G | A',
      lead: `f#5 - a5 - - f#5 e5 d5 | e5 - - c#5 - - a4 - | d5 - f#5 - - d5 c#5 b4 | b4 - d5 - g5 - - -
        | f#5 - a5 - - f#5 e5 d5 | e5 - - a5 - - c#6 - | b5 - a5 g5 - d5 g5 - | a5 - - - . . . .`,
      answer: `. | . . . . . . e6 - | . | . . . . . b5 - d6 | . | . | . | . . . . e6 c#6 a5 e5`,
      bass: '1 - . 1 5 - 8 - | 1 - . 1 5 - 3 5',
      comp: 'x - - - - - - -',
      '+arp': '1 5 8 5 10 5 8 5 12 5 8 5 10 5 8 5',
      drums: `
        kick x.....x.x....... | % | % | x.....x.x.....x.
        clap ....x.......x...
        shaker x.xox.xox.xox.xo
        +hat ..x...x...x...x.
        +kick ....x.......x...
        ++open ..x...x...x...x.
        ++crash X............... | ................ | ................ | ................`,
    },
    B: {
      chords: 'G | A | F#m | Bm | G | A | D | D',
      lead: `b4 - d5 - g5 - f#5 - | e5 - - - c#5 - e5 - | a5 - - f#5 - - c#5 - | d5 - - - f#5 - b5 -
        | b5 - a5 - g5 - d5 - | e5 - g5 - a5 - c#6 - | d6 - - a5 - - f#5 - | d5 - - - . . . .`,
      answer: `. | . . a5 . . . . . | . | . . b4 - . . . . | . | . | . . . . d6 - . . | . . a5 . b5 . d6 .`,
      bass: '1 1 . 1 1 . 5 8',
      comp: 'x - - x - - x -',
      '+arp': '8 . 10 . 12 . 10 . 8 . 10 . 12 . 15 .',
      drums: `
        kick x...x...x...x... | % | % | x...x...x...x.x.
        snare ....x.......x... | % | % | ....x.......x.xx
        hat ..x...x...x...x.
        +shaker xoxoxoxoxoxoxoxo
        +clap ....x.......x...
        ++ride x.x.x.x.x.x.x.x.`,
    },
    C: {
      chords: 'Em | G | D | A | Em | G | A | A',
      lead: `g5 . e5 . b4 . e5 . | g5 . d5 . b4 . d5 . | f#5 . d5 . a4 . d5 . | e5 - - - - - . .
        | g5 . e5 . b4 . e5 . | b5 . g5 . d5 . g5 . | a5 - - b5 - - c#6 - | a5 - - - e5 - . .`,
      answer: `. b5 . . . g5 . . | . b5 . . . g5 . . | . a5 . . . f#5 . . | . . . . . . c#6 e6
        | . b5 . . . g5 . . | . d6 . . . b5 . . | . | . . . . . . c#6 e6`,
      bass: '1 - - - - - - -  | 1 - - - 5 - - -',
      comp: 'x - - - - - - -',
      '+arp': '1 8 5 10 8 12 10 8 1 8 5 10 8 12 10 8',
      drums: `
        shaker x.xox.xox.xox.xo
        kick x...............
        rim ............x... | % | % | ........x.....x.
        +kick ......x.x.......
        +clap ....x.......x...
        ++tom ................ | ................ | ................ | ........x.xx.xxx`,
    },
  },
});
