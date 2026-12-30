# Architecture

A static site with a game inside. The content is data, the game knows nothing about whose career it is, and the CV works
without JavaScript.

## Layers

| Folder | What it does |
| --- | --- |
| `src/engine` | Loop, input, physics, camera, particles. It would work for any other game |
| `src/content` | The career: chapters, skills and profile. Types and `validate.ts` say what a chapter needs |
| `src/game` | Rules: the circuit, enemies, workouts, score, saved progress. It draws nothing |
| `src/art` | Characters, objects and places, as code that paints pixels |
| `src/render` | Puts the world on the canvas |
| `src/audio` | Songs, effects and mixer, made on the spot with WebAudio |
| `src/ui` | React: home, CV, scoreboard and panels |

`src/engine` imports from nobody, `src/game` never names a chapter, and only `src/ui` knows React. The content picks places,
drawings, characters and workouts from their lists (`art/themes`, `PROPS`, `SKINS`, `EXERCISES`) by name, and TypeScript
checks the names.

## The game

- Physics runs at a fixed 120 steps per second and the picture is interpolated, so it plays the same on any screen.
- One world unit is one pixel of the drawings. The floor is at `y = 0` and up is negative.
- `buildCircuit` puts the stations in order, one stop each, and gives every stop a movement that nobody else uses. `Course`
  goes through them: which one is next, what is saved and when it is over.
- `World` is one chapter being played: `step(dt, input)` moves it and it tells what happens with events. `Game` listens to
  them and adds sound, particles, progress and achievements.
- A stop has four phases: `run` to get there, `train` until the last repetition, `read` for as long as the player wants and
  `leave` on the way to the next one.
- A movement can have several rounds (`exercises/rounds.ts`), each one with the controls of another movement. The last
  Monolith is one of those: `Training` goes through the rounds and `entities/boss.ts` keeps where it is and what is left of it.
- There are two courses, the whole circuit and the quick one (`/play/quick`), with the stations marked as `highlight`. They
  share the rules and each one has its own stops, clock and best time in the save (`SaveFile.race`).
- The best time keeps where the character was every tenth of a second and when it did each repetition. `Ghost` turns that
  into what is seen beside the player. It never touches the rules: with it or without it, everything goes the same.
- An exercise only knows about time and keys, and describes what it asks for with a `cue`. The gauge on screen, the
  character at home, the simulated players and the demonstration before each workout (`exercises/demo.ts`) all read it.
- React does not take part in each frame. `Game` publishes a small state in a store and the scoreboard reads it from there.
- `level/build.ts` makes the scenery from the stops of the chapter, always the same one for the same data. What is met on the
  way to each stop comes from `level/encounters.ts`, a list with one line per run, and `road.ts` makes it happen.
- Two songs never sound at different speeds: the sequencer has a single count, and on a change of chapter the drums stay while
  the tune gives way and the speed slides from one song to the other.

## The site

- `npm run build` writes `/`, `/es`, `/cv`, `/es/cv` and the 404 as complete pages. `/play` starts from the home page.
- The result can be shared as a picture: `render/result.ts` draws it in the browser with the scene of the home page.
- The game, the panels and the sound are downloaded only when needed. The places and songs of the other chapters arrive with
  the game already moving, so one more chapter does not make it start later.
- `scripts/check-size.mjs` stops the build if the first load goes over 80 KB, what it takes to start playing over 60 KB, or any part that comes later over 8 KB, gzipped.
- The CV opens on top of the game, which waits exactly as it was. Panels take a step in the history: "back" closes them.
- The phone number is not in any page or in the data for search engines: it is put together when somebody asks for it.
- Progress lives in `localStorage`, versioned. A broken save starts again instead of failing.

## Tests

- `npm test`: the rules, the songs and the content. Two simulated players complete the circuit: one never fails, and the
  other reads slowly and gets every workout wrong once. The clock has to like both.
- `npm run test:e2e`: the built site in a real browser, in six sizes, with accessibility and sound. `e2e/pilot.ts` plays
  with the real keys, looking only at what the gauge says.
- `npm run images`: draws again the still home scene and the picture for shared links, with the code of the game.
- `?debug` in the address publishes what the browser tests need to see in `window.backendWod`.
