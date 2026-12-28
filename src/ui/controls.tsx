// Telefon orta alanı. Oyun kontrolleri Faz 5'te eklenir.
import type { PrivateView, PublicView } from '../engine/views';

export interface ControlProps {
  pub: PublicView;
  me: PrivateView;
  send: (type: string, value?: string) => void;
}

export function Central({ me }: ControlProps) {
  return <p class="muted">Hoş geldin {me.name}. Oyun bekleniyor…</p>;
}

export function DuelMenu(_: ControlProps & { close: () => void }) {
  return <p class="muted">1v1 yakında.</p>;
}
