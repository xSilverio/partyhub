import { useEffect, useMemo, useState } from 'preact/hooks';
import { createTransport } from '../net';
import { currentTheme } from '../theme';
import { PixelBg } from './scenes/PixelBg';
import { PixelIcon } from './scenes/PixelIcon';
import type { PrivateView, PublicView } from '../engine/views';
import { PartyPicker } from './party-picker';
import { Phone } from './phone';
import { ScenePreview } from './scene-preview';
import { Tv } from './tv';

function parseHash() {
  const [path = '', query = ''] = location.hash.replace(/^#/, '').split('?');
  const q = new URLSearchParams(query);
  return { path, room: (q.get('room') ?? '').toUpperCase(), slot: q.get('p') ?? '', party: (q.get('oda') ?? '').toUpperCase() };
}

export function App() {
  const transport = useMemo(() => createTransport<PublicView, PrivateView>(), []);
  const [route, setRoute] = useState(parseHash);
  useEffect(() => {
    const onHash = () => setRoute(parseHash());
    addEventListener('hashchange', onHash);
    return () => removeEventListener('hashchange', onHash);
  }, []);

  if (route.path === '/sahne') return <ScenePreview />;
  if (route.path === '/tv') {
    return route.party ? <Tv key={route.party} code={route.party} transport={transport} slot={route.slot} /> : <PartyPicker slot={route.slot} />;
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
