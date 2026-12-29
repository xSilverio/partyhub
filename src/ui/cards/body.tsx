// Oyunların kart gövdeleri; telefon ve TV aynı bileşeni kullanır. `me` yoksa TV'dir.
import type { ComponentChildren } from 'preact';
import type { PrivateView, PublicGame, PublicView } from '../../engine/views';
import { Avatar } from '../avatar';
import { Countdown } from '../countdown';
import { EmojiIcon } from '../scenes/PixelIcon';
import { useFit } from './fit';
import { CardFrame } from './frame';
import { levelOf, noteFor } from './notes';
import { TabooWords } from './taboo';

type Players = PublicView['players'];
interface Props {
  g: PublicGame;
  players: Players;
  me?: PrivateView;
}

/** Uzun cümle küçülür, kısa cümle ekranı doldurur. */
const sizeOf = (text: string) => (text.length <= 45 ? 'xl' : text.length <= 90 ? 'l' : text.length <= 170 ? 'm' : 's');
export const Focus = ({ text }: { text?: string }) => (text ? <p class={`gc-focus ${sizeOf(text)}`}>{text}</p> : null);

const Kicker = ({ children }: { children: ComponentChildren }) => <div class="gc-kicker">{children}</div>;

function Person({ id, label, players, tv }: { id?: string; label: string; players: Players; tv: boolean }) {
  const p = players.find((x) => x.id === id);
  if (!p) return null;
  return (
    <div class="gc-person">
      <Avatar code={p.avatar} size={tv ? 0.9 : 0.55} />
      <span><small>{label}</small><b>{p.name}</b></span>
    </div>
  );
}

function Steps({ at, names }: { at: number; names: string[] }) {
  return (
    <ol class="gc-steps">
      {names.map((n, i) => <li key={n} class={i === at ? 'on' : i < at ? 'past' : ''} aria-current={i === at ? 'step' : undefined}>{n}</li>)}
    </ol>
  );
}

/** Takım skorları; telefonda oyuncunun kendi takımı işaretlenir. */
const Teams = ({ g, me }: Pick<Props, 'g' | 'me'>) =>
  g.teams ? (
    <div class="gc-teams">
      {g.teams.map((t) => (
        <span key={t.name} class={`${t.turn ? 'turn' : ''} ${t.name === me?.game?.team ? 'mine' : ''}`}>
          {t.name} <b>{t.score}</b>{t.name === me?.game?.team && <small> takımın</small>}
        </span>
      ))}
    </div>
  ) : null;

/** TV'de şıkları gösterir; telefonda aynı şıklar düğme olarak alttadır. */
const Picks = ({ items }: { items: [tone: string, icon: string, label: string][] }) => (
  <div class="gc-picks">{items.map(([tone, icon, label]) => <span key={label} class={tone}><EmojiIcon emoji={icon} /> {label}</span>)}</div>
);

function Choices({ list, letters }: { list?: string[]; letters?: boolean }) {
  if (!list) return null;
  return (
    <ul class={`gc-choices ${letters ? '' : 'lines'}`}>
      {list.map((c, i) => <li key={c}>{letters && <b>{'ABCDEFGH'[i]}</b>}<span>{c}</span></li>)}
    </ul>
  );
}

function Film({ word }: { word: string }) {
  const ref = useFit<HTMLDivElement>(word);
  return (
    <div class="gc-film">
      <small>Film adı</small>
      <div ref={ref}>{word}</div>
    </div>
  );
}

const stepOf = (phase: string) => (phase === 'write' ? 0 : phase === 'reveal' ? 2 : 1);
/** "3/8" gibi sıra bilgisi başlıkta zaten var. */
const countOf = (title = '') => /\d+\/\d+/.exec(title)?.[0];

