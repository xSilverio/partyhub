// TV ana sahne içeriği.
import type { PublicView } from '../engine/views';
import { GAME_NAMES } from '../types';
import { Countdown } from './countdown';
import { FinalStage } from './final';
import { LobbyArt } from './scenes/backdrop';

export function Stage({ view }: { view: PublicView }) {
  const g = view.game;
  const name = (id: string) => view.players.find((p) => p.id === id)?.name ?? '?';

  if (view.final) return <FinalStage final={view.final} />;
  // Ice Breaker'da TV yalnızca kimlerin oynadığını gösterir.
  const ices = view.ices.map((s) => <div class="ice-pair" key={s.id}>🧊 {name(s.a)} & {name(s.b)}</div>);
  if (!g) {
    return (
      <>
      <LobbyArt theme={view.theme} />
      <div class="stage-inner lobby-text">
        <div class="lobby-panel">
        {view.summary ? (
          <>
            <h1>{GAME_NAMES[view.summary.game]} özeti</h1>
            {view.summary.rows.map((r, i) => (
              <div class="summary-row" key={r.id}>
                <span>{i + 1}. {r.name}</span><b>+{r.points}</b>
              </div>
            ))}
          </>
        ) : (
          <>
            <h1>Party Hub</h1>
            <p class="muted">{view.players.length} oyuncu hazır. GM bir oyun seçsin.</p>
          </>
        )}
        {view.notice && <p class="card">{view.notice}</p>}
        {ices.length > 0 && (
          <div class="ice-pairs">
            <p class="muted">Ice Breaker oynayanlar</p>
            {ices}
          </div>
        )}
        </div>
      </div>
      </>
    );
  }

  const duel = view.duels.filter((d) => d.status !== 'done');
  return (
    <div class="stage-inner">
      <div class="muted">{GAME_NAMES[g.id]} · Tur {g.round}</div>
      {g.title && <h1>{g.title}</h1>}
      <Countdown deadline={g.deadline} />
      {g.prompt && <p class="prompt">{g.prompt}</p>}
      {g.choices && (
        <div class="grid">
          {g.choices.map((c) => <div class="card" key={c}>{c}</div>)}
        </div>
      )}
      {g.progress && !g.reveal && <p class="muted">{g.progress.done}/{g.progress.total} cevapladı</p>}
      {g.reveal && (
        <div class={`reveal ${g.id === 'know' && g.phase === 'result' ? 'board' : ''}`}>
          <h2>{g.reveal.title}</h2>
          {g.reveal.lines.map((l, i) => (
            <div key={`${g.round}-${g.phase}-${i}`} class={`card reveal-line ${l.win ? 'win' : ''}`} style={{ animationDelay: `${i * (g.phase === 'result' && g.id === 'know' ? 0.15 : 0.6)}s` }}>
              <b>{l.label}</b>
              <div>{l.names.join(', ') || '—'}</div>
            </div>
          ))}
        </div>
      )}
      {g.alive && <p class="muted">Hayatta: {g.alive.map(name).join(', ')}</p>}
      {ices.length > 0 && <div class="ice-pairs">{ices}</div>}
      {duel.map((d) => <p key={d.id}>⚔️ {name(d.a)} vs {name(d.b)}</p>)}
    </div>
  );
}
