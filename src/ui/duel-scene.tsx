// Düello sahnesi yalnızca kapışan iki telefonda oynar; TV'de oynamaz.
import { useEffect, useRef, useState } from 'preact/hooks';
import type { PrivateView, PublicView } from '../engine/views';
import { useNewcomers } from './newcomers';

// Sahneler ve sesler ağırdır: telefon ancak ilk düelloda indirir.
const load = () => Promise.all([import('./scenes/PixelStage'), import('./scenes/sfx')]).then(([stage, sfx]) => ({ Stage: stage.PixelStage, setVolume: sfx.setVolume }));

export function DuelScene({ pub, me }: { pub: PublicView; me: PrivateView }) {
  const parts = useRef<ReturnType<typeof load> | undefined>(undefined);
  const [kit, setKit] = useState<Awaited<ReturnType<typeof load>> | null>(null);
  const [run, setRun] = useState(0);
  const on = pub.tv.intro !== false;
  const mine = pub.duels.filter((d) => d.a === me.id || d.b === me.id);
  const get = () => (parts.current ??= load().then((k) => (setKit(k), k)));

  // İstek gelince hazırlanır ki kabul edilince beklemeden başlasın.
  const soon = on && mine.some((d) => d.status === 'pending');
  useEffect(() => {
    if (soon) void get().catch(() => (parts.current = undefined));
  }, [soon]);
  useNewcomers(mine.filter((d) => d.status === 'picking').map((d) => d.id), () => {
    if (!on) return;
    void get().then(
      (k) => (k.setVolume(pub.tv.volume ?? 70), setRun((n) => n + 1)),
      () => (parts.current = undefined), // indirilemezse düello sahnesiz sürer
    );
  });

  if (!run || !kit) return null;
  return (
    <div class="phone-scene" key={run} onClick={() => setRun(0)}>
      <kit.Stage game="duel" theme={pub.theme} onDone={() => setRun(0)} />
    </div>
  );
}
