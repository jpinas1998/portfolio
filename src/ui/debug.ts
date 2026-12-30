import type { Game } from '../game/game';

/** With `?debug` in the address, the browser tests can look at the game. Nothing here changes it. */
export function exposeDebug(game: Game): void {
  const state = () => {
    const { world, camera, stage, particles, audio, store, course } = game;
    const { player, level, spot, exercise } = world;
    const { renderer } = stage;
    const place = (x: number, y: number) => renderer.toScreen(x, y, camera);
    const box = (x: number, y: number, w: number, h: number) => {
      const from = place(x - w / 2, y - h);
      const to = place(x + w / 2, y);
      return { x: from.x, y: from.y, width: to.x - from.x, height: to.y - from.y };
    };
    const { cue: gauge } = renderer;
    return {
      ...store.get(),
      chapter: level.chapter.id,
      width: level.width,
      player: {
        x: player.x,
        y: player.y,
        vx: player.vx,
        facing: player.facing,
        grounded: player.ground !== null,
        screen: box(player.x, player.y, player.w, player.h),
      },
      spot: { x: spot.x, from: spot.from },
      exercise: world.training.id ?? spot.stop.exercise,
      stops: course.stops.map(({ key, exercise: id }) => ({ key, exercise: id })),
      cue: exercise?.cue ?? null,
      demo: world.training.demo?.pressed ?? null,
      gauge: gauge && box(gauge.x + gauge.w / 2, gauge.y + gauge.h, gauge.w, gauge.h),
      celebrating: world.training.celebrating > 0,
      coming: course.coming?.world.level.chapter.id ?? null,
      swarm: world.swarm?.left ?? 0,
      boss: world.boss && { left: world.boss.left, total: world.boss.total, screen: box(spot.x + world.boss.place, 0, 112, 128) },
      ghost: world.ghost?.at(world.run.time) ?? null,
      quick: game.quick,
      enemies: level.enemies.filter(({ alive }) => alive).map(({ kind, x }) => ({ kind, x })),
      camera: { x: camera.x, shakeX: camera.shakeX },
      particles: particles.items.length,
      viewport: { ...renderer.viewport },
      time: world.run.time,
      audio: audio.debug(),
    };
  };
  Object.assign(window, { backendWod: { state } });
}
