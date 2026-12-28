// Telefonun alt Jukebox çekmecesi.
import { useEffect, useState } from 'preact/hooks';
import type { ControlProps } from './controls';

/** Yazmayı bırakınca kendiliğinden arar; sonuca dokunmak sıraya ekler. */
function SpotifySearch({ me, send }: ControlProps) {
  const [q, setQ] = useState('');
  const [asked, setAsked] = useState('');
  const [added, setAdded] = useState('');
  const found = me.search;
  const waiting = !!asked && found?.q !== asked;
  const query = q.trim().slice(0, 80);
  const search = () => {
    if (query.length < 2 || query === asked) return;
    send('jb_search', query);
    setAsked(query);
  };
  useEffect(() => {
    if (!query) return setAsked('');
    const timer = setTimeout(search, 700);
    return () => clearTimeout(timer);
  }, [query]);

  return (
    <div class="col">
      <form class="row nowrap" onSubmit={(e) => (e.preventDefault(), search())}>
        <input
          class="grow"
          type="search"
          enterKeyHint="search"
          placeholder="Şarkı ya da sanatçı ara"
          value={q}
          onInput={(e) => (setQ(e.currentTarget.value), setAdded(''))}
        />
        <button class="primary">Ara</button>
      </form>
      {added && <div>✅ Sıraya eklendi: {added}</div>}
      {waiting && <div class="muted">Aranıyor…</div>}
      {!!asked && !waiting && found?.error && <div>{found.error}</div>}
      {!!asked && !waiting && found && !found.error && !found.results.length && <div class="muted">Sonuç yok.</div>}
      {!!asked &&
        !waiting &&
        found?.results.map((r) => (
          <button class="song" key={r.ref} onClick={() => (send('jb_pick', r.ref), setAdded(r.title), setAsked(''), setQ(''))}>
            {r.image && <img src={r.image} alt="" width={44} height={44} />}
            <span class="grow"><b>{r.title}</b><br /><span class="muted">{r.artist}</span></span>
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
  const link = (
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
  );
  return (
    <div class="col">
      <div>{current ? <>▶️ <b>{current.label}</b> · {current.by}</> : <span class="muted">Sırada istek yok.</span>}</div>
      {spotify ? (
        <>
          <SpotifySearch {...props} />
          <details>
            <summary class="muted">YouTube bağlantısıyla ekle</summary>
            {link}
          </details>
        </>
      ) : (
        <>
          <div class="card">🔎 Şarkı arayarak eklemek için TV ekranında <b>Spotify'a bağlan</b> düğmesine basın.</div>
          {link}
        </>
      )}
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
