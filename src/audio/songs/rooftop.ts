import { defineSong } from '../types';

/** The city at night after training: C major sevenths, lazy off-beats. */
export default defineSong({
  bpm: 84,
  scale: 'c d e f g a b',
  swing: 0.5,
  gain: 0.69,
  echo: 6,
  instruments: { lead: 'flute', answer: 'bell', comp: 'keys', arp: 'pluck', bass: 'upright' },
  order: 'A B A C',
  sections: {
    A: {
      chords: 'Fmaj7 | Em7 | Dm7 | Cmaj7 | Fmaj7 | Em7 | Am7 | Am7',
      lead: `. . a4 c5 - e5 - - | d5 - b4 - - - . . | . . f4 a4 - c5 - - | b4 - g4 - - - . .
        | . . a4 c5 - e5 - g5 | - - e5 - d5 - b4 - | c5 - - a4 - - g4 - | a4 - - - - - . .`,
      answer: `. | . . . . . . g5 b5 | . | . . . . . . e5 g5 | . | . | . | . . . . e5 g5 c6 -`,
      bass: '1 - - 1 - - 5 - | 1 - - - . 5 8 -',
      comp: 'x - - - - . x - | . . x - - - - .',
      '+arp': '1 5 8 10 12 10 8 5 1 5 8 10 12 10 8 5',
      drums: `
        kick x......x..x.....
        rim ....x.......x...
        hat x.o.x.o.x.o.x.oo
        +shaker oxoxoxoxoxoxoxox
        +snare ....x.......x..o
        ++open ......x.......x.`,
    },
    B: {
      chords: 'Dm7 | G7 | Cmaj7 | Am7 | Dm7 | G7 | Cmaj7 | ~E7',
      lead: `f5 - - e5 - d5 - c5 | - - b4 - d5 - - - | e5 - - d5 - b4 - g4 | - - a4 - c5 - - -
        | f5 - - e5 - d5 - f5 | - - g5 - b5 - - - | g5 - - e5 - - - - | b4 - - ~g#4 - - . .`,
      answer: `. | . . . . . . g5 f5 | . | . . . . . . e5 c5 | . | . | . . . . . . b5 g5 | . . . . . . e5 b5`,
      bass: '1 - - 5 - - 8 - | 1 - - 5 - 3 - -',
      comp: '. . x - - - x -',
      '+arp': '8 . 5 . 10 . 5 . 12 . 5 . 10 . 5 .',
      drums: `
        kick x.....x...x.....
        rim ....x.......x...
        hat x.o.x.o.x.o.x.o.
        +shaker oxoxoxoxoxoxoxox
        +clap ....x.......x...
        ++ride x...x..xx...x..x`,
    },
    C: {
      chords: 'Fmaj7 | G7 | Em7 | Am7 | Dm7 | Em7 | Fmaj7 | G7',
      lead: `c5 - - - a4 - c5 - | d5 - - - b4 - d5 - | e5 - g5 - - - e5 - | c5 - - - - - . .
        | . a4 c5 d5 - f5 - - | e5 - - b4 - - - - | c5 - e5 - a5 - - - | g5 - - f5 - - d5 -`,
      answer: `. . e5 . . . . . | . . f5 . . . . . | . . . . b5 . . . | . . e5 . g5 . a5 -
        | . | . . . . g5 . b5 . | . | .`,
      bass: '1 - - - - - 5 - | 1 - - 1 - - 3 5',
      comp: 'x - - - - - - -',
      '+arp': '1 8 5 10 8 12 10 8 1 8 5 10 8 12 10 8',
      drums: `
        kick x.........x.....
        rim ............x... | ....x.......x...
        shaker o.x.o.x.o.x.o.x.
        +hat x.o.x.o.x.o.x.oo
        +kick ......x.........
        ++tom ................ | ............x.xx`,
    },
  },
});
