import { useEffect, useMemo, useState } from 'preact/hooks';
import { createTransport } from '../net';
import { currentTheme } from '../theme';
import { PixelBg } from './scenes/PixelBg';
import { PixelIcon } from './scenes/PixelIcon';
import type { PrivateView, PublicView } from '../engine/views';
import { PartyPicker } from './party-picker';
import { Phone } from './phone';

// Motor, soru kütüphanesi ve sahneler yalnızca TV'ye gerekir; telefon indirmez.
const loadTv = () => import('./tv').then((m) => m.Tv);
const loadPreview = () => import('./scene-preview').then((m) => m.ScenePreview);

function useLazy<T>(load: () => Promise<T>, wanted: boolean): T | null {
  const [found, setFound] = useState<{ value: T } | null>(null);
  useEffect(() => {
    if (wanted && !found) void load().then((value) => setFound({ value }), () => location.reload());
  }, [wanted]);
  return found?.value ?? null;
}

function parseHash() {
  const [path = '', query = ''] = location.hash.replace(/^#/, '').split('?');
  const q = new URLSearchParams(query);
  return { path, room: (q.get('room') ?? '').toUpperCase(), slot: q.get('p') ?? '', party: (q.get('oda') ?? '').toUpperCase() };
}

const Loading = () => <main class="join"><p>Yükleniyor…</p></main>;

export function App() {
  const transport = useMemo(() => createTransport<PublicView, PrivateView>(), []);
  const [route, setRoute] = useState(parseHash);
  useEffect(() => {
    const onHash = () => setRoute(parseHash());
    addEventListener('hashchange', onHash);
    return () => removeEventListener('hashchange', onHash);
  }, []);
  const Tv = useLazy(loadTv, route.path === '/tv' && !!route.party);
  const ScenePreview = useLazy(loadPreview, route.path === '/sahne');

  if (route.path === '/sahne') return ScenePreview ? <ScenePreview /> : <Loading />;
  if (route.path === '/tv') {
    if (!route.party) return <PartyPicker slot={route.slot} />;
    return Tv ? <Tv key={route.party} code={route.party} transport={transport} slot={route.slot} /> : <Loading />;
  }
  if (route.path === '/phone') return <Phone transport={transport} room={route.room} slot={route.slot} />;
  return (
    <main class="join col">
      <PixelBg theme={currentTheme()} fixed />
      <h1>Party Hub</h1>
      <a href="#/tv"><button class="primary"><PixelIcon name="tv" /> Bu ekran TV</button></a>
      <a href="#/phone"><button><PixelIcon name="phone" /> Telefonla katıl</button></a>
    </main>
  );
}
