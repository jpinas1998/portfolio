import { defineSong } from '../types';

/** Dawn among the trees: G major, unhurried, a flute and bells far away. */
export default defineSong({
  bpm: 92,
  scale: 'g a b c d e f#',
  gain: 0.77,
  echo: 6,
  instruments: { lead: 'flute', answer: 'bell', comp: 'pad', arp: 'pluck', bass: 'upright' },
  order: 'A B A C',
  sections: {
    A: {
      chords: 'G | Em | C | D | G | Em | Am | D',
      lead: `d5 - - b4 - - g4 a4 | b4 - - - e5 - - - | e5 - - d5 - - c5 b4 | a4 - - - - - . .
        | d5 - - b4 - - d5 e5 | g5 - - - e5 - - - | c5 - e5 - d5 - c5 - | d5 - - - - - . .`,
      answer: `. | . . . . . . b5 g5 | . | . . f#5 . a5 . d6 - | . | . . . . . . b5 g5 | . | . . f#5 . a5 . f#5 .`,
      bass: '1 - - - - - 5 - | 1 - - - 5 - - -',
      comp: 'x - - - - - - -',
      '+arp': '1 5 8 10 12 10 8 5',
      drums: `
        shaker x...o...x...o...
        rim ............o...
        +kick x.....x...x.....
        +shaker ..o...o...o...o.
        ++conga ......x.......xx
        ++tumba x..x............`,
    },
    B: {
      chords: 'C | G | Am | Em | C | G | D | G',
      lead: `g5 - e5 - c5 - e5 - | d5 - - - b4 - - - | c5 - e5 - a5 - g5 - | e5 - - - - - . .
        | g5 - e5 - c5 - e5 - | d5 - g5 - b5 - - - | a5 - - f#5 - - d5 - | g5 - - - - - . .`,
      answer: `. | . . b5 . d6 . . . | . | . . g5 . b5 . e6 - | . | . | . | . . d5 . g5 . b5 .`,
      bass: '1 - - 5 - - 8 -',
      comp: 'x - - - x - - -',
      '+arp': '8 5 10 5 12 5 10 5 8 5 10 5 12 5 10 5',
      drums: `
        shaker x.o.x.o.x.o.x.o.
        kick x.........x.....
        rim ....o.......x...
        +conga ......x.......xx
        +tumba ...x............
        ++hat ..x...x...x...x.`,
    },
    C: {
      chords: 'Em | C | G | D | Em | C | D | D',
      lead: `. . e5 - g5 - - - | . . e5 - c5 - - - | . . d5 - g5 - - - | a5 - - f#5 - - - -
        | . . e5 - g5 - b5 - | c6 - - g5 - - e5 - | f#5 - - - a5 - - - | d5 - - - - - . .`,
      answer: `b5 . . . . . . g5 | c6 . . . . . . g5 | b5 . . . . . . d6 | . . . . . . d6 a5
        | b5 . . . . . . . | . | . | . . f#5 . a5 . c6 .`,
      bass: '1 - - - - - - -',
      comp: 'x - - - - - - -',
      '+arp': '1 . 5 . 8 . 10 . 12 . 10 . 8 . 5 .',
      drums: `
        shaker o...o...o...o...
        +kick x.......x.......
        +rim ....o.......x..o
        ++conga ..x...xx..x...xx
        ++tumba x.......x.......`,
    },
  },
});
