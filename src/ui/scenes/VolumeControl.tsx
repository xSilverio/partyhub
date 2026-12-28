import { useState } from 'preact/hooks';
import { previewVolume, setVolume, volume } from './sfx';

/** Yalnızca sahne animasyonlarının sesi; Jukebox/Spotify buradan etkilenmez. */
export function VolumeControl() {
  const [level, setLevel] = useState(volume);
  const change = (next: number) => {
    setLevel(setVolume(next));
    previewVolume();
  };
  return (
    <div class="card row nowrap volume">
      <button aria-label="Sahne sesini kıs" disabled={level <= 0} onClick={() => change(level - 10)}>−</button>
      <span class="grow center">Sahne sesi {level ? `%${level}` : 'kapalı'}</span>
      <button aria-label="Sahne sesini aç" disabled={level >= 100} onClick={() => change(level + 10)}>+</button>
    </div>
  );
}