function Body({ g, players, me }: Props) {
  const tv = !me;
  const person = (id: string | undefined, label: string) => <Person id={id} label={label} players={players} tv={tv} />;
  const team = me?.game?.team;
  // Yazma aşamasında takım listesi herkese açıktır; telefonda yalnızca kendi takımı okunur.
  const mates = team && g.phase === 'write' ? g.reveal?.lines.find((l) => l.label.startsWith(team))?.names.filter((n) => n !== me?.name).join(', ') : '';
  switch (g.id) {
    case 'nhie':
      return (
        <>
          <Focus text={g.prompt} />
          {tv && g.phase === 'answer' && <Picks items={[['go', '🙋', 'Yaptım'], ['stop', '🙅', 'Yapmadım']]} />}
        </>
      );
    case 'most_likely':
      return (
        <>
          {g.phase === 'vote' && <Kicker>🗳️ {tv ? 'Oylama açık: telefonundan birini seç' : 'Aşağıdan birine oy ver'}</Kicker>}
          <Focus text={g.prompt} />
        </>
      );
    case 'truth_or_dare':
      if (g.phase === 'choose') {
        return (
          <>
            {person(g.activeId, g.activeId === me?.id ? 'Sıra sende' : 'Sırada')}
            {g.activeId !== me?.id && <Picks items={[['truth', '🗣️', 'Doğruluk'], ['dare', '🔥', 'Cesaret']]} />}
          </>
        );
      }
      return (
        <>
          <div class="gc-mode"><EmojiIcon emoji={g.kind === 'dare' ? '🔥' : '🗣️'} /> {g.kind === 'dare' ? 'Cesaret' : 'Doğruluk'}</div>
          {/* Tür rozette yazıyor; başlıkta tekrar edilmez. */}
          <Kicker>{g.title?.split(' · ').filter((_, i) => i !== 1).join(' · ')}</Kicker>
          <Focus text={g.prompt} />
        </>
      );
    case 'know':
      if (!g.subjectId) return null;
      return (
        <>
          {person(g.subjectId, g.subjectId === me?.id ? 'Hedef sensin' : 'Hedef kişi')}
          <Focus text={g.prompt} />
          {tv && <Choices list={g.choices} letters />}
        </>
      );
    case 'whowrote':
      return (
        <>
          <Steps at={stepOf(g.phase)} names={['Yaz', 'Tahmin', 'Sonuç']} />
          {g.focus ? (
            <>
              <p class="gc-context">{g.prompt}</p>
              <Kicker>Cevap {countOf(g.title)}</Kicker>
              <blockquote class={`gc-quote ${sizeOf(g.focus)}`}>“{g.focus}”</blockquote>
            </>
          ) : (
            <Focus text={g.prompt} />
          )}
        </>
      );
    case 'twotruths':
      return (
        <>
          <Steps at={stepOf(g.phase)} names={['Yaz', 'Tahmin', 'Sonuç']} />
          <div class="gc-row">
            {person(g.activeId, `Kimin cümleleri · ${countOf(g.title) ?? ''}`)}
            <Focus text={g.prompt} />
          </div>
          {tv && <Choices list={g.choices} />}
        </>
      );
    case 'lookalike':
      return (
        <>
          <Focus text={g.prompt} />
          {tv && <Lineup g={g} players={players} />}
        </>
      );
    case 'wavelength':
      return (
        <>
          <Kicker>〰️ Ortak kategori</Kicker>
          <Focus text={g.focus ?? g.title} />
          <Teams g={g} me={me} />
          {me && mates && <p class="gc-context">Takım arkadaşların: {mates}</p>}
        </>
      );
    case 'taboo':
      if (me?.game?.card) return <TabooWords card={me.game.card} />;
      return (
        <>
          {g.phase === 'result' ? <Focus text={g.title} /> : person(g.activeId, g.phase === 'ready' ? 'Sırada anlatacak' : 'Anlatıyor')}
          {me && g.phase !== 'result' && <Focus text={me.game?.info?.[0]} />}
          <Teams g={g} me={me} />
        </>
      );
    case 'charades':
      if (g.phase === 'result') return <><Kicker>{g.title}</Kicker>{g.prompt && <Film word={g.prompt} />}</>;
      return (
        <>
          {me?.game?.card ? <Film word={me.game.card.word} /> : person(g.activeId, g.phase === 'ready' ? 'Sırada' : 'Sahnede')}
          <div class="gc-hush">🤫 Konuşmak yok</div>
          {me && !me.game?.card && <Focus text={me.game?.info?.[0]} />}
        </>
      );
    default:
      return (
        <>
          {g.title && <h2 class="gc-title">{g.title}</h2>}
          <Focus text={g.prompt} />
        </>
      );
  }
}

/** Oylanan karakterler yan yana; sonuçta en çok oy alan öne çıkar. */
function Lineup({ g, players }: Pick<Props, 'g' | 'players'>) {
  const size = players.length > 8 ? 1.1 : players.length > 4 ? 1.5 : 2.2;
  return (
    <div class={`roster ${players.length > 8 ? 'crowd' : ''}`}>
      {players.filter((p) => p.avatar).map((p) => {
        const win = g.reveal?.lines.some((l) => l.win && l.label.startsWith(`${p.name} ·`));
        return (
          <figure key={p.id} class={win ? 'win' : ''}><Avatar code={p.avatar} size={size} mood={win ? 'happy' : 'idle'} /><figcaption>{p.name}</figcaption></figure>
        );
      })}
    </div>
  );
}

const toneOf = (g: PublicGame) =>
  g.id === 'vampire' ? `vampire ${g.phase}` : g.id === 'truth_or_dare' && g.kind ? g.kind : '';

export function GameCard({ g, players, me }: Props) {
  // Tabu'nun zorluğu çekilen karta aittir; kartı görmeyenler bilmez.
  const level = me?.game?.card?.level ?? levelOf(g.x);
  // Telefonda sayaç başlıkta durur; düğmelere yer kalır.
  const inHead = !!me && !g.auto;
  return (
    <CardFrame
      game={g.id}
      tone={toneOf(g)}
      level={level}
      x={g.x}
      tags={<>{inHead && <Countdown {...g} />}<span class="gc-round">Tur {g.round}</span></>}
      clock={!inHead && <Countdown {...g} />}
      note={noteFor(g, me)}
    >
      <Body g={g} players={players} me={me} />
    </CardFrame>
  );
}
