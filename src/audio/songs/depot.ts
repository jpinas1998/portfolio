import { defineSong } from '../types';

/** The loading dock at work: D dorian, short notes, pistons and iron. */
export default defineSong({
  bpm: 126,
  scale: 'd e f g a b c',
  gain: 0.78,
  echo: 2,
  instruments: { lead: 'square', answer: 'thin', comp: 'stab', arp: 'pluck', bass: 'growl' },
  order: 'A B A C',
  sections: {
    A: {
      chords: 'Dm | G | F | C | Dm | G | C | Dm',
      lead: `d5 . d5 . f5 . d5 a4 | . b4 . d5 . g5 - . | f5 . f5 . a5 . f5 c5 | . e5 . g5 - e5 c5 .
        | d5 . d5 . f5 . d5 a4 | . b4 . d5 . b5 - . | c6 . b5 . g5 . e5 . | d5 - - - . a4 c5 .`,
      answer: `. a5 . . . . . . | d5 . . . . . . g5 | . c6 . . . . . . | . | . a5 . . . . . . | d5 . . . . . . d6
        | . | . . . . d6 . a5 .`,
      bass: '1 . 1 1 . 1 8 . 1 . 1 1 . 5 8 .',
      comp: '. . . . x . . x . . . . x . . .',
      '+arp': '8 5 1 8 5 1 8 5 10 8 5 10 8 5 1 5',
      drums: `
        kick x...x...x...x... | % | % | x...x...x..x..x.
        piston ....x.......x...
        hat ..x...x...x..xx.
        anvil ..........x..... | ......x.........
        +hat x.o.x.o.x.o.x.o.
        +snare ....x.......x..o
        ++anvil x..x..x...x.x...
        ++floortom x.......x.......`,
    },
    B: {
      chords: 'Am | G | F | G | Am | G | F | ~A',
      lead: `e5 - - c5 - - a4 - | d5 - - b4 - - g4 - | c5 - - a4 - - f4 - | g4 - b4 - d5 - g5 -
        | e5 - - a5 - - c6 - | b5 - - g5 - - d5 - | a5 - g5 f5 - - c5 - | e5 - - - ~c#5 - e5 -`,
      answer: `. . . . . . e5 . | . . . . . . d5 . | . . . . . . c5 . | . | . . . . . . e5 . | . . . . . . b4 .
        | . . . . . . a4 . | .`,
      bass: '1 - 1 . 8 - 1 . 1 - 1 . 5 - 8 .',
      comp: 'x - - . x - - . x - . . x . . .',
      '+arp': '1 . 5 8 . 5 10 . 1 . 5 8 . 5 12 .',
      drums: `
        kick x.....x.x.....x.
        snare ....x.......x... | % | % | ....x.......x.xx
        shaker x.x.x.x.x.x.x.x.
        +piston ..x...x...x...x.
        +kick ....x.......x...
        ++anvil ..x..x....x..x..
        ++open ..x...x...x...x.`,
    },
    C: {
      chords: 'Dm | Em | F | G | Dm | Em | F | G',
      lead: `a4 . . a4 . . d5 . | b4 . . b4 . . e5 . | c5 . . c5 . . f5 . | d5 . . d5 . . g5 .
        | a5 . f5 . d5 . f5 . | b5 . g5 . e5 . g5 . | c6 - a5 - f5 - a5 - | b5 - - - g5 - - -`,
      answer: `. . f5 . . f5 . . | . . g5 . . g5 . . | . . a5 . . a5 . . | . . b5 . . b5 . . | . | . | . | . . . . . . d5 b4`,
      bass: '1 . . 1 . . 8 . . 1 . . 1 . 5 .',
      comp: 'x . . x . . x . . x . . x . . .',
      '+arp': '1 5 8 1 5 8 10 5 1 5 8 1 5 8 12 8',
      drums: `
        kick x..x..x..x..x...
        piston ....x.......x...
        anvil ......x.......x.
        +hat x.xxx.xxx.xxx.xx
        +floortom x..x..x..x..x...
        ++snare ....x.......x... | % | % | ....x...x.x.xxxx`,
    },
  },
});
