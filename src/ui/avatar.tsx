// Karakter çizimleri (boydan ve yüz portresi) ile karakter + avantaj oluşturucu.
import type { ComponentChildren } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import { GROUPS, OPTIONS, decodeAvatar, encodeAvatar, lookOf, randomAvatar, type Group, type Look } from '../avatar';
import { PERKS, isPerk, type PerkId } from '../perks';
import type { PrivateView, PublicGame } from '../engine/views';
import { Countdown } from './countdown';
import { bust } from './scenes/pixel/bust';
import { portrait } from './scenes/pixel/people';

type Mood = 'idle' | 'happy' | 'shock';

/** Izgaradaki küçük resimler kare başına birkaç tane çizilir; liste açılırken telefon takılmaz. */
const queue = new Set<() => void>();
let running = false;
function pump() {
  const until = performance.now() + 8;
  for (const job of queue) {
    queue.delete(job);
    job();
    if (performance.now() > until) break;
  }
  if (queue.size) requestAnimationFrame(pump);
  else running = false;
}
function later(job: () => void) {
  queue.add(job);
  if (!running) { running = true; requestAnimationFrame(pump); }
  return () => void queue.delete(job);
}

function Drawing({ code, size, mood, draw, h, lazy }: { code?: string; size: number; mood: Mood; draw: (who: Look, mood: Mood) => HTMLCanvasElement; h: number; lazy?: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const ctx = ref.current?.getContext('2d'), look = lookOf(code);
    if (!ctx || !look) return;
    const go = () => { ctx.clearRect(0, 0, 64, h); ctx.drawImage(draw(look, mood), 0, 0); };
    return lazy ? later(go) : go();
  }, [code, mood]);
  if (!lookOf(code)) return null;
  return <canvas ref={ref} class="avatar" width={64} height={h} style={{ width: `${64 * size}px`, height: `${h * size}px` }} />;
}
interface DrawProps { code?: string; size?: number; mood?: Mood; lazy?: boolean }
/** Boydan küçük karakter. */
export const Avatar = ({ code, size = 1, mood = 'idle', lazy }: DrawProps) => <Drawing code={code} size={size} mood={mood} lazy={lazy} draw={portrait} h={88} />;
/** Ayrıntılı yüz portresi. */
export const Bust = ({ code, size = 1, mood = 'idle', lazy }: DrawProps) => <Drawing code={code} size={size} mood={mood} lazy={lazy} draw={bust} h={64} />;

const rowOf = (key: keyof Look) => OPTIONS.findIndex((o) => o.key === key);
/** Boydan çizimde seçilen parçalar. */
const ON_BODY: (keyof Look)[] = ['body', 'height', 'outfit', 'bottom', 'shoes', 'prop'];
/** Rengi ya da ayrıntısı yalnızca bu parça varken işe yarayanlar. */
const NEEDS: Partial<Record<keyof Look, (keyof Look)[]>> = { beardColor: ['beard'], glassColor: ['glasses'], hatColor: ['hat'], neckColor: ['neck', 'earring'] };
/** Seçilen parçanın üstünü örten, küçük resimde çıkarılanlar. */
const HIDES: Partial<Record<keyof Look, (keyof Look)[]>> = { hair: ['hat'], hairColor: ['hat'], streak: ['hat'], eyes: ['glasses'], eyeColor: ['glasses'], brows: ['glasses'], makeup: ['glasses'], earring: ['hat'], mouth: ['beard'], lips: ['beard'] };

