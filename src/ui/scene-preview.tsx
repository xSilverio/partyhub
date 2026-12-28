// Sahne önizlemesi: #/sahne — oyun kurmadan animasyonu tekrar tekrar izlemek için.
import { useEffect, useState } from 'preact/hooks';
import { ICE_DURATION_MS, IceChristmas } from './scenes/ice-christmas';

export function ScenePreview() {
  const [run, setRun] = useState(1);
  useEffect(() => {
    const t = setTimeout(() => setRun(0), ICE_DURATION_MS);
    return () => clearTimeout(t);
  }, [run]);
  return (
    <main class="join col">
      <h1>Sahne önizleme</h1>
      <p class="muted">Ice Breaker · Yılbaşı ({ICE_DURATION_MS / 1000} sn)</p>
      <button class="primary" onClick={() => setRun(run + 1)}>Tekrar oynat ▶</button>
      {run > 0 && (
        <div key={run} class="scene-preview" onClick={() => setRun(0)}>
          <IceChristmas prompt="Bu yıl başına gelen en güzel şey neydi?" />
        </div>
      )}
    </main>
  );
}
