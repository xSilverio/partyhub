// Mahalle Kimin? TV ekranı: tahta ekranın tamamını kaplar; üstte ince bilgi şeridi, altta yalnızca Jukebox kalır.
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'preact/hooks';
import { lookOf } from '../../avatar';
import type { PublicView } from '../../engine/views';
import { DICE_MS, MONEY, ownsStreet, rentOf, STEP_MS, STREETS, TILES, wrap, type EstateView } from '../../estate';
import { GAMES } from '../../games';
import { Avatar, Bust } from '../avatar';
import { sizeOf } from '../cards/body';
import { LevelBadge } from '../cards/frame';
import { levelOf } from '../cards/notes';
import { Countdown } from '../countdown';
import { HowTo } from '../how';
import { reduceMotion } from '../motion';
import { NowBar } from '../now-bar';
import { ReactionRain } from '../reactions';
import { PixelBg } from '../scenes/PixelBg';
import { EmojiIcon, PixelIcon } from '../scenes/PixelIcon';
import { walkAs } from '../scenes/pixel/estate';
import { hash, into } from '../scenes/pixel/kit';
import { CAST, portrait, type Mood } from '../scenes/pixel/people';
import { loadEffects, playEffect, type Effect } from '../scenes/sfx';
import { arrow, cellsFor, die, drawBoard, drawLife, floorOf, PLATE, ring, shopfront, type Cell } from './art';
import './estate.css';

/** Bir çizim pikselinin TV ölçüsündeki boyu. */
const PX = 2;
type Move = NonNullable<EstateView['move']>;
interface Walk extends Move { start: number; tick: number }

/** Karakter seçmemiş oyuncu hazır kadrodan bir yüzle oynar; masadaki yerine göre hep aynısı. */
const fallbackOf = (e: EstateView, id: string | undefined) => CAST[Math.max(0, e.seats.findIndex((s) => s.id === id)) % CAST.length]!;

const leadIn = (m: Move) => (m.dice ? DICE_MS : 200);
const lengthOf = (m: Move) => leadIn(m) + Math.abs(m.steps) * STEP_MS;

export function Coin() {
  return <i class="coin" aria-hidden="true" />;
}

function Shop({ tile, level, theme }: { tile: number; level: number; theme: PublicView['theme'] }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => shopfront(ref.current!.getContext('2d')!, tile, level, theme), [tile, level, theme]);
  return <canvas ref={ref} class="es-shop" width={64} height={44} />;
}

/** Teklif kabul edilirse yerin kirası; sokak tamamlanıyorsa iki katı. */
function rentAfter(e: EstateView, { tile, build }: NonNullable<EstateView['offer']>, owner: string) {
  const level = build ? e.lots[tile]!.level + 1 : 0;
  return rentOf(tile, level, ownsStreet({ ...e.lots, [tile]: { owner, level } }, owner, TILES[tile]!.street!));
}

/** Son görünümle öncekinin farkından ses ve uçan para çıkarır. */
function changes(prev: EstateView, next: EstateView, active: string | undefined) {
  const floats = next.seats.flatMap((s) => {
    const diff = s.cash - (prev.seats.find((p) => p.id === s.id)?.cash ?? s.cash);
    return diff ? [{ id: s.id, at: s.at, diff }] : [];
  });
  const mine = floats.find((f) => f.id === active)?.diff ?? 0;
  const built = Object.entries(next.lots).some(([i, l]) => l.level !== prev.lots[Number(i)]?.level);
  const jailed = next.seats.some((s) => s.jail && !prev.seats.find((p) => p.id === s.id)?.jail);
  const effect: Effect | undefined =
    jailed ? 'jail' : next.why && !prev.why ? 'card' : next.luck && !prev.luck ? 'luck' : built ? 'build' : mine > 0 ? 'gain' : mine < 0 ? 'pay' : undefined;
  return { floats, effect };
}

