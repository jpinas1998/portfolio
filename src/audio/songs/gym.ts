import { defineSong } from '../types';

/** The box in the morning: A minor, straight ahead, with a hook that climbs. */
export default defineSong({
  bpm: 138,
  scale: 'a b c d e f g',
  gain: 0.66,
  echo: 3,
  instruments: { lead: 'chip', answer: 'square', comp: 'stab', arp: 'thin', bass: 'bass' },
  order: 'A B A C',
  sections: {
    A: {
      chords: 'Am | F | C | G | Am | F | G | Am',
      lead: `a4 a4 . c5 - d5 e5 - | f5 - e5 c5 - a4 c5 - | g4 g4 . c5 - d5 e5 - | d5 - - b4 - g4 . .
        | a4 a4 . c5 - d5 e5 - | f5 - e5 f5 - a5 c6 - | b5 - a5 g5 - d5 g5 - | a5 - - - . . . .`,
      answer: `. | . | . | . . . . . . . . . . . . g4 a4 b4 d5
        | . | . | . | . . . . . . e5 . c5 . e5 . d5 c5 b4 g4`,
      bass: '1 1 8 1 1 8 1 5',
      comp: '. . x - . . x . . . x - . x . .',
      '+arp': '1 5 8 10 12 10 8 5 1 5 8 10 12 10 8 5',
      drums: `
        kick x...x...x...x... | % | % | x...x...x..xx.x.
        snare ....x.......x... | % | % | ....x.......x.ox
        hat ..x...x...x...x.
        +hat x.o.x.o.x.o.x.o.
        +clap ....x.......x...
        ++crash X............... | ................ | ................ | ................
        ++tom ................ | ................ | ................ | ........x.x.xx..`,
    },
    B: {
      chords: 'F | G | Em | Am | F | G | C | ~E',
      lead: `c5 - - - a4 - c5 - | d5 - - - b4 - d5 - | e5 - - d5 - - b4 - | c5 - b4 a4 - - . .
        | c5 - - - f5 - e5 - | d5 - - - g5 - f5 - | e5 - g5 - c6 - g5 - | b5 - - ~g#5 - - e5 -`,
      answer: `. . . . f4 - . . | . . . . g4 - . . | . . . . . . g4 - | . . . . e5 d5 c5 b4
        | . . . . a4 - . . | . . . . b4 - . . | . . . . e5 - . . | .`,
      bass: '1 - . 1 5 - 8 -',
      comp: 'x - - - - - . . x - - - - - . .',
      '+arp': '8 . 5 8 . 5 8 . 10 . 8 10 . 8 5 .',
      drums: `
        kick x.......x.x..... | % | % | x.......x.x...x.
        snare ....x.......x... | % | % | ....x.......xoxx
        hat x...x...x...x...
        +shaker xoxoxoxoxoxoxoxo
        +clap ....x.......x...
        ++kick ....x.......x...
        ++ride x.x.x.x.x.x.x.x.`,
    },
    C: {
      chords: 'Am | Am | F | G | Am | Am | F | ~E',
      lead: `a4 . a4 c5 . a4 d5 . | . . . . e5 d5 c5 d5 | f4 . f4 a4 . f4 c5 . | . . . . d5 c5 b4 g4
        | a4 . a4 c5 . a4 d5 . | . . e5 - g5 - e5 - | a5 - g5 f5 - e5 c5 - | b4 - - - ~g#4 - b4 -`,
      answer: `. | a5 . g5 . . . . . | . | g5 . d5 . . . . . | . | . | . | .`,
      bass: '1 . 1 1 . 1 8 . | 1 . 1 1 . 5 8 .',
      comp: '. . . . x - . . . . . . x - . .',
      '+arp': '1 1 8 1 1 8 1 10 1 1 8 1 12 10 8 5',
      drums: `
        kick x..x..x.x..x..x. | % | % | x..x..x.x.x.x.x.
        rim ....x.......x...
        +hat x.x.x.x.x.x.x.x.
        +snare ....x.......x..o
        ++tom ..............xx | ................ | ................ | ..........x.xx..
        ++open ..x...x...x...x.`,
    },
  },
});
