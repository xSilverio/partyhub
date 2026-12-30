// Refleks düellosu: süre her telefonun kendi ekranında ölçülür, bağlantı hızı sonucu etkilemez.
import { useEffect, useRef, useState } from 'preact/hooks';
import { EARLY, MIN_REFLEX_MS, showPick } from '../duels';
import type { PrivateGame } from '../engine/views';

export function Reflex({ data, send }: { data: NonNullable<PrivateGame['reflex']>; send: (type: string, value?: string) => void }) {
  const [step, setStep] = useState<'ready' | 'wait' | 'go' | 'sent'>('ready');
  const [mine, setMine] = useState('');
  const shown = useRef(0);

  useEffect(() => {
    if (step !== 'wait') return;
    const timer = setTimeout(() => setStep('go'), data.wait);
    // Ekrandan çıkan oyuncu haksız yere kaybetmesin: tur baştan başlar.
    const away = () => document.visibilityState === 'hidden' && setStep('ready');
    document.addEventListener('visibilitychange', away);
    return () => {
      clearTimeout(timer);
      document.removeEventListener('visibilitychange', away);
    };
  }, [step]);
  useEffect(() => {
    if (step !== 'go') return;
    shown.current = 0;
    const frame = requestAnimationFrame((now) => (shown.current = now));
    return () => cancelAnimationFrame(frame);
  }, [step]);

  const finish = (pick: string) => {
    setMine(pick);
    setStep('sent');
    send('duel_pick', `${data.round}:${pick}`);
  };
  const tap = (e: PointerEvent) => {
    if (step === 'ready') return setStep('wait');
    if (step === 'wait') return finish(EARLY);
    if (step !== 'go') return;
    const ms = shown.current ? Math.round(e.timeStamp - shown.current) : 0;
    finish(ms < MIN_REFLEX_MS ? EARLY : String(ms));
  };
  const text = {
    ready: ['⚡ Hazırsan dokun', `${data.round}. tur`],
    wait: ['Bekle…', 'Yeşil olunca dokun'],
    go: ['DOKUN!', ''],
    sent: [mine === EARLY ? 'Erken dokundun' : showPick(mine), 'Rakip bekleniyor…'],
  }[step];
  return (
    <button class={`reflex ${step}`} onPointerDown={tap}>
      <b>{text[0]}</b>
      <span>{text[1]}</span>
    </button>
  );
}