function Builder({ picks, change, clock }: { picks: number[]; change: (next: number[]) => void; clock?: ComponentChildren }) {
  // Kategori değişince liste baştan görünür.
  const chips = useRef<HTMLElement>(null);
  const show = () => chips.current?.scrollIntoView({ block: 'nearest' });
  const [group, setGroup] = useState<Group>('Yüz');
  const [key, setKey] = useState<keyof Look>('skin');
  const [past, setPast] = useState<number[][]>([]);
  const set = (next: number[]) => {
    setPast([...past.slice(-19), picks]);
    change(next);
  };
  const shown = OPTIONS.filter((o) => o.group === group && (NEEDS[o.key]?.some((k) => picks[rowOf(k)]) ?? true));
  const option = shown.find((o) => o.key === key) ?? shown[0]!;
  const row = rowOf(option.key);
  const onBody = ON_BODY.includes(option.key);
  // Yüz resimlerinde eldeki eşya omzun önünü kapatmasın.
  const hidden = [...(HIDES[option.key] ?? []), ...(onBody ? [] : ['prop' as const])].map(rowOf);
  const preview = (i: number) => encodeAvatar(picks.map((v, r) => (r === row ? i : hidden.includes(r) ? 0 : v)));
  const swatches = option.values.some((v) => v.swatch);
  const Thumb = onBody ? Avatar : Bust;
  const code = encodeAvatar(picks);
  return (
    <>
      <div class="creator-top">
      <div class="creator-preview">
        {clock}
        <Bust code={code} size={2} />
        <Avatar code={code} />
        <div class="col">
          <button aria-label="Rastgele karakter" onClick={() => set(randomAvatar())}>🎲</button>
          <button aria-label="Son değişikliği geri al" disabled={!past.length} onClick={() => (change(past.at(-1)!), setPast(past.slice(0, -1)))}>↩️</button>
        </div>
      </div>
      <nav class="creator-tabs">
        {GROUPS.map((g) => (
          <button key={g.name} class={group === g.name ? 'on' : ''} aria-pressed={group === g.name} onClick={() => (setGroup(g.name), show())}>
            <span>{g.icon}</span>{g.name}
          </button>
        ))}
      </nav>
      </div>
      <nav class="creator-chips" ref={chips}>
        {shown.map((o) => <button key={o.key} class={o === option ? 'on' : ''} aria-pressed={o === option} onClick={() => (setKey(o.key), show())}>{o.label}</button>)}
      </nav>
      <div class={swatches ? 'creator-colors' : 'creator-shapes'} key={option.key}>
        {option.values.map((v, i) => (
          <button key={v.name} class={picks[row] === i ? 'on' : ''} aria-pressed={picks[row] === i} aria-label={v.swatch ? `${option.label} ${v.name}` : undefined}
            style={v.swatch ? { background: v.swatch } : undefined} onClick={() => picks[row] !== i && set(picks.map((p, r) => (r === row ? i : p)))}>
            {swatches ? (v.swatch ? '' : v.name) : <><Thumb code={preview(i)} lazy /><small>{v.name}</small></>}
          </button>
        ))}
      </div>
    </>
  );
}

/** Süre dolmadan bu kadar önce yarım karakter kendiliğinden gönderilir. */
const SEND_BEFORE_MS = 2500;

/** `race`: Tıpkısının Aynısı'nda süreye karşı; avantaj adımı yoktur. */
export function Creator({ me, send, done, race }: { me: PrivateView; send: (type: string, value?: string) => void; done?: () => void; race?: PublicGame }) {
  // Sayfa yenilenirse yarım kalan seçim kaybolmasın; sunucuya yalnızca "Hazırım"da gider.
  const draftKey = `ph.draft.${me.id}`;
  const [draft] = useState(() => (localStorage.getItem(draftKey) ?? '').split('|'));
  const [picks, setPicks] = useState(() => decodeAvatar(draft[0]) ?? decodeAvatar(me.avatar) ?? randomAvatar());
  const [perk, setPerk] = useState<PerkId | undefined>(me.perk ?? (isPerk(draft[1] ?? '') ? (draft[1] as PerkId) : undefined));
  const chosen = `${encodeAvatar(picks)}|${perk ?? ''}`;
  useEffect(() => localStorage.setItem(draftKey, chosen), [chosen]);
  const [step, setStep] = useState<'look' | 'perk'>('look');
  const save = () => {
    if (race) send('act', encodeAvatar(picks));
    else send('set_character', chosen);
    done?.();
    // Bileşen kapanırken taslak yeniden yazılmasın diye sonraki turda silinir.
    setTimeout(() => localStorage.removeItem(draftKey));
  };
  const latest = useRef(save);
  latest.current = save;
  const deadline = race?.deadline;
  useEffect(() => {
    if (!deadline) return;
    const timer = setTimeout(() => latest.current(), Math.max(0, deadline - Date.now() - SEND_BEFORE_MS));
    return () => clearTimeout(timer);
  }, [deadline]);
  return (
    <div class="card col creator">
      {step === 'look' ? (
        <>
          <h2>{race ? 'Kendine benzet!' : 'Karakterini oluştur'}</h2>
          <Builder picks={picks} change={setPicks} clock={race && <Countdown {...race} />} />
          <div class="popup-actions sticky">
            {race ? <button class="primary" onClick={save}>Hazırım ✔</button> : <button class="primary" onClick={() => setStep('perk')}>Avantaj seç ▶</button>}
          </div>
        </>
      ) : (
        <>
          <h2>Avantajını seç</h2>
          {me.perkLocked && <p class="muted">Parti başladı: avantajın artık değişmiyor.</p>}
          {Object.entries(PERKS).map(([id, p]) => (
            <button key={id} class={`perk ${perk === id ? 'on' : ''}`} aria-pressed={perk === id} disabled={me.perkLocked} onClick={() => setPerk(id as PerkId)}>
              <b>{p.icon} {p.name}</b>
              <span class="muted">{p.desc}</span>
            </button>
          ))}
          <div class="popup-actions sticky">
            <button onClick={() => setStep('look')}>◀ Karakter</button>
            <button class="primary" disabled={!perk} onClick={save}>Hazırım ✔</button>
          </div>
        </>
      )}
    </div>
  );
}
