// Testler için motor sürücüsü.
import { createEngine } from '../src/engine/engine';
import { EXTENSIONS, MODULES } from '../src/engine/games';
import { levelsOf } from '../src/engine/helpers';
import { newState, type Ctx } from '../src/engine/state';
import { levelMultiplier } from '../src/score';
import type { Difficulty } from '../src/types';

/** `lobby` verilmezse parti GM tarafından başlatılmış olur. */
export function party(names: string[], { lobby = false } = {}) {
  const engine = createEngine(MODULES, EXTENSIONS);
  const state = newState('TEST');
  let now = Date.now();
  let n = 0;
  // Testlerde soru çarpanı seçili seviyeden gelir.
  const ctx = (): Ctx => ({
    state,
    now,
    rng: () => self.roll,
    draw: async (game, kind, levels = levelsOf(state)) => (self.drawn.push(levels), { text: `${game}:${kind ?? ''}:${n++}`, source: 'json', x: levelMultiplier(levels), partner: kind === 'dare' && self.partnerDares }),
  });
  const send = (playerId: string, type: string, value?: string) =>
    engine.apply(ctx(), { id: `${n++}`, playerId, type, payload: { value, name: value }, at: now });
  const ready = (async () => {
    for (const name of names) {
      now += 1;
      await send(name, 'join', name);
    }
    if (!lobby) await send(names[0]!, 'start_party');
  })();
  const self = {
    /** Her soru çekilişinde istenen seviyeler. */
    drawn: [] as Difficulty[][],
    /** Cesaret görevleri ikinci oyuncu istesin. */
    partnerDares: false,
    /** ctx.rng'nin döndürdüğü değer. */
    roll: 0,
    state,
    engine,
    send,
    ready,
    views: () => engine.views(state, Object.fromEntries(names.map((x) => [x, 0]))),
    async advance(ms: number) {
      now += ms;
      await engine.tick(ctx());
    },
  };
  return self;
}
