// TV durum sütunu ekleri.
import { useState } from 'preact/hooks';
import type { Host } from '../engine/host';
import type { PublicView } from '../engine/views';
import { TvJukebox } from '../jukebox/player';

export function TvExtras({ view, host, setup }: { view: PublicView; host: Host; setup: boolean }) {
  return (
    <>
      {setup && <LibraryCard host={host} />}
      <TvJukebox current={view.jukebox.current} playlist={view.jukebox.playlist} host={host} setup={setup} />
    </>
  );
}

/** Soru kütüphanesini dosya olarak indirme ve geri yükleme. */
function LibraryCard({ host }: { host: Host }) {
  const [message, setMessage] = useState('');
  const [custom, setCustom] = useState(() => host.library.custom());

  const download = () => {
    const url = URL.createObjectURL(new Blob([host.library.export()], { type: 'application/json' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = 'party-hub-sorular.json';
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  /** Stoktaki eski sorular atılır ki yeni kütüphane hemen kullanılsın. */
  const changed = (text: string) => (host.clearStock(), setCustom(host.library.custom()), setMessage(text));

  const upload = async (input: HTMLInputElement) => {
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;
    try {
      host.library.import(await file.text());
      changed('Kütüphane yüklendi ✅');
    } catch (e) {
      setMessage(`⚠️ ${e instanceof Error ? e.message : 'Dosya okunamadı.'}`);
    }
  };

  return (
    <details class="card">
      <summary>Soru kütüphanesi{custom ? ' (özel)' : ''}</summary>
      <div class="col">
        <button onClick={download}>⬇️ Dışa aktar</button>
        <label class="col">
          <span class="muted">İçe aktar (.json)</span>
          <input type="file" accept=".json,application/json" onChange={(e) => void upload(e.currentTarget)} />
        </label>
        {custom && (
          <button onClick={() => confirm('Yüklediğin sorular silinip hazır kütüphaneye dönülsün mü?') && (host.library.reset(), changed('Hazır kütüphaneye dönüldü.'))}>
            Varsayılana dön
          </button>
        )}
        {message && <div class="muted">{message}</div>}
      </div>
    </details>
  );
}
