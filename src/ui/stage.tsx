// TV ana sahne içeriği.
import { useEffect, useState } from 'preact/hooks';
import type { PublicView } from '../engine/views';
import { GAME_NAMES } from '../types';
import { Avatar } from './avatar';
import { Countdown } from './countdown';
import { FinalStage } from './final';
import { HowTo } from './how';
import { Penalties } from './penalties';
import { DuelLines } from './duel-lines';

export interface Join {
  qr: string;
  url: string;
  local: boolean;
}

/** Oyun özetinin ekranda kaldığı süre. */
export const SUMMARY_MS = 20000;

/** `join` verilirse lobide karekod ortada büyük gösterilir. */
export function Stage({ view, join }: { view: PublicView; join?: Join }) {
  const g = view.game;
  const name = (id: string) => view.players.find((p) => p.id === id)?.name ?? '?';

  const [expired, setExpired] = useState(0);
  const seq = view.summary?.seq ?? 0;
  useEffect(() => {
    if (!seq) return;
    const timer = setTimeout(() => setExpired(seq), SUMMARY_MS);
    return () => clearTimeout(timer);
  }, [seq]);
  const summary = view.summary && view.summary.seq !== expired ? view.summary : null;
  if (view.final) return <FinalStage final={view.final} />;
  // Ice Breaker'da TV yalnızca kimlerin oynadığını gösterir.
  const ices = view.ices.filter((s) => !s.pending).map((s) => <div class="ice-pair" key={s.id}>🧊 {name(s.a)} & {name(s.b)}</div>);
  if (!g) {
    return (
      <div class="stage-inner lobby-text">
        <div class="lobby-panel">
        {join ? (
          <>
            <h1>Party Hub</h1>
            <p class="muted">Katılmak için karekodu okut · Oda kodu</p>
            <div class="code">{view.code}</div>
            {join.qr && <img class="qr hero-qr" src={join.qr} alt="Katılım QR kodu" />}
            <p><a class="muted link" href={join.url} target="_blank">Katılım bağlantısı</a></p>
            {join.local && <p class="muted">Yerel mod: telefonlar yalnızca bu tarayıcıdaki sekmeler.</p>}
            <p class="muted">
              {view.players.length ? `${view.players.filter((p) => p.avatar).length}/${view.players.length} oyuncu hazır. GM başlatınca başlıyoruz.` : 'İlk katılan GM olur.'}
            </p>
          </>
        ) : summary ? (
          <>
            <h1>{GAME_NAMES[summary.game]} özeti</h1>
            {summary.rows.map((r, i) => (
              <div class="summary-row" key={r.id}>
                <span>{i + 1}. {r.name}</span><b>+{r.points}</b>
              </div>
            ))}
          </>
        ) : (
          <>
            <h1>Party Hub</h1>
            <p class="muted">{view.players.length} oyuncu hazır. GM bir oyun seçsin.</p>
            <div class="roster">
              {view.players.filter((p) => p.avatar).map((p) => (
                <figure key={p.id}><Avatar code={p.avatar} size={view.players.length > 8 ? 1 : 2} /><figcaption>{p.name}</figcaption></figure>
              ))}
            </div>
          </>
        )}
        {view.notice && <p class="card">{view.notice}</p>}
        <Penalties list={view.penalties} />
        {(ices.length > 0 || view.duels.some((d) => d.status === 'picking')) && <p class="muted active-games">Süren oyunlar</p>}
        <div class="active-games">
          <DuelLines view={view} />
          {ices.length > 0 && <div class="ice-pairs">{ices}</div>}
        </div>
        </div>
      </div>
    );
  }

  return (
    <div class="stage-inner">
      <div class="muted">{GAME_NAMES[g.id]} · Tur {g.round}</div>
      {g.title && <h1>{g.title}</h1>}
      <Countdown {...g} />
      {g.round === 1 && !['play', 'reveal', 'result', 'check'].includes(g.phase) && (g.id !== 'vampire' || g.phase === 'roles') && <HowTo game={g.id} open />}
      {g.prompt && <p class="prompt">{g.prompt}</p>}
      {g.prompt && g.x !== undefined && <p class="muted">Puan ×{g.x}</p>}
      {g.choices && (
        <div class="grid">
          {g.choices.map((c) => <div class="card" key={c}>{c}</div>)}
        </div>
      )}
      {g.id === 'lookalike' && (
        <div class="roster">
          {view.players.filter((p) => p.avatar).map((p) => {
            const win = g.reveal?.lines.some((l) => l.win && l.label.startsWith(`${p.name} ·`));
            return (
              <figure key={p.id} class={win ? 'win' : ''}><Avatar code={p.avatar} size={view.players.length > 8 ? 1.3 : view.players.length > 4 ? 1.7 : 2.5} mood={win ? 'happy' : 'idle'} /><figcaption>{p.name}</figcaption></figure>
            );
          })}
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
      <Penalties list={view.penalties} />
      {g.alive && <p class="muted">Hayatta: {g.alive.map(name).join(', ')}</p>}
      {ices.length > 0 && <div class="ice-pairs">{ices}</div>}
      <DuelLines view={view} />
    </div>
  );
}
