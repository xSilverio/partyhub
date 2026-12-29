import { GAMES } from '../games';
import type { PublicFinal, PublicView } from '../engine/views';
import { Figure, useFigureFit } from './cards/cast';
import { GAME_NAMES } from '../types';

function Table({ rows }: { rows: { name: string; points: number }[] }) {
  return (
    <>
      {rows.map((r) => (
        <div class="summary-row" key={r.name}><span>{r.name}</span><b>{r.points}</b></div>
      ))}
    </>
  );
}

export function FinalStage({ final, players }: { final: PublicFinal; players: PublicView['players'] }) {
  const fitted = useFigureFit(final);
  const figure = (name: string, size: number) => {
    const p = players.find((x) => x.name === name);
    return p && <Figure key={p.id} code={p.avatar} pose="happy" size={size} />;
  };
  const time = (at: number) => new Date(at).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });
  if (final.step === 0) {
    return (
      <div class="stage-inner" ref={fitted}>
        <h1>Özet</h1>
        <div class="grid final-tables">
          {final.breakdowns.map((b) => (
            <div class="card" key={b.game}><b>{GAME_NAMES[b.game]}</b><Table rows={b.rows} /></div>
          ))}
        </div>
        {!final.breakdowns.length && <p class="muted">Grup oyunlarında puan çıkmadı.</p>}
      </div>
    );
  }
  if (final.step === 1) {
    return (
      <div class="stage-inner" ref={fitted}>
        <h1>{GAMES.duel.icon} {GAMES.duel.short}</h1>
        {final.duels.length ? <Table rows={final.duels} /> : <p class="muted">{GAMES.duel.short} puanı yok.</p>}
      </div>
    );
  }
  if (final.step === 3) {
    return (
      <div class="stage-inner" ref={fitted}>
        <h1>🎖️ Gece Ödülleri</h1>
        <div class="reveal">
          {final.awards.map((a, i) => (
            <div key={a.title} class="card reveal-line" style={{ animationDelay: `${i * 0.5}s` }}>
              <div class="medal">{a.icon}</div>
              <b>{a.title}</b>
              {a.names.length <= 4 && <div class="faces">{a.names.map((n) => figure(n, 0.7))}</div>}
              <div>{a.names.join(', ')}</div>
              <div class="muted">{a.detail}</div>
            </div>
          ))}
        </div>
        {!final.awards.length && <p class="muted">Bu gece ödül çıkmadı.</p>}
      </div>
    );
  }
  if (final.step === 2) {
    return (
      <div class="stage-inner" key="story">
        <h1>Gecenin Hikâyesi</h1>
        <p class="muted">{final.ai ? '✨ Öne çıkanları Gemini işaretledi' : '⭐ Öne çıkanlar'}</p>
        <ol class="timeline">
          {final.timeline.map((e, i) => (
            <li key={i} class={e.highlight ? 'hl' : ''}>
              <span class="muted">{time(e.at)}</span> {e.highlight && (final.ai ? '✨ ' : '⭐ ')}{e.text}
            </li>
          ))}
        </ol>
      </div>
    );
  }
  const [first, second, third] = final.podium;
  return (
    <div class="stage-inner" ref={fitted}>
      <h1>🏆 Podyum</h1>
      <div class="podium">
        {([[second, 2], [first, 1], [third, 3]] as const).map(
          ([p, rank]) =>
            p && (
              <div class={`step rank${rank}`} key={rank}>
                {figure(p.name, rank === 1 ? 1.5 : 1.15)}
                <div class="medal">{['🥇', '🥈', '🥉'][rank - 1]}</div>
                <b>{p.name}</b>
                <div>{p.score}</div>
              </div>
            ),
        )}
      </div>
    </div>
  );
}
