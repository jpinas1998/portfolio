import { defineSong } from '../types';

/**
 * The Malecón at sunset: a son in C. Every bar here is one full 3-2 clave, two bars of a chart.
 * The bass arrives before each chord, the piano plays the guajeo and the trumpets answer the chorus.
 */
export default defineSong({
  bpm: 94,
  scale: 'c d e f g a b',
  gain: 0.76,
  echo: 3,
  instruments: { lead: 'trumpet', answer: 'tres', arp: 'piano', bass: 'upright' },
  order: 'A B C B',
  sections: {
    A: {
      chords: 'Am Dm | G7 C | F Dm | ~E7 Am | Am Dm | G7 C | F G7 | C C',
      lead: `e5 - - e5 - - f5 - - - e5 - d5 - - - | d5 - - d5 - - e5 - - - d5 - c5 - - -
        | c5 - - c5 - - d5 - - - c5 - a4 - - - | b4 - - ~g#4 - - a4 - - - - - . . . .
        | e5 - - e5 - - f5 - - - a5 - f5 - - - | f5 - - d5 - - e5 - - - g5 - e5 - - -
        | f5 - - a5 - - g5 - - - f5 - d5 - - - | c5 - - - - - - - . . . . . . . .`,
      answer: `. | . | . | . . . . . . . . . . c5 . e5 . a5 .
        | . | . | . | . . . . . . . . . . e5 . g5 . c6 .`,
      arp: `. 3 . 5 . 8 . >3 1 . 3 5 . 3 . >5`,
      bass: '- - - 5 - - >1 - - - - 5 - - >1 -',
      drums: `
        clave x..x..x...x.x...
        guiro X.xxX.xxX.xxX.xx
        conga ......xx......xx
        slap ..x.......x.....
        tumba ................ | ...x............
        +shaker xoxoxoxoxoxoxoxo
        +kick x.......x.......
        ++cowbell x...x...x...x...`,
    },
    B: {
      chords: 'C F | G7 F | C F | G7 F | C F | G7 F | C F | G7 F',
      lead: `g4 - - c5 - - c5 - - - a4 - c5 - - - | d5 - - d5 - - c5 - - - a4 - . . . . | . | .
        | g4 - - c5 - - c5 - - - a4 - c5 - - - | d5 - - d5 - - c5 - - - a4 - . . . .
        | . . c6 - g5 - a5 - - - f5 - a5 - - - | b5 - - g5 - - a5 - - - g5 - f5 - - -`,
      answer: `. | . | . . g5 . e5 . f5 . . . a5 . f5 . . . | g5 . . f5 . d5 c5 . . . . . . . . .
        | . | . | . | .`,
      arp: `. g4 . c5 . e5 . c5 a4 . c5 f5 . c5 . d5 | . b4 . d5 . f5 . c5 a4 . c5 f5 . a4 . g4`,
      bass: '- - - 5 - - >1 - - - - 5 - - >1 -',
      drums: `
        clave x..x..x...x.x...
        cowbell x.o.x.oox.o.x.oo
        guiro X.xxX.xxX.xxX.xx
        conga ......xx......xx
        slap ..x.......x.....
        tumba ................ | ...x............
        +shaker xoxoxoxoxoxoxoxo
        +kick x..x....x..x....
        ++snare ............o.xx | ................
        ++tom ................ | ..........x.x.xx`,
    },
    C: {
      chords: 'C F | G7 F | C F | G7 F',
      lead: `. g5 . g5 . e5 . f5 - . a5 . f5 . . . | . g5 . g5 . d5 . f5 - . c5 . a4 . . .
        | . g5 . g5 . e5 . f5 - . a5 . c6 . . . | b5 - - a5 - - g5 - f5 - d5 - c5 . . .`,
      answer: `. e5 . e5 . c5 . c5 . . f5 . c5 . . . | . d5 . d5 . b4 . c5 . . a4 . f4 . . .
        | . e5 . e5 . c5 . c5 . . f5 . a5 . . . | g5 . . f5 . . d5 . c5 . a4 . a4 . . .`,
      arp: `. g4 . c5 . e5 . c5 a4 . c5 f5 . c5 . d5 | . b4 . d5 . f5 . c5 a4 . c5 f5 . a4 . g4`,
      bass: '- - - 5 - - >1 - - - - 5 - - >1 -',
      drums: `
        clave x..x..x...x.x...
        cowbell X.xxX.xxX.xxX.xx
        conga ......xx......xx
        slap ..x.......x.....
        +shaker xoxoxoxoxoxoxoxo
        +kick x..x....x..x....
        ++crash X............... | ................
        ++tom ................ | ..........x.xxxx`,
    },
  },
});