function Board({ view, onRolling }: { view: PublicView; onRolling: (state: 'dice' | 'walk' | null) => void }) {
  const e = view.game!.estate!;
  const box = useRef<HTMLDivElement>(null), ground = useRef<HTMLCanvasElement>(null), top = useRef<HTMLCanvasElement>(null);
  const [size, setSize] = useState({ w: 640, h: 308 });
  const cells = useMemo(() => cellsFor(size.w, size.h), [size.w, size.h]);
  const walk = useRef<Walk | null>(null);
  const seen = useRef(e.move?.n ?? 0);
  const last = useRef(e);
  const count = useRef(0);
  const [floats, setFloats] = useState<{ key: number; at: number; diff: number }[]>([]);
  const latest = useRef({ view, cells });
  latest.current = { view, cells };

  useLayoutEffect(() => {
    const el = box.current!;
    const measure = () => setSize({ w: Math.max(320, Math.round(el.clientWidth / PX)), h: Math.max(180, Math.round(el.clientHeight / PX)) });
    measure();
    const watch = new ResizeObserver(measure);
    watch.observe(el);
    return () => watch.disconnect();
  }, []);

  const colorOf = (id: string) => e.seats.find((s) => s.id === id)?.color;
  useEffect(() => drawBoard(ground.current!.getContext('2d')!, cells, view.theme, e.lots, colorOf), [cells, view.theme, JSON.stringify([e.lots, e.seats.map((s) => s.color)])]);

  // Yeni yürüyüş: önce zar yuvarlanır, sonra taş kare kare gider.
  useEffect(() => {
    const m = e.move;
    if (!m || m.n === seen.current) return;
    seen.current = m.n;
    if (reduceMotion()) return;
    walk.current = { ...m, start: performance.now(), tick: 0 };
    if (m.dice) playEffect('dice');
    onRolling(m.dice ? 'dice' : 'walk');
    const timers = [setTimeout(() => onRolling(m.steps ? 'walk' : null), leadIn(m)), setTimeout(() => onRolling(null), lengthOf(m) + 100)];
    return () => timers.forEach(clearTimeout);
  }, [e.move?.n]);

  useEffect(() => {
    const { floats: fresh, effect } = changes(last.current, e, view.game?.activeId);
    last.current = e;
    if (fresh.length) setFloats((list) => [...list, ...fresh.map((f) => ({ ...f, key: ++count.current }))].slice(-20));
    if (effect) playEffect(effect);
  }, [e]);

  useEffect(() => {
    const at = new Map<string, { x: number; y: number }>();
    let frame = 0, before = -1;
    const draw = (now: number) => {
      frame = requestAnimationFrame(draw);
      const step = Math.floor(now / 33);
      const c = top.current?.getContext('2d');
      if (step === before || !c) return;
      before = step;
      const { view: v, cells: map } = latest.current, game = v.game?.estate, t = now / 1000;
      if (!game || !map.length) return;
      const w = walk.current;
      const age = w ? now - w.start : 0;
      if (w && age > lengthOf(w) && (v.game!.phase !== 'move' || age > lengthOf(w) + 3000)) walk.current = null;
      const going = walk.current;
      const hops = going ? Math.min(Math.abs(going.steps), Math.max(0, (age - leadIn(going)) / STEP_MS)) : 0;
      const done = Math.floor(hops), way = going ? Math.sign(going.steps) : 0;
      if (going && done > going.tick) { going.tick = done; playEffect('step'); }
      const tileOf = (s: EstateView['seats'][number]) => (going?.id === s.id ? wrap(going.from + way * done) : s.at);

      c.clearRect(0, 0, c.canvas.width, c.canvas.height);
      c.imageSmoothingEnabled = false;
      into(c, () => {
        drawLife(map, t, game);
        const crowd = new Map<number, string[]>();
        for (const s of game.seats) crowd.set(tileOf(s), [...(crowd.get(tileOf(s)) ?? []), s.id]);
        const tokens = game.seats.map((s, i) => {
          const tile = tileOf(s), here = map[tile]!, mates = crowd.get(tile)!, n = mates.length, k = mates.indexOf(s.id);
          const moving = going?.id === s.id && hops < Math.abs(going.steps) && hops > 0;
          const active = v.game!.activeId === s.id;
          // Aynı karedekiler yan yana, kalabalıksa arka arkaya sıralanır.
          const perRow = Math.min(5, Math.max(1, Math.ceil(n / Math.ceil(n / 5)))), row = Math.floor(k / perRow), inRow = Math.min(perRow, n - row * perRow);
          const gap = Math.min(15, (here.w - 18) / Math.max(1, perRow - 1));
          const goal = { x: here.x + here.w / 2 + (k % perRow - (inRow - 1) / 2) * gap, y: floorOf(here) - (Math.ceil(n / perRow) - 1 - row) * 6 };
          let p = at.get(s.id), lift = 0, face = 0;
          if (moving) {
            const next = map[wrap(going!.from + way * (done + 1))]!, u = hops - done;
            p = { x: here.x + here.w / 2 + (next.x + next.w / 2 - here.x - here.w / 2) * u, y: floorOf(here) + (floorOf(next) - floorOf(here)) * u };
            lift = Math.sin(u * Math.PI) * 9;
            face = Math.sign(next.x - here.x);
          } else p = p ? { x: p.x + (goal.x - p.x) * 0.25, y: p.y + (goal.y - p.y) * 0.25 } : goal;
          at.set(s.id, p);
          const player = v.players.find((x) => x.id === s.id);
          const mood: Mood = s.jail ? 'shock' : active && !moving && v.game!.phase === 'note' ? 'happy' : 'idle';
          if (active && !moving && v.game!.phase === 'roll') lift = Math.abs(Math.sin(t * 5)) * 3;
          return { s, x: Math.round(p.x), y: Math.round(p.y), lift: Math.round(lift), face, active, moving, mood, look: lookOf(player?.avatar) ?? CAST[i % CAST.length]! };
        });
        // Aşağıdaki önde durur; sırası gelen hep en önde.
        tokens.sort((a, b) => Number(a.active) - Number(b.active) || a.y - b.y);
        for (const k of tokens) {
          ring(k.x, k.y, k.s.color);
          c.drawImage(portrait(k.look, k.mood, k.face, k.moving && Math.floor(t * 8) % 2 === 0), k.x - 16, k.y - k.lift - 42, 32, 44);
          if (k.active) arrow(k.x, Math.max(8, k.y - 44 - k.lift) + Math.round(Math.sin(t * 6)), k.s.color);
        }
        if (going?.dice) {
          const u = Math.min(1, age / (DICE_MS * 0.85)), ease = 1 - (1 - u) ** 2;
          const cx = c.canvas.width / 2, base = c.canvas.height / 2 + 14;
          going.dice.forEach((value, i) => {
            const side = i ? 1 : -1;
            const x = cx + side * 26 - (1 - ease) * (190 - i * 34), y = base - Math.abs(Math.sin((u + i * 0.04) * Math.PI * 3)) * (1 - u) * 78;
            die(x, y, u > 0.82 ? value : 1 + Math.floor(hash(Math.floor(age / 70), i) * 6), (1 - ease) * (9 + i * 2), 1.7);
          });
        }
      });
    };
    frame = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(frame);
  }, []);

  const name = (id: string) => view.players.find((p) => p.id === id)?.name ?? '';
  const css = (c: Cell) => ({ left: `${c.x * PX}px`, width: `${c.w * PX}px`, top: `${(c.y + c.h - PLATE + 3) * PX}px`, height: `${(PLATE - 3) * PX}px` });
  return (
    <div class="es-board" ref={box}>
      <canvas ref={ground} width={size.w} height={size.h} />
      <canvas ref={top} width={size.w} height={size.h} />
      {TILES.map((tile, i) => {
        const lot = e.lots[i];
        return (
          <div class="es-plate" key={i} style={css(cells[i]!)}>
            <b>{tile.name}</b>
            <span>
              {tile.kind === 'lot' ? (lot ? <><em>{name(lot.owner)}</em> <Coin />{rentOf(i, lot.level, ownsStreet(e.lots, lot.owner, tile.street!))}</> : <><Coin />{tile.price}</>)
                : tile.kind === 'start' ? <>geçene <Coin />{MONEY.lap}</>
                : tile.kind === 'park' ? <><Coin />{e.pot}</>
                : tile.kind === 'tax' ? <><Coin />{MONEY.tax}</>
                : tile.kind === 'penalty' ? 'yap ya da öde' : tile.kind === 'luck' ? 'kart çek' : tile.kind === 'police' ? 'doğru kodese' : 'ziyaret serbest'}
            </span>
          </div>
        );
      })}
      {floats.map((f) => {
        const c = cells[f.at]!;
        return (
          <b key={f.key} class={`es-float ${f.diff > 0 ? 'plus' : 'minus'}`} style={{ left: `${(c.x + c.w / 2) * PX}px`, top: `${Math.max(34, (c.y + 8) * PX)}px` }} onAnimationEnd={() => setFloats((list) => list.filter((x) => x.key !== f.key))}>
            {f.diff > 0 ? '+' : '−'}{Math.abs(f.diff)}
          </b>
        );
      })}
    </div>
  );
}

