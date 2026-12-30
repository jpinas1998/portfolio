# Adding a chapter

A chapter is one file. From it come its level in the game, its section in the CV, its address, the map, the score and
what search engines read.

## In short

```sh
npm run new:chapter -- open-source --after etreew
```

It creates the file `25-open-source.ts` in `src/content/chapters`, as a draft and with an example in every required field.
The number in the name decides the order in the CV; without `--after` it goes last. In the game, `since` does.

1. Fill it in, in both languages: `t('English', 'Español')`. A plain string is a name that is the same in both.
2. Look at it with `npm run dev`, in the game and in `/cv`.
3. Delete `draft: true` and run `npm test` and `npm run build`. If something is missing, the message says which file and
   which field.

Nothing else has to be touched. Each station becomes a stop with its own movement, and the tests play them all to make
sure that they can be completed in time.

## What each field does

| Field | What it is for |
| --- | --- |
| `id` | The address (`/play/<id>`) and the saved progress. Do not rename it once published |
| `kind` | Its heading in the CV: `skills`, `work` or `education` |
| `name`, `role`, `period`, `summary` | The scoreboard, the map and the CV |
| `since` | When it started, `2024-11` or just `2018`. The game goes from the oldest to today; only `skills` do without it |
| `stations` | The projects. Each one is a stop in the game and an entry in the CV |

And these are optional:

| Field | Without it | Options |
| --- | --- | --- |
| `theme` | A CrossFit box | `src/art/themes/index.ts`. It also decides the music |
| `guide` | Nobody | Who cheers there: a character from `src/art/skins.ts` |
| `wod` | The role | The name of the workout on the whiteboard |
| `inGame: false` | It is in the game | It leaves the chapter only in the CV |

In the chapters of `kind: 'work'`, the game takes the stations from the last to the first, so write the main project first:
it opens the chapter in the CV and closes it in the game.

## Stations

- `summary` is one line of fourteen words at most: each repetition uncovers a few of them. `details` come out when the
  workout is finished, in the CV and in the map.
- `exercise` is its movement, from `src/game/exercises/registry.ts`. Without it, the first one that is free and does not
  use the same kind of control as its neighbours.
- `highlight: true` puts it in the quick course, `/play/quick`: one for each job, and four at most, so that it still takes
  half a minute.
- `exercise: 'boss'` is a fight in four rounds against the last Monolith. It is only used where somebody asks for it, and it
  belongs at the end of the journey: a newer chapter that wants it should take it from the one before.
- `stack` lists technologies from `src/content/skills.ts`. Each one is a plate that goes on the bar when the stop is finished,
  so write only what was really used there. A station without a stack gives a medal instead.
- `wins` are the results worth a glance: figures, scale, awards.
- `org`, `role`, `place` and `period` are for chapters that gather several jobs.
- `prop` is its drawing, from `src/art/props`. Without it, a crate.

## New pieces

| To add | Where |
| --- | --- |
| A technology | One line in `src/content/skills.ts` |
| A drawing for a station | One entry in `src/art/props/work.ts` or `study.ts` |
| A place | One file in `src/art/themes` and one line in its `index.ts`; its song, in `src/audio/songs` |
| A character | One entry in `src/art/skins.ts` |
| A workout | One entry in `src/game/exercises/registry.ts` |
| A workout with rounds | Its rounds, in `src/game/exercises/rounds.ts` |
| Something to meet between two stops | One line in `src/game/level/encounters.ts` |
| An achievement | One entry in `src/game/score.ts` |

Each list is typed: the editor completes the names, and a wrong one does not compile.
