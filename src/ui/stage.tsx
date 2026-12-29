// TV ana sahne içeriği.
import { useEffect, useState } from 'preact/hooks';
import type { PublicView } from '../engine/views';
import { infoOf } from '../games';
import { Avatar } from './avatar';
import { GameCard } from './cards/body';
import { Figure, Mini, RevealNames, useFigureFit } from './cards/cast';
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

  const [expired, setExpired] = useState(0);
  const seq = view.summary?.seq ?? 0;
  useEffect(() => {
    if (!seq) return;
    const timer = setTimeout(() => setExpired(seq), SUMMARY_MS);
    return () => clearTimeout(timer);
  }, [seq]);
  const fitted = useFigureFit(view);
  const summary = view.summary && view.summary.seq !== expired ? view.summary : null;
  if (view.final) return <FinalStage final={view.final} players={view.players} />;
  // Ice Breaker'da TV yalnızca kimlerin oynadığını gösterir.
  const ices = view.ices.filter((s) => !s.pending).map((s) => <div class="ice-pair" key={s.id}>🧊 <Mini id={s.a} players={view.players} /> & <Mini id={s.b} players={view.players} /></div>);
  if (!g) {
    return (
      <div class="stage-inner lobby-text" ref={fitted}>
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
            <h1>{infoOf(summary.game, summary.mode).name} özeti</h1>
            <div class="summary-scene">
              {(summary.rows[0]?.points ?? 0) > 0 && (
                <figure class="cast-one main">
                  <Figure code={view.players.find((p) => p.id === summary.rows[0]!.id)?.avatar} pose="happy" size={1.4} />
                  <figcaption>🏆 Birinci</figcaption>
                </figure>
              )}
              <div class={`summary-rows ${summary.rows.length > 8 ? 'two' : ''}`} style={{ '--rows': Math.ceil(summary.rows.length / 2) }}>
                {summary.rows.map((r, i) => (
                  <div class="summary-row" key={r.id}>
                    <span>{i + 1}. {r.name}</span><b>+{r.points}</b>
                  </div>
                ))}
              </div>
            </div>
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
        <Penalties list={view.penalties} players={view.players} />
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
    <div class="stage-inner" ref={fitted}>
      <GameCard g={g} players={view.players} />
      {g.reveal && (
        <div class={`reveal ${g.id === 'know' && g.phase === 'result' ? 'board' : ''} ${g.reveal.lines.length > 8 ? 'many' : ''}`}>
          <h2>{g.reveal.title}</h2>
          {g.reveal.lines.map((l, i) => (
            <div key={`${g.round}-${g.phase}-${i}`} class={`card reveal-line ${l.win ? 'win' : ''}`} style={{ animationDelay: `${i * (g.phase === 'result' && g.id === 'know' ? 0.15 : 0.6)}s` }}>
              <RevealNames g={g} line={l} players={view.players} />
            </div>
          ))}
        </div>
      )}
      {/* Kurallar en altta: sığmazsa takımlar değil, kurallar kaydırılır. */}
      {g.round === 1 && !['play', 'reveal', 'result', 'check', 'guess'].includes(g.phase) && (g.id !== 'vampire' || g.phase === 'roles') && (g.id !== 'lookalike' || g.phase === 'create') && <HowTo game={g.id} mode={g.mode} open />}
      <Penalties list={view.penalties} players={view.players} />
      {ices.length > 0 && <div class="ice-pairs">{ices}</div>}
      <DuelLines view={view} live />
    </div>
  );
}
