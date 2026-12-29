// TV'de oyuncuların kendi karakterleri: ortada sırası gelen, yanlarda takım ya da seyirci.
import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import { lookOf } from '../../avatar';
import type { PublicGame, PublicView } from '../../engine/views';
import { reduceMotion } from '../motion';
import { EmojiIcon } from '../scenes/PixelIcon';
import { CAST, portrait, type Mood } from '../scenes/pixel/people';
import { castOf, facesOf, ownerOf, type Actor, type Pose } from './cast-roles';

type Players = PublicView['players'];
/** Duruşun art arda gelen kareleri: yüz ve bakış yönü. */
const FRAMES: Record<Pose, [Mood, number][]> = {
  idle: [['idle', 0]],
  happy: [['happy', 0]],
  shock: [['shock', 0]],
  dead: [['idle', 0]],
  talk: [['point', 1], ['happy', 0], ['point', -1], ['idle', 0]],
  act: [['point', 1], ['shock', 0], ['point', -1], ['happy', 0]],
};

/** Karakteri olmayan oyuncu ve gizli yazar aynı siluetle çizilir. */
export function Figure({ code, pose = 'idle', size }: { code?: string; pose?: Pose; size: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const frames = FRAMES[pose];
  const [at, setAt] = useState(0);
  useEffect(() => {
    if (frames.length < 2 || reduceMotion()) return setAt(0);
    const timer = setInterval(() => setAt((n) => n + 1), 650);
    return () => clearInterval(timer);
  }, [pose]);
  const [mood, look] = frames[at % frames.length]!;
  const who = lookOf(code);
  useEffect(() => {
    const ctx = ref.current?.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, 64, 88);
    ctx.drawImage(who ? portrait(who, mood, look) : portrait(CAST[2]!), 0, 0);
  }, [code, mood, look]);
  return <canvas ref={ref} class={`avatar ${who ? '' : 'shadow'}`} width={64} height={88} style={{ width: `calc(${64 * size}px * var(--fig, 1))`, height: `calc(${88 * size}px * var(--fig, 1))` }} />;
}

/** Sırayla denenir: [karakter boyu, kurallar açık mı, sahnenin tümü]. Kalabalıkta önce kurallar kapanır (telefonda da yazıyor), en son yazılar küçülür. */
const STEPS: [number, boolean, number][] = [
  [1.4, true, 1], [1.2, true, 1], [1, true, 1],
  [1.2, false, 1], [1, false, 1], [0.85, false, 1],
  [0.85, false, 0.9], [0.85, false, 0.8], [0.7, false, 0.8], [0.7, false, 0.7],
];

/** Sahne, kaydırmadan sığacak en büyük boyda çizilir; hiçbiri sığmazsa en küçüğü kalır ve kendiliğinden kayar. */
export function useFigureFit(change: unknown) {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = ref.current, box = el?.parentElement;
    if (!el || !box) return;
    const measure = () => {
      const pad = getComputedStyle(box);
      // TV'nin kendi büyütmesi (tv-scale.ts) ölçüye karışmasın.
      const scale = box.getBoundingClientRect().height / box.offsetHeight || 1;
      const room = box.clientHeight - parseFloat(pad.paddingTop) - parseFloat(pad.paddingBottom);
      for (const [fig, rules, zoom] of STEPS) {
        el.style.setProperty('--fig', String(fig));
        el.style.zoom = String(zoom);
        el.classList.toggle('no-rules', !rules);
        if (el.getBoundingClientRect().height <= room * scale + 1) return;
      }
    };
    measure();
    const watch = new ResizeObserver(measure);
    watch.observe(box);
    return () => watch.disconnect();
  }, [change]);
  return ref;
}

/** Başın sağ üstünde durur. */
const Bubble = ({ emoji, size }: { emoji: string; size: number }) => (
  <i class="cast-bubble" style={{ left: `calc(50% + ${15 * size}px * var(--fig, 1))` }}><EmojiIcon emoji={emoji} /></i>
);
const BUBBLE: Partial<Record<Pose, string>> = { talk: '…', act: '🤫', dead: '💀' };