/** Tahtanın ortası: o an ne olduğu, uzaktan okunacak boyda. */
function Middle({ view, rolling }: { view: PublicView; rolling: 'dice' | 'walk' | null }) {
  const g = view.game!, e = g.estate!;
  const who = view.players.find((p) => p.id === g.activeId);
  const seat = e.seats.find((s) => s.id === g.activeId);
  const partner = view.players.find((p) => p.id === g.crew?.[0]);
  const dice = e.move?.dice;
  if (rolling || g.phase === 'move') {
    return (
      <div class="es-now">
        <h2>{rolling === 'dice' ? `${who?.name} zarları attı!` : dice && e.move!.steps ? `${who?.name}: ${dice[0]} + ${dice[1]} = ${dice[0] + dice[1]}` : `${who?.name} yürüyor`}</h2>
      </div>
    );
  }
  if (g.phase === 'end') {
    const rows = [...e.seats].sort((a, b) => b.worth - a.worth);
    const nameOf = (id: string) => view.players.find((p) => p.id === id)?.name;
    const rank = (worth: number) => 1 + rows.findIndex((r) => r.worth === worth);
    const leaders = rows.filter((r) => rank(r.worth) === 1).map((r) => nameOf(r.id));
    return (
      <div class="es-panel es-end">
        <h1>Mahalle {leaders.length > 3 ? 'ortada kaldı' : `${leaders.join(' ve ')} elinde`}!</h1>
        <div class="es-podium">
          {rows.slice(0, 3).map((s, i) => {
            const p = view.players.find((x) => x.id === s.id);
            return <figure key={s.id}><Avatar code={p?.avatar} fallback={fallbackOf(e, s.id)} size={i ? 1.2 : 1.6} mood={i ? 'idle' : 'happy'} /><figcaption>{rank(s.worth)}. {p?.name} <Coin />{s.worth}</figcaption></figure>;
          })}
        </div>
        <div class="es-rest">{rows.slice(3).map((s) => <span key={s.id}>{rank(s.worth)}. {nameOf(s.id)} <Coin />{s.worth}</span>)}</div>
      </div>
    );
  }
  const card = g.phase === 'card';
  const level = levelOf(g.x);
  const body = card ? (
    <>
      <div class="es-kind"><EmojiIcon emoji={g.kind === 'dare' ? '🔥' : '🗣️'} /> {g.kind === 'dare' ? 'Cesaret' : 'Doğruluk'} {level && <LevelBadge level={level} x={g.x} />}</div>
      <p class={`gc-focus ${sizeOf(g.prompt ?? '')}`}>{g.prompt}</p>
      <p class="es-hint">
        {e.why === 'tile' ? <>Yap ya da <Coin />{MONEY.skip} öde.</> : e.why === 'debt' ? 'Borç cezası: yaparsa borcu silinir, yapmazsa en ucuz yeri gider.' : 'Yaparsa kodesten çıkar.'}
      </p>
    </>
  ) : g.phase === 'luck' ? (
    <><div class="es-kind"><EmojiIcon emoji="❔" /> Şans kartı</div><p class={`gc-focus ${sizeOf(e.luck ?? '')}`}>{e.luck}</p></>
  ) : e.offer ? (
    <div class="es-offer">
      <Shop tile={e.offer.tile} level={(e.lots[e.offer.tile]?.level ?? -1) + 1} theme={view.theme} />
      <div>
        <div class="es-street" style={{ background: STREETS[TILES[e.offer.tile]!.street!]!.color }}>{STREETS[TILES[e.offer.tile]!.street!]!.name}</div>
        <h1>{TILES[e.offer.tile]!.name}</h1>
        <p class="es-price">{e.offer.build ? 'Kat çıkmak' : 'Satılık'} <Coin />{e.offer.cost}</p>
        <p class="es-hint">Kira <Coin />{rentAfter(e, e.offer, g.activeId!)} olur. {who?.name} karar veriyor…</p>
      </div>
    </div>
  ) : g.phase === 'note' ? (
    <><div class="es-big"><EmojiIcon emoji={e.note?.icon ?? ''} /></div><p class={`gc-focus ${sizeOf(e.note?.text ?? '')}`}>{e.note?.text}</p></>
  ) : (
    <>
      <h1>Sıra: {who?.name}</h1>
      <p class="es-price">{seat?.jail ? 'Kodeste: çift at, öde ya da ceza kartı çek' : 'Telefonundan zarı at'}</p>
      {g.round === 1 && <HowTo game="estate" open />}
    </>
  );
  return (
    <div class={`es-panel ${card ? `es-card ${g.kind}` : g.phase === 'luck' ? 'es-card luck' : ''}`} key={`${g.round}-${g.phase}`}>
      {who && (
        <figure class="es-who">
          <Avatar code={who.avatar} fallback={fallbackOf(e, who.id)} size={partner ? 1.5 : 2} mood={g.phase === 'note' ? 'happy' : 'idle'} />
          <figcaption>{who.name}</figcaption>
          {partner && <><Avatar code={partner.avatar} fallback={fallbackOf(e, partner.id)} size={1.5} /><figcaption>+ {partner.name}</figcaption></>}
        </figure>
      )}
      <div class="es-body">{body}</div>
    </div>
  );
}

