// Karakter penceresindeki seçim düzeninin ortak parçaları: sekmeler, tek dokunuşluk şıklar ve kişi kareleri.
// Ok, +/− ya da açılır liste yerine bunlar kullanılır: art arda dokunmak gerekmez.
import type { ComponentChildren } from 'preact';
import { DUEL_KINDS, DUEL_ROUNDS, type DuelKind } from '../duels';
import type { PublicView } from '../engine/views';
import { DIFFICULTIES, DIFFICULTY_NAMES, type Difficulty } from '../types';
import { Bust } from './avatar';

export function Tabs<T extends string>({ list, value, onPick }: { list: { id: T; icon: string; label: string }[]; value: T; onPick: (id: T) => void }) {
  return (
    <nav class="pick-tabs" style={{ gridTemplateColumns: `repeat(${list.length}, minmax(0, 1fr))` }}>
      {list.map((t) => (
        <button key={t.id} class={t.id === value ? 'on' : ''} aria-pressed={t.id === value} onClick={() => onPick(t.id)}><span>{t.icon}</span>{t.label}</button>
      ))}
    </nav>
  );
}

export function Chips<T extends string | number>({ label, list, value, onPick }: { label: string; list: [T, string][]; value: T; onPick: (v: T) => void }) {
  return (
    <div class="pick-row" role="group" aria-label={label}>
      <div class="muted">{label}</div>
      <div class="pick-chips">
        {list.map(([v, name]) => <button key={v} class={v === value ? 'on' : ''} aria-pressed={v === value} onClick={() => v !== value && onPick(v)}>{name}</button>)}
      </div>
    </div>
  );
}

/** Zorluk tuşları: birden fazlası seçilebilir, en az biri seçili kalır. */
export function Levels({ value, onPick, disabled }: { value: Difficulty[]; onPick: (d: Difficulty) => void; disabled?: boolean }) {
  return (
    <>
      {DIFFICULTIES.map((d) => {
        const on = value.includes(d);
        return <button key={d} disabled={disabled} class={on ? 'on' : ''} aria-pressed={on} onClick={() => onPick(d)}>{DIFFICULTY_NAMES[d]}</button>;
      })}
    </>
  );
}

export interface DuelChoice {
  kind: DuelKind;
  rounds: number;
}
export const DUEL_DEFAULT: DuelChoice = { kind: 'rps', rounds: 1 };
export const challenge = (rival: string, { kind, rounds }: DuelChoice) => `${rival}|${kind}|${rounds}`;

/** İstek gönderilmeden önce: hangi oyun, art arda kaç tur. */
export function DuelSetup({ value, onChange }: { value: DuelChoice; onChange: (v: DuelChoice) => void }) {
  return (
    <>
      <Chips label="Hangi oyun?" list={(Object.keys(DUEL_KINDS) as DuelKind[]).map((k): [DuelKind, string] => [k, `${DUEL_KINDS[k].icon} ${DUEL_KINDS[k].name}`])} value={value.kind} onPick={(kind) => onChange({ ...value, kind })} />
      <Chips label="Art arda kaç tur?" list={DUEL_ROUNDS.map((n): [number, string] => [n, `${n} tur`])} value={value.rounds} onPick={(rounds) => onChange({ ...value, rounds })} />
    </>
  );
}

type Players = PublicView['players'];
export function People({ list, value, onPick, disabled, mark }: { list: Players; value?: string; onPick: (id: string) => void; disabled?: (id: string) => boolean; mark?: (p: Players[number]) => ComponentChildren }) {
  return (
    <div class="pick-people">
      {list.map((p) => (
        <button key={p.id} class={p.id === value ? 'on' : ''} aria-pressed={p.id === value} disabled={disabled?.(p.id)} onClick={() => onPick(p.id)}>
          <Bust code={p.avatar} /><small>{mark?.(p)}{p.name}</small>
        </button>
      ))}
    </div>
  );
}
