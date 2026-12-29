/** Yalnızca sahne animasyonlarının sesi; Jukebox/Spotify buradan etkilenmez. */
export function VolumeControl({ level, change }: { level: number; change: (n: number) => void }) {
  return (
    <div class="card row nowrap volume">
      <button aria-label="Sahne sesini kıs" disabled={level <= 0} onClick={() => change(level - 10)}>−</button>
      <span class="grow center">Sahne sesi {level ? `%${level}` : 'kapalı'}</span>
      <button aria-label="Sahne sesini aç" disabled={level >= 100} onClick={() => change(level + 10)}>+</button>
    </div>
  );
}
