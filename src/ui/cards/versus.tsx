// İkili oyunlar: Ice Breaker puansız sohbet, Düello puanlı kapışma. Fark ilk bakışta görünsün.
import type { ComponentChildren } from 'preact';
import { DUEL_KINDS, scoreText, showPick } from '../../duels';
import type { PrivateView, PublicView } from '../../engine/views';
import { GAMES } from '../../games';
import { Avatar } from '../avatar';
import { Focus } from './body';
import { EmojiIcon } from '../scenes/PixelIcon';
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
  const kind = duel && DUEL_KINDS[duel.kind];
  const last = duel?.last;
  const hand = (id: string) => {
    const pick = showPick(last?.picks[id]);
    return pick && <span class={`gc-hand ${last!.winnerId === id ? 'win' : ''}`} key={`${duel!.id}${last!.round}`}><EmojiIcon emoji={pick} /></span>;
  };
  return (
    <CardFrame
      game="duel"
      tone="clash"
      tags={<>{duel && duel.rounds > 1 && <span class="gc-round">{duel.round}/{duel.rounds}. tur</span>}<span class="gc-badge">Puanlı</span></>}
      note={{ text: kind ? `${kind.name}: ${kind.how}` : GAMES.duel.rule }}
    >
      <div class="gc-versus">
        <figure><Avatar code={me.avatar} size={0.8} /><figcaption>{me.name}</figcaption>{hand(me.id)}</figure>
        <b>{duel && duel.rounds > 1 && rival ? scoreText(duel, me.id, rival.id) : 'VS'}</b>
        <figure>{rival ? <Avatar code={rival.avatar} size={0.8} /> : <span class="gc-unknown">?</span>}<figcaption>{rival?.name ?? 'Rakip'}</figcaption>{rival && hand(rival.id)}</figure>
      </div>
      {children}
    </CardFrame>
  );
}
