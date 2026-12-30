// TV oyun akışı: art arda gelen iki herkese açık görünümün farkından hamle çıkarır.
// Yalnızca PublicView okur; TV'ye gitmeyen bir bilgi (rol, yazar, oy, kart) buraya da gelemez.
import type { PublicGame, PublicView } from '../engine/views';
import { scoreText, showPick } from '../duels';
import { GAMES, infoOf } from '../games';

export interface Move {
  /** Aynı kimlikli hamle yeni satır açmaz, öncekinin yerine geçer. */
  id: string;
  icon: string;
  text: string;
  note?: string;
  /** Puan, sonuç, elenme: bir süre büyük satırda kalır. */
  big?: boolean;
  at: number;
}

export const FLOW_MAX = 5;
/** Önemli hamle, yeni küçük hamleler gelse de bu kadar büyük satırda kalır. */
export const FOCUS_MS = 6000;

const MAX_NAMES = 3;

/** "Ali, Ece, Can ve 4 kişi". */
export const listNames = (names: string[]) =>
  names.length > MAX_NAMES + 1 ? `${names.slice(0, MAX_NAMES).join(', ')} ve ${names.length - MAX_NAMES} kişi` : names.join(', ');

const verb = (g: PublicGame) => (g.phase === 'write' ? 'yazdı' : g.phase === 'create' ? 'hazır' : g.phase === 'vote' ? 'oy verdi' : g.phase === 'guess' ? 'tahmin etti' : 'cevapladı');
/** Takım listesi gibi sonuç olmayan açıklamalar akışa girmez. */
const isResult = (g: PublicGame) => !!g.reveal && ['reveal', 'result', 'end'].includes(g.phase);
/** Sonucun tek cümlesi. */
function resultText(g: PublicGame): string {
  const winners = g.reveal?.lines.filter((l) => l.win) ?? [];
  if (g.id === 'vampire') return g.prompt ?? '';
  if (g.id === 'taboo') return g.title ?? '';
  if (g.id === 'nhie') return winners[0]?.names.length ? `Yapanlar: ${listNames(winners[0].names)}` : 'Kimse yapmamış';
  if (g.id === 'most_likely' || g.id === 'lookalike') {
    if (winners.length < 3) return listNames(winners.map((l) => l.label)) || 'Oy çıkmadı';
    // Çok kişi eşitse oy bir kez yazılır: "Ada, Bora, Cem ve 5 kişi · 1 oy"
    const [names, votes] = [winners.map((l) => l.label.split(' · ')[0]!), winners[0]!.label.split(' · ')[1]];
    return new Set(winners.map((l) => l.label.split(' · ')[1])).size === 1 ? `${names.length} kişi berabere · ${votes}` : listNames(names);
  }
  return g.reveal?.title ?? '';
}

