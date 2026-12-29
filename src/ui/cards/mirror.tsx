// Tıpkısının Aynısı'nın TV sahnesi: oylanan yüzler aynada; ikili kapışmada karşı karşıya.
import { lookOf } from '../../avatar';
import type { PublicGame, PublicView } from '../../engine/views';
import { Bust } from '../avatar';
import { castOf } from './cast-roles';

export function Mirror({ g, players }: { g: PublicGame; players: PublicView['players'] }) {
  const lead = castOf(g, players).lead;
  if (g.reveal && !lead.length) return null;
  const codeOf = (p: { id: string; avatar?: string }) => g.looks?.[p.id] ?? p.avatar;
  const shown = (g.reveal ? lead : (g.rivals ?? []).flatMap((id) => players.find((p) => p.id === id) ?? [])).filter((p) => lookOf(codeOf(p)));
  const duel = shown.length === 2;
  const won = (id: string) => g.reveal && lead.some((a) => a.id === id && a.pose === 'happy');
  const champion = g.reveal && g.steps?.at === g.steps!.names.length - 1;
  const size = duel ? (champion ? 4 : 5) : shown.length > 8 ? 2 : shown.length > 4 ? 2.5 : 4;
  return (
    <div class={`mirror ${duel ? 'versus' : ''} ${shown.length > 4 ? 'many' : ''}`}>
      {shown.map((p) => (
        <figure key={p.id} class={g.reveal ? (won(p.id) ? 'won' : 'lost') : ''}>
          <span class="mirror-glass"><Bust code={codeOf(p)} size={size} mood={g.reveal ? (won(p.id) ? 'happy' : 'shock') : 'idle'} /></span>
          <figcaption>{won(p.id) && champion ? '🏆 ' : ''}{p.name}</figcaption>
        </figure>
      ))}
      {duel && !g.reveal && <b class="mirror-vs">VS</b>}
    </div>
  );
}
