// Telefon tarafı: oturum, heartbeat, yoklama ve komut gönderme.
import { useCallback, useEffect, useRef, useState } from 'preact/hooks';
import { sessionStore, startHeartbeat, type Session } from '../net/session';
import { poll, type Transport } from '../net/transport';
import type { PrivateView, PublicView } from '../engine/views';

export function usePhoneClient(transport: Transport<PublicView, PrivateView>, slot: string) {
  const store = useRef(sessionStore(localStorage, slot)).current;
  const [session, setSession] = useState<Session | null>(() => store.load());
  const [pub, setPub] = useState<PublicView | null>(null);
  const [me, setMe] = useState<PrivateView | null>(null);
  const [message, setMessage] = useState('');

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
    const { code, sessionToken, name } = session;
    let lastJoin = 0;
    let lastPub = '';
    let lastMe = '';
    const stopBeat = startHeartbeat(transport as Transport, code, sessionToken);
    const stopPoll = poll(async () => {
      const [p, mine] = await Promise.all([transport.getPublic(code), transport.getPrivate(code, sessionToken)]);
      // Durdurulmuş döngüden geç gelen yanıt yeni oturumu bozmasın.
      if (dead) return;
      if (store.settle(mine?.status)) {
        drop(mine!.status === 'kicked' ? 'GM seni partiden çıkardı.' : 'Partiden ayrıldın.');
        return;
      }
      // İlk katılış ve rejoin; host oyuncuyu görene dek seyrek tekrar.
      if (!mine && Date.now() - lastJoin > 4000) {
        lastJoin = Date.now();
        try {
          await transport.send(code, sessionToken, 'join', { name });
          setMessage('');
        } catch (e) {
          setMessage(String(e).includes('no_room') ? 'Oda bulunamadı. Kodu kontrol et.' : 'Bağlantı hatası.');
        }
      }
      // Değişmeyen veriyle yeniden çizme yok.
      const ps = JSON.stringify(p);
      const ms = JSON.stringify(mine);
      if (ps !== lastPub) setPub(p), (lastPub = ps);
      if (ms !== lastMe) setMe(mine), (lastMe = ms);
    }, 900);
    return () => {
      dead = true;
      stopBeat();
      stopPoll();
    };
  }, [session, transport, store, drop]);

  const send = useCallback(
    (type: string, value?: string) => {
      if (session) void transport.send(session.code, session.sessionToken, type, { value }).catch((e) => console.warn(e));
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
      await transport.send(session.code, session.sessionToken, 'leave', {});
      store.settle('left');
      drop('Partiden ayrıldın.');
    },
    cancel() {
      // Yalnızca bağlanma ekranından çıkar; oturum silinmez (sadece left/kicked sıfırlar).
      drop('');
    },
  };
}
