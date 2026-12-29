// Telefon tarafı: oturum, heartbeat, yoklama ve komut gönderme.
import { useCallback, useEffect, useRef, useState } from 'preact/hooks';
import { describeSyncError } from '../net/errors';
import type { Live } from '../net/live';
import { sessionStore, startHeartbeat, type Session } from '../net/session';
import { poll, type Transport } from '../net/transport';
import type { PrivateView, PublicView } from '../engine/views';

const SEND_FAILED = 'Gönderilemedi, tekrar dokun.';
const FAST_MS = 900;
const SAFETY_MS = 6000;

export function usePhoneClient(transport: Transport<PublicView, PrivateView>, slot: string) {
  const store = useRef(sessionStore(localStorage, slot)).current;
  const [session, setSession] = useState<Session | null>(() => store.load());
  const [pub, setPub] = useState<PublicView | null>(null);
  const [me, setMe] = useState<PrivateView | null>(null);
  const [message, setMessage] = useState('');

  const link = useRef<{ live?: Live; refresh?: () => void }>({}).current;

  const drop = useCallback((why: string) => {
    setSession(null);
    setPub(null);
    setMe(null);
    setMessage(why);
  }, []);

  useEffect(() => {
    // Önceki odanın verisi yeni oturuma taşınmaz.
    setPub(null);
    setMe(null);
    if (!session) return;
    let dead = false;
    let syncError = '';
    const { code, sessionToken, name } = session;
    let lastJoin = 0;
    let lastPub = '';
    let lastMe = '';
    // TV ile telefon saati farkı: yalnızca yeni yayınlanan durumdan ölçülür.
    let skew: number | undefined;
    const live = transport.live?.(code, (kind) => kind === 'state' && stopPoll.now());
    link.live = live;
    const stopBeat = startHeartbeat(transport as Transport, code, sessionToken);
    const stopPoll = poll(async () => {
      // Arka plandaki telefon sunucuyu yormasın; heartbeat sürer.
      if (document.visibilityState === 'hidden' && lastMe) return;
      let p: PublicView | null;
      let mine: PrivateView | null;
      try {
        [p, mine] = await Promise.all([transport.getPublic(code), transport.getPrivate(code, sessionToken)]);
      } catch (e) {
        if (!dead) setMessage((syncError = describeSyncError(e)));
        throw e;
      }
      // Durdurulmuş döngüden geç gelen yanıt yeni oturumu bozmasın.
      if (dead) return;
      if (syncError) {
        const old = syncError;
        setMessage((m) => (m === old ? '' : m));
        syncError = '';
      }
      if (store.settle(mine?.status)) {
        drop(mine!.status === 'kicked' ? 'GM seni partiden çıkardı.' : 'Partiden ayrıldın.');
        return;
      }
      // İlk katılış ve rejoin; host oyuncuyu görene dek seyrek tekrar.
      if (!mine && Date.now() - lastJoin > 4000) {
        lastJoin = Date.now();
        try {
          await transport.send(code, sessionToken, 'join', { name });
          live?.ping('cmd');
          setMessage('');
        } catch (e) {
          setMessage(String(e).includes('no_room') ? 'Oda bulunamadı. Kodu kontrol et.' : 'Bağlantı hatası.');
        }
      }
      // Değişmeyen veriyle yeniden çizme yok.
      const ps = JSON.stringify(p);
      const ms = JSON.stringify(mine);
      if (ps !== lastPub) {
        if (lastPub && p?.at) skew = Math.min(skew ?? Infinity, Date.now() - p.at);
        if (p?.game?.deadline && skew !== undefined) p.game.deadline += skew;
        setPub(p);
        lastPub = ps;
      }
      if (ms !== lastMe) setMe(mine), (lastMe = ms);
      // Bildirim kanalı açıkken yoklama yalnızca yedektir.
    }, () => (live?.up() && lastMe && lastMe !== 'null' ? SAFETY_MS : FAST_MS));
    link.refresh = stopPoll.now;
    // Telefon yeniden açılınca yedek turu beklenmez.
    const woke = () => document.visibilityState === 'visible' && stopPoll.now();
    document.addEventListener('visibilitychange', woke);
    return () => {
      dead = true;
      stopBeat();
      stopPoll();
      live?.close();
      document.removeEventListener('visibilitychange', woke);
      link.live = link.refresh = undefined;
    };
  }, [session, transport, store, drop]);

  const send = useCallback(
    (type: string, value?: string) => {
      if (!session) return;
      const push = () => transport.send(session.code, session.sessionToken, type, { value });
      // Zayıf bağlantıda bir kez daha denenir; yine olmazsa oyuncu bilsin.
      void push()
        .catch(() => new Promise((r) => setTimeout(r, 800)).then(push))
        .then(() => {
          link.live?.ping('cmd');
          // Kanal yoksa (yerel mod, kopma) sonucu beklemeden bir kez bakılır.
          if (!link.live?.up()) link.refresh?.();
        })
        .catch((e) => {
          console.warn(e);
          setMessage(SEND_FAILED);
          setTimeout(() => setMessage((m) => (m === SEND_FAILED ? '' : m)), 4000);
        });
    },
    [session, transport],
  );

  return {
    session,
    pub,
    me,
    message,
    send,
    join: (code: string, name: string) => setSession(store.join(code, name)),
    /** Ayrılma: komutu gönderir ve oturumu sıfırlar. */
    async leave() {
      if (!session) return;
      try {
        await transport.send(session.code, session.sessionToken, 'leave', {});
        link.live?.ping('cmd');
      } catch (e) {
        // Gönderilemediyse oturum korunur; oyuncu tekrar deneyebilir.
        setMessage(describeSyncError(e));
        return;
      }
      store.settle('left');
      drop('Partiden ayrıldın.');
    },
    cancel() {
      // Yalnızca bağlanma ekranından çıkar; oturum silinmez (sadece left/kicked sıfırlar).
      drop('');
    },
  };
}
