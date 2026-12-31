// Mahalle Kimin? telefon kartı: ne oluyor, cebimde ne var, hangi yerler benim.
import type { PrivateView, PublicGame, PublicView } from '../../engine/views';
import { ownsStreet, rentOf, STREETS, TILES } from '../../estate';
import { EmojiIcon } from '../scenes/PixelIcon';
import '../estate/estate.css';

export function EstateCard({ g, players, me }: { g: PublicGame; players: PublicView['players']; me?: PrivateView }) {
  const e = g.estate;
  if (!e) return null;
  const seat = e.seats.find((s) => s.id === me?.id);
  const lots = Object.keys(e.lots).map(Number).filter((i) => e.lots[i]!.owner === me?.id);
  const place = seat && 1 + e.seats.filter((s) => s.worth > seat.worth).length;
  const text = g.prompt;
  return (
    <>
      {g.kind && g.phase === 'card' && <div class="gc-mode"><EmojiIcon emoji={g.kind === 'dare' ? '🔥' : '🗣️'} /> {g.kind === 'dare' ? 'Cesaret' : 'Doğruluk'}</div>}
      <div class="gc-kicker">{g.title}{g.phase === 'card' && g.crew?.length ? ` · ${players.find((p) => p.id === g.crew![0])?.name} ile` : ''}</div>
      {text && <p class={`gc-focus ${text.length <= 45 ? 'l' : text.length <= 120 ? 'm' : 's'}`}>{text}</p>}
      {/* Kart açıkken yer karta ve düğmelere kalsın. */}
      {seat && g.phase !== 'card' && (
        <>
          <div class="es-wallet">
            <span><i class="coin" /> {g.phase === 'end' ? seat.worth : seat.cash}</span>
            <span>{g.phase === 'end' ? `${place}. sıradasın` : <><EmojiIcon emoji="🏠" /> {TILES[seat.at]!.name}</>}</span>
          </div>
          {lots.length > 0 && (
            <div class="es-lots">
              {lots.map((i) => (
                <span key={i} style={{ '--street': STREETS[TILES[i]!.street!]!.color }}>
                  {TILES[i]!.name}{'★'.repeat(e.lots[i]!.level)} · kira {rentOf(i, e.lots[i]!.level, ownsStreet(e.lots, me!.id, TILES[i]!.street!))}
                </span>
              ))}
            </div>
          )}
        </>
      )}
    </>
  );
}
