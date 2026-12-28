// TV tarafı oynatıcı: YouTube IFrame, yerel <audio>, Spotify Connect.
import { useEffect, useRef, useState } from 'preact/hooks';
import type { Host } from '../engine/host';
import type { Track } from '../engine/state';
import * as spotify from './spotify';

declare global {
  interface Window {
    YT?: any;
    onYouTubeIframeAPIReady?: () => void;
  }
}

let ytApi: Promise<any> | null = null;
function loadYouTube(): Promise<any> {
  ytApi ??= new Promise((resolve) => {
    window.onYouTubeIframeAPIReady = () => resolve(window.YT);
    const s = document.createElement('script');
    s.src = 'https://www.youtube.com/iframe_api';
    document.head.append(s);
  });
  return ytApi;
}

function YouTube({ track, host }: { track: Track; host: Host }) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let player: any;
    let dead = false;
    const el = document.createElement('div');
    box.current!.append(el);
    void loadYouTube().then((YT) => {
      if (dead) return;
      player = new YT.Player(el, {
        width: '100%',
        height: '100%',
        videoId: track.ref,
        playerVars: { autoplay: 1, playsinline: 1 },
        events: {
          onReady: (e: any) => {
            const title = e.target.getVideoData?.().title;
            if (title) host.command('jb_title', `${track.id}|${title}`);
          },
          onStateChange: (e: any) => e.data === YT.PlayerState.ENDED && host.command('jb_ended', track.id),
          onError: () => host.command('jb_ended', track.id),
        },
      });
    });
    return () => {
      dead = true;
      player?.destroy();
      box.current?.replaceChildren();
    };
  }, [track.id]);
  return <div class="video" ref={box} />;
}

/** Önceki duraklatma bitmeden yeni parça başlatılmasın. */
let pausing: Promise<unknown> = Promise.resolve();

/**
 * Tek Spotify döngüsü: sıradaki parçayı başlatır, bitişini izler ve
 * o an ne çalıyorsa (kuyruk dışı dahil) herkese yayınlar.
 */
function useSpotify(connected: boolean, current: Track | null, host: Host, onError: (m: string) => void) {
  useEffect(() => {
    host.command('jb_spotify', connected ? '1' : '');
  }, [connected]);

  const queued = current?.source === 'spotify' ? current : null;
  useEffect(() => {
    if (!connected) return;
    let started = false;
    let dead = false;
    let timer: ReturnType<typeof setTimeout>;
    const watch = async () => {
      try {
        const s = await spotify.playback();
        if (dead) return;
        host.command('jb_now', s?.title ? JSON.stringify({ title: s.title, artist: s.artist, progress: s.progress, duration: s.duration, playing: s.playing, at: Date.now() }) : '');
        if (queued) {
          if (s?.id === queued.ref && s.playing) started = true;
          else if (started && (!s || s.id !== queued.ref || s.progress === 0)) return host.command('jb_ended', queued.id);
        }
        onError('');
      } catch (e) {
        onError((e as Error).message);
      }
      if (!dead) timer = setTimeout(watch, 3000);
    };
    if (queued) {
      pausing.then(() => spotify.play(queued.ref)).then(() => (dead ? undefined : watch()), (e: Error) => onError(e.message));
    } else {
      void watch();
    }
    return () => {
      dead = true;
      clearTimeout(timer);
      if (queued) pausing = spotify.pause();
    };
  }, [connected, queued?.id]);
}

export function TvJukebox({ current, host }: { current: Track | null; host: Host }) {
  const files = useRef(new Map<string, string>());
  const [error, setError] = useState('');
  const [client, setClient] = useState(spotify.clientId);
  const [connected, setConnected] = useState(spotify.isConnected);
  const localUrl = current?.source === 'local' ? files.current.get(current.ref) : undefined;
  useSpotify(connected, current, host, setError);

  // Yenilemeden sonra dosyalar kaybolur; o parçayı atla.
  useEffect(() => {
    if (current?.source === 'local' && !localUrl) host.command('jb_ended', current.id);
  }, [current?.id]);

  const pick = (list: FileList | null) => {
    for (const f of list ?? []) {
      if (!files.current.has(f.name)) files.current.set(f.name, URL.createObjectURL(f));
    }
    host.command('jb_library', JSON.stringify([...files.current.keys()]));
  };

  return (
    <div class="card col">
      <b>🎵 {current ? current.label : 'Jukebox boş'}</b>
      {current && <div class="muted">İsteyen: {current.by}</div>}
      {current?.source === 'youtube' && <YouTube key={current.id} track={current} host={host} />}
      {localUrl && <audio key={current!.id} src={localUrl} autoplay controls onEnded={() => host.command('jb_ended', current!.id)} />}
      {error && <div>{error}</div>}
      {current && <button onClick={() => host.command('jb_next')}>Atla ⏭️</button>}
      {connected ? (
        <div class="muted">✅ Spotify bağlı: telefonlardan şarkı aranabilir.</div>
      ) : client ? (
        <button class="primary" onClick={() => void spotify.login()}>Spotify'a bağlan (telefondan şarkı ara)</button>
      ) : (
        <div class="muted">Telefondan şarkı aramak için "Kaynaklar" altına Spotify Client ID girin.</div>
      )}
      <details>
        <summary>Kaynaklar</summary>
        <div class="col">
          <label class="muted">
            Yerel müzik dosyaları
            <input type="file" accept="audio/*" multiple onChange={(e) => pick(e.currentTarget.files)} />
          </label>
          <input placeholder="Spotify Client ID" value={client} onChange={(e) => (spotify.setClientId(e.currentTarget.value), setClient(spotify.clientId()))} />
          {connected && <button onClick={() => (spotify.logout(), setConnected(false))}>Spotify bağlantısını kes</button>}
          <div class="muted">Redirect URI: {spotify.redirectUri()}</div>
        </div>
      </details>
    </div>
  );
}