function Strip({ view }: { view: PublicView }) {
  const g = view.game!, e = g.estate!, many = e.seats.length > 6;
  return (
    <header class={`es-strip ${many ? 'many' : ''} ${e.seats.length > 12 ? 'crowd' : ''}`}>
      <b class="es-name">{GAMES.estate.name}</b>
      <span>El {e.lap}/{e.laps}</span>
      <span title="Başlangıçtan geçince"><EmojiIcon emoji="🏁" /> <Coin />+{MONEY.lap}</span>
      <div class="es-seats">
        {e.seats.map((s) => {
          const p = view.players.find((x) => x.id === s.id);
          return (
            <span key={s.id} class={`es-seat ${s.id === g.activeId ? 'turn' : ''} ${p?.online ? '' : 'off'}`} style={{ '--seat': s.color }}>
              <Bust code={p?.avatar} fallback={fallbackOf(e, s.id)} size={0.8} />
              <span>{e.seats.length <= 10 && <small>{p?.name}</small>}<b><Coin />{s.cash}</b></span>
            </span>
          );
        })}
      </div>
      <Countdown {...g} />
      <span class="es-room">Oda {view.code}</span>
    </header>
  );
}

/** Altta yalnızca müzik durur. */
function Music({ view }: { view: PublicView }) {
  const { now, current, queue } = view.jukebox;
  if (now) return <NowBar now={now} />;
  return <footer class="now-bar es-music"><PixelIcon name="note" /> {current ? <><b>{current.label}</b> <span class="muted">isteyen: {current.by}</span></> : <span class="muted">Jukebox boş: telefonundan şarkı iste</span>}{queue.length > 0 && <span class="muted"> · sırada {queue.length} şarkı</span>}</footer>;
}

export function EstateStage({ view }: { view: PublicView }) {
  const [rolling, setRolling] = useState<'dice' | 'walk' | null>(null);
  useEffect(loadEffects, []);
  // Açılış sahnesinde partinin kendi karakterleri yürür.
  useLayoutEffect(() => {
    const e = view.game!.estate!;
    walkAs(e.seats.map((s) => lookOf(view.players.find((p) => p.id === s.id)?.avatar) ?? fallbackOf(e, s.id)));
  }, []);
  useEffect(() => { if (view.game?.phase === 'end') playEffect('win'); }, [view.game?.phase === 'end']);
  return (
    <section class="estate">
      <Strip view={view} />
      <div class="es-field">
        <div class="es-town"><PixelBg theme={view.theme} class="lobby-art" /></div>
        <Board view={view} onRolling={setRolling} />
        <div class="es-mid"><Middle view={view} rolling={rolling} />{view.notice && <p class="card">{view.notice}</p>}</div>
        <ReactionRain events={view.reactions} />
      </div>
      <Music view={view} />
    </section>
  );
}
