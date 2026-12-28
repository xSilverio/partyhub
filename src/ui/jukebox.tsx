// Telefonun alt Jukebox çekmecesi.
import { useState } from 'preact/hooks';
import type { ControlProps } from './controls';

export function JukeboxDrawer({ pub, me, send }: ControlProps) {
  const [url, setUrl] = useState('');
  const { current, queue, library } = pub.jukebox;
  return (
    <div class="col">
      <div>{current ? <>▶️ <b>{current.label}</b> · {current.by}</> : <span class="muted">Şu an çalan yok.</span>}</div>
      <form
        class="row"
        onSubmit={(e) => {
          e.preventDefault();
          if (url.trim()) send('jb_add', url.trim()), setUrl('');
        }}
      >
        <input placeholder="YouTube / Spotify bağlantısı" value={url} onInput={(e) => setUrl(e.currentTarget.value)} />
        <button class="primary">Ekle</button>
      </form>
      {queue.map((t, i) => (
        <div class="row between" key={t.id}>
          <span>{i + 1}. {t.label} · {t.by}</span>
          {(me.isGm || t.by === me.name) && <button onClick={() => send('jb_remove', t.id)}>✕</button>}
        </div>
      ))}
      {me.isGm && current && <button onClick={() => send('jb_next')}>Atla ⏭️</button>}
      {library.length > 0 && <div class="muted">TV'deki dosyalar</div>}
      {library.map((f) => <button key={f} onClick={() => send('jb_add', `local:${f}`)}>{f}</button>)}
    </div>
  );
}
