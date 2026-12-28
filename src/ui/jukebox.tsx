// Telefonun alt Jukebox çekmecesi.
import { useState } from 'preact/hooks';
import type { ControlProps } from './controls';

function SpotifySearch({ me, send }: ControlProps) {
  const [q, setQ] = useState('');
  const [asked, setAsked] = useState('');
  const found = me.search;
  const waiting = !!asked && found?.q !== asked;
  return (
    <div class="col">
      <form
        class="row nowrap"
        onSubmit={(e) => {
          e.preventDefault();
          const query = q.trim().slice(0, 80);
          if (query) send('jb_search', query), setAsked(query);
        }}
      >
        <input class="grow" type="search" placeholder="Spotify'da şarkı ara" value={q} onInput={(e) => setQ(e.currentTarget.value)} />
        <button class="primary">Ara</button>
      </form>
      {waiting && <div class="muted">Aranıyor…</div>}
      {!waiting && found?.error && <div>{found.error}</div>}
      {!waiting && found && !found.error && !found.results.length && <div class="muted">Sonuç yok.</div>}
      {!waiting &&
        found?.results.map((r) => (
          <button class="song" key={r.ref} onClick={() => (send('jb_pick', r.ref), setAsked(''), setQ(''))}>
            <span><b>{r.title}</b><br /><span class="muted">{r.artist}</span></span>
            <span>＋</span>
          </button>
        ))}
    </div>
  );
}

export function JukeboxDrawer(props: ControlProps) {
  const { pub, me, send } = props;
  const [url, setUrl] = useState('');
  const { current, queue, library, spotify } = pub.jukebox;
  return (
    <div class="col">
      <div>{current ? <>▶️ <b>{current.label}</b> · {current.by}</> : <span class="muted">Sırada istek yok.</span>}</div>
      {spotify && <SpotifySearch {...props} />}
      <form
        class="row nowrap"
        onSubmit={(e) => {
          e.preventDefault();
          if (url.trim()) send('jb_add', url.trim()), setUrl('');
        }}
      >
        <input class="grow" placeholder={spotify ? 'YouTube bağlantısı' : 'YouTube / Spotify bağlantısı'} value={url} onInput={(e) => setUrl(e.currentTarget.value)} />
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
