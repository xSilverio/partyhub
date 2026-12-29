// İkili oyunlar: Ice Breaker puansız sohbet, Düello puanlı kapışma. Fark ilk bakışta görünsün.
import type { ComponentChildren } from 'preact';
import type { PrivateView, PublicView } from '../../engine/views';
import { GAMES } from '../../games';
import { Avatar } from '../avatar';
import { Focus } from './body';
import { CardFrame } from './frame';

export function IceBreakerCard({ ice, children }: { ice: NonNullable<PrivateView['ice']>; children: ComponentChildren }) {
  return (
    <CardFrame
      game="ice_breaker"
      tone="calm"
      tags={<><span class="gc-round">{ice.round}. soru</span><span class="gc-badge">Puan yok</span></>}
      note={{ text: `Soruyu yalnızca sen ve ${ice.partner} görüyorsunuz.` }}
    >
      <div class="gc-kicker">💬 {ice.partner} ile sohbet</div>
      <Focus text={ice.question} />
      {children}
    </CardFrame>
  );
}

export function DuelCard({ pub, me, children }: { pub: PublicView; me: PrivateView; children?: ComponentChildren }) {
  const duel = [...pub.duels].reverse().find((d) => d.a === me.id || d.b === me.id);
  const rival = duel && pub.players.find((p) => p.id === (duel.a === me.id ? duel.b : duel.a));
  return (
    <CardFrame game="duel" tone="clash" tags={<span class="gc-badge">Puanlı</span>} note={{ text: GAMES.duel.rule }}>
      <div class="gc-versus">
        <figure><Avatar code={me.avatar} size={0.8} /><figcaption>{me.name}</figcaption></figure>
        <b>VS</b>
        <figure>{rival ? <Avatar code={rival.avatar} size={0.8} /> : <span class="gc-unknown">?</span>}<figcaption>{rival?.name ?? 'Rakip'}</figcaption></figure>
      </div>
      {children}
    </CardFrame>
  );
}