function Person({ a, size, main }: { a: Actor; size: number; main?: boolean }) {
  const bubble = BUBBLE[a.pose];
  return (
    <figure class={`cast-one ${a.pose} ${main ? 'main' : ''}`}>
      <Figure code={a.avatar} pose={a.pose} size={size} />
      {bubble && <Bubble emoji={bubble} size={size} />}
      <figcaption>{a.label && <small>{a.label}</small>}<b>{a.name}</b></figcaption>
    </figure>
  );
}

/** `small`: yanında uzun metin ya da altında şıklar varken. */
export function CastRow({ g, players, small }: { g: PublicGame; players: Players; small?: boolean }) {
  const { lead, crowd, mystery } = castOf(g, players);
  if (!lead.length && !crowd.length && !mystery) return null;
  const big = lead.length > 2 ? 1.1 : small ? 1.25 : 1.9;
  const size = crowd.length > 10 ? 0.62 : crowd.length > 6 ? 0.75 : lead.length ? 0.9 : 1.1;
  const group = (list: Actor[]) => <div class="cast-crowd">{list.map((a) => <Person key={a.id} a={a} size={size} />)}</div>;
  const half = Math.ceil(crowd.length / 2);
  return (
    <div class={`cast ${reduceMotion() ? 'still' : ''} ${lead.length && crowd.length ? 'sides' : ''}`}>
      {lead.length > 0 && crowd.length > 0 && group(crowd.slice(0, half))}
      {lead.length > 0 && <div class="cast-lead">{lead.map((a) => <Person key={a.id} a={a} size={big} main />)}</div>}
      {mystery && <figure class="cast-one main"><Figure size={big} /><Bubble emoji="?" size={big} /><figcaption><b>{mystery}</b></figcaption></figure>}
      {crowd.length > 0 && group(lead.length ? crowd.slice(half) : crowd)}
    </div>
  );
}

/** Sonuç kutusu: satırın sahibi ve satırdaki oyuncular karakterleriyle görünür. */
export function RevealNames({ g, line, players }: { g: PublicGame; line: { label: string; names: string[]; win?: boolean }; players: Players }) {
  const rows = g.reveal?.lines.length ?? 0;
  const found = ownerOf(line.label, players);
  // Ortada zaten büyük görünen oyuncu kutusunda tekrar çizilmez.
  const owner = castOf(g, players).lead.some((a) => a.id === found?.id) ? undefined : found;
  // Çok satırlı oy listesinde yalnızca satır sahipleri çizilir, oy verenler yazıyla kalır.
  const faces = found && rows > 2 ? [] : facesOf(g, line.names, players);
  // Oylar çok dağıldıysa kimin kime oy verdiği telefonda okunur; TV'de satır tek satıra iner.
  if (found && rows > 8) return <div class="owned">{owner && <Figure code={owner.avatar} pose={line.win ? 'happy' : 'idle'} size={0.6} />}<b>{line.label}</b></div>;
  return (
    <div class={owner ? 'owned' : ''}>
      {owner && <Figure code={owner.avatar} pose={line.win ? 'happy' : 'idle'} size={rows > 8 ? 0.6 : 0.8} />}
      <div>
        <b>{line.label}</b>
        {faces.length ? (
          <div class="faces">
            {faces.map((p) => <figure key={p.id}><Figure code={p.avatar} pose={line.win ? 'happy' : 'idle'} size={found || faces.length > 6 ? 0.5 : 0.7} /><figcaption>{p.name}</figcaption></figure>)}
          </div>
        ) : (
          <div>{line.names.join(', ') || '—'}</div>
        )}
      </div>
    </div>
  );
}

/** Ad geçen kısa satırlarda (düello, sohbet, ceza) küçük karakter. */
export function Mini({ id, players, size = 0.55, pose }: { id: string; players: Players; size?: number; pose?: Pose }) {
  const p = players.find((x) => x.id === id);
  return p ? <span class="mini"><Figure code={p.avatar} size={size} pose={pose} /> {p.name}</span> : <>?</>;
}