export function movesBetween(prev: PublicView, next: PublicView, at: number): Move[] {
  const out: Omit<Move, 'at'>[] = [];
  const name = (id: string) => (next.players.find((p) => p.id === id) ?? prev.players.find((p) => p.id === id))?.name ?? '?';
  const has = (list: { id: string }[], id: string) => list.some((x) => x.id === id);

  for (const p of next.players) if (!has(prev.players, p.id)) out.push({ id: `in:${p.id}`, icon: '👋', text: `${p.name} katıldı` });
  for (const p of prev.players) if (!has(next.players, p.id)) out.push({ id: `out:${p.id}`, icon: '🚪', text: `${p.name} ayrıldı` });

  for (const s of next.ices.filter((x) => !x.pending)) {
    if (!prev.ices.some((x) => x.id === s.id && !x.pending)) out.push({ id: `ice:${s.id}`, icon: '🧊', text: `${name(s.a)} ve ${name(s.b)} sohbette`, note: GAMES.ice_breaker.short });
  }
  for (const d of next.duels) {
    const before = prev.duels.find((x) => x.id === d.id)?.status;
    if (d.status === before) continue;
    const id = `duel:${d.id}`;
    if (d.status === 'picking') out.push({ id, icon: '⚔️', text: `${name(d.a)} ve ${name(d.b)} kapışıyor`, note: GAMES.duel.short });
    if (d.status === 'done') {
      const hands = d.rounds > 1 ? `${name(d.a)} ${scoreText(d, d.a, d.b)} ${name(d.b)}` : d.kind === 'reflex' ? `${name(d.a)} ${showPick(d.picks?.[d.a])} – ${name(d.b)} ${showPick(d.picks?.[d.b])}` : `${name(d.a)} ${showPick(d.picks?.[d.a])} – ${showPick(d.picks?.[d.b])} ${name(d.b)}`;
      out.push({ id, icon: '⚔️', text: d.winnerId ? `${name(d.winnerId)} düelloyu kazandı` : `${GAMES.duel.short} berabere`, note: hands, big: true });
    }
  }

  const g = next.game;
  const p = prev.game?.id === g?.id ? prev.game : null;
  if (g) {
    const { icon, short } = infoOf(g.id, g.mode);
    if (!p) out.push({ id: `start:${g.id}`, icon, text: `${short} başladı`, big: true });
    const turn = `${g.id}:${g.round}:${g.title ?? ''}`;
    if (g.kind && (g.kind !== p?.kind || g.round !== p.round) && g.activeId) {
      out.push({ id: `kind:${turn}`, icon: g.kind === 'dare' ? '🔥' : '🗣️', text: `${name(g.activeId)} ${g.kind === 'dare' ? 'Cesaret' : 'Doğruluk'} seçti` });
    }
    if (g.phase === 'play' && p?.phase !== 'play' && g.activeId) out.push({ id: `play:${turn}`, icon, text: `${name(g.activeId)} anlatmaya başladı` });

    const same = p?.round === g.round && p.phase === g.phase && p.title === g.title;
    const fresh = (g.answered ?? []).filter((id) => !same || !p?.answered?.includes(id));
    if (fresh.length) {
      const { done, total } = g.progress ?? { done: g.answered!.length, total: next.players.length };
      out.push({ id: `answer:${g.phase}:${turn}`, icon: '✅', text: `${listNames(fresh.map(name))} ${verb(g)}`, note: `${done}/${total}` });
    }

    const lost = g.alive && p?.alive ? p.alive.filter((id) => !g.alive!.includes(id)) : [];
    if (lost.length) out.push({ id: `lost:${lost.join()}`, icon: '💀', text: `${listNames(lost.map(name))} elendi`, big: true });

    if (isResult(g) && !(p && isResult(p) && resultText(p) === resultText(g) && p.round === g.round)) {
      out.push({ id: `result:${turn}:${resultText(g)}`, icon, text: resultText(g), big: true });
    }
    if (g.id === 'charades' && g.phase === 'result' && p?.phase !== 'result') out.push({ id: `film:${turn}`, icon, text: g.title ?? '', note: g.prompt, big: true });

    // Aynı puanı alanlar tek satırda toplanır.
    const byPoints = new Map<number, string[]>();
    for (const [id, total] of Object.entries(g.gained ?? {})) {
      const won = total - (p?.gained?.[id] ?? 0);
      if (won > 0) byPoints.set(won, [...(byPoints.get(won) ?? []), name(id)]);
    }
    for (const [won, names] of [...byPoints].sort((a, b) => a[0] - b[0])) {
      out.push({ id: `points:${turn}:${won}:${names.join()}`, icon: '⭐', text: listNames(names), note: `+${won}`, big: true });
    }
  }

  if (next.summary && next.summary.seq !== prev.summary?.seq) {
    const [first] = next.summary.rows;
    out.push({ id: `sum:${next.summary.seq}`, icon: '🏁', text: `${infoOf(next.summary.game, next.summary.mode).short} bitti`, note: first?.points ? `${first.name} +${first.points}` : undefined, big: true });
  }
  return out.map((m) => ({ ...m, at }));
}

/** En yeni başta; aynı kimlikli hamle yenilenir. */
export function pushMoves(feed: Move[], moves: Move[]): Move[] {
  let out = feed;
  for (const m of moves) out = [m, ...out.filter((x) => x.id !== m.id)];
  return out.slice(0, FLOW_MAX);
}

/** Büyük satırdaki hamle ve onun dışındakiler, yeniden eskiye. */
export function splitFocus(feed: Move[], now: number): { focus?: Move; rest: Move[] } {
  const focus = feed.find((m) => m.big && now - m.at < FOCUS_MS) ?? feed[0];
  return { focus, rest: feed.filter((m) => m !== focus) };
}
