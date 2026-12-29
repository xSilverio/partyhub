// Bütün oyunların ortak kart iskeleti. Üst: oyun adı, tur, zorluk, süre. Orta: odak. Alt: kural ya da gizlilik.
import type { ComponentChildren } from 'preact';
import { infoOf, type GameMode } from '../../games';
import { MULTIPLIERS } from '../../score';
import { DIFFICULTY_NAMES, type Difficulty, type ScoreKey } from '../../types';
import { EmojiIcon } from '../scenes/PixelIcon';
import type { Note } from './notes';
import './cards.css';

export function LevelBadge({ level, x }: { level: Difficulty; x?: number }) {
  return <span class={`gc-level ${level}`}>{DIFFICULTY_NAMES[level]} ×{x ?? MULTIPLIERS[level]}</span>;
}

interface Props {
  game: ScoreKey;
  mode?: GameMode;
  /** Renk tonu: gece, doğruluk, cesaret… (bkz. cards.css). */
  tone?: string;
  level?: Difficulty;
  x?: number;
  /** Tur ya da soru numarası gibi kısa etiketler. */
  tags?: ComponentChildren;
  clock?: ComponentChildren;
  note?: Note;
  children?: ComponentChildren;
}

export function CardFrame({ game, mode, tone = '', level, x, tags, clock, note, children }: Props) {
  return (
    <article class={`game-card ${tone}`} data-game={game}>
      <header class="gc-head">
        <span class="gc-name"><EmojiIcon emoji={infoOf(game, mode).icon} /> {infoOf(game, mode).name}</span>
        <span class="gc-tags">
          {tags}
          {level && <LevelBadge level={level} x={x} />}
        </span>
      </header>
      {clock}
      <div class="gc-body">{children}</div>
      {note && (
        <footer class={`gc-foot ${note.secret ? 'secret' : ''}`}>
          {note.secret && <b class="gc-lock">🔒 {note.secret}</b>}
          <span>{note.text}</span>
        </footer>
      )}
    </article>
  );
}
