// Karakter çizimi (küçük tuval) ve lobideki karakter + avantaj oluşturucu.
import { useEffect, useRef, useState } from 'preact/hooks';
import { OPTIONS, decodeAvatar, encodeAvatar, lookOf, randomAvatar } from '../avatar';
import { PERKS, isPerk, type PerkId } from '../perks';
import type { PrivateView } from '../engine/views';
import { portrait } from './scenes/pixel/people';

export function Avatar({ code, size = 1, mood = 'idle' }: { code?: string; size?: number; mood?: 'idle' | 'happy' }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const ctx = ref.current?.getContext('2d'), look = lookOf(code);
    if (!ctx || !look) return;
    ctx.clearRect(0, 0, 64, 88);
    ctx.drawImage(portrait(look, mood), 0, 0);
  }, [code, mood]);
  if (!lookOf(code)) return null;
  return <canvas ref={ref} class="avatar" width={64} height={88} style={{ width: `${64 * size}px`, height: `${88 * size}px` }} />;
}

export function Creator({ me, send, done }: { me: PrivateView; send: (type: string, value?: string) => void; done: () => void }) {
  // Sayfa yenilenirse yarım kalan seçim kaybolmasın; sunucuya yalnızca "Hazırım"da gider.
  const draftKey = `ph.draft.${me.id}`;
  const [draft] = useState(() => (localStorage.getItem(draftKey) ?? '').split('|'));
  const [picks, setPicks] = useState(() => decodeAvatar(draft[0]) ?? decodeAvatar(me.avatar) ?? randomAvatar());
  const [perk, setPerk] = useState<PerkId | undefined>(me.perk ?? (isPerk(draft[1] ?? '') ? (draft[1] as PerkId) : undefined));
  const chosen = `${encodeAvatar(picks)}|${perk ?? ''}`;
  useEffect(() => localStorage.setItem(draftKey, chosen), [chosen]);
  const [step, setStep] = useState<'look' | 'perk'>('look');
  const turn = (row: number, by: number) => setPicks(picks.map((v, i) => (i === row ? (v + by + OPTIONS[i]!.values.length) % OPTIONS[i]!.values.length : v)));
  const save = () => {
    send('set_character', chosen);
    done();
    // Bileşen kapanırken taslak yeniden yazılmasın diye sonraki turda silinir.
    setTimeout(() => localStorage.removeItem(draftKey));
  };
  return (
    <div class="card col creator">
      {step === 'look' ? (
        <>
          <h2>Karakterini oluştur</h2>
          <div class="creator-preview"><Avatar code={encodeAvatar(picks)} size={2.2} /></div>
          {OPTIONS.map((o, row) => {
            const value = o.values[picks[row]!]!;
            return (
              <div class="row nowrap creator-row" key={o.label}>
                <button aria-label={`${o.label}: önceki`} onClick={() => turn(row, -1)}>◀</button>
                <span class="grow center">
                  {o.label}: {value.swatch ? <i class="swatch" style={{ background: value.swatch }} /> : <b>{value.name}</b>}
                </span>
                <button aria-label={`${o.label}: sonraki`} onClick={() => turn(row, 1)}>▶</button>
              </div>
            );
          })}
          <div class="popup-actions sticky">
            <button onClick={() => setPicks(randomAvatar())}>🎲 Rastgele</button>
            <button class="primary" onClick={() => setStep('perk')}>Avantaj seç ▶</button>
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
