import { meetEnemy, stepEnemy } from './entities/enemies';
import { bouncePlayer, hurtPlayer, type Player } from './entities/player';
import type { GameEvent } from './events';
import type { Level } from './level/build';
import { REPS } from './score';
import type { Scoreboard } from './scoreboard';

/** Farther than this, nobody would see what an enemy does. */
const NEAR = 420;
const SPRING = { reach: 11, speed: 430 } as const;

interface RoadOptions {
  level: Level;
  player: Player;
  score: Scoreboard;
  emit: (event: GameEvent) => void;
}

/** What is met between two stops: the bugs and their friends, the springs and the mystery crate. */
export class Road {
  /** Seconds of the chapter when the crate was hit. */
  crateHit: number | null = null;
  private readonly options: RoadOptions;

  constructor(options: RoadOptions) {
    this.options = options;
  }

  /** Whoever lives beyond the run `at` waits for its turn, so that every run begins with the player. */
  step(dt: number, at: number): void {
    const { level, player, emit } = this.options;
    for (const spring of level.springs) spring.age += dt;
    for (const enemy of level.enemies) {
      if (!enemy.alive || Math.abs(enemy.x - player.x) > NEAR) continue;
      if (enemy.at > at) enemy.age += dt;
      else {
        const event = stepEnemy(enemy, player, dt);
        if (event) emit({ type: event, x: enemy.x, y: enemy.y });
      }
    }
  }

  /** What the character runs into. */
  meet(): void {
    const { level, player, score, emit } = this.options;
    for (const enemy of level.enemies) {
      const meeting = meetEnemy(player, enemy);
      if (meeting === 'hurt' && hurtPlayer(player, enemy.x)) {
        score.streak = 0;
        emit({ type: 'hurt', x: player.x, y: player.y });
      }
      if (meeting !== 'stomp' || enemy.kind === 'legacy') continue;
      enemy.alive = false;
      bouncePlayer(player, 190);
      score.add(REPS.stomp, enemy.x, enemy.y - 16);
      emit({ type: 'stomp', enemy: enemy.kind, x: enemy.x, y: enemy.y - enemy.h / 2 });
    }
    const spring = player.ground && level.springs.find(({ x }) => Math.abs(player.x - x) < SPRING.reach);
    if (!spring) return;
    spring.age = 0;
    player.jumping = false;
    bouncePlayer(player, SPRING.speed);
    emit({ type: 'spring', x: spring.x, y: 0 });
  }

  openCrate(time: number): void {
    const { level, score, emit } = this.options;
    const { crate } = level;
    if (!crate || this.crateHit !== null) return;
    this.crateHit = time;
    const x = crate.x + crate.w / 2;
    score.add(REPS.secret, x, crate.y);
    emit({ type: 'secret', x, y: crate.y });
  }
}
