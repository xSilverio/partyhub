// TV durum sütunu ekleri.
import type { Host } from '../engine/host';
import type { PublicView } from '../engine/views';
import { TvJukebox } from '../jukebox/player';

export function TvExtras({ view, host }: { view: PublicView; host: Host }) {
  return <TvJukebox current={view.jukebox.current} host={host} />;
}
