// Telefon tarafı: oturum, heartbeat, yoklama ve komut gönderme.
import { useCallback, useEffect, useRef, useState } from 'preact/hooks';
import { describeSyncError } from '../net/errors';
import type { Live, Trouble } from '../net/live';
import { sessionStore, startHeartbeat, type Session } from '../net/session';
import { poll, type Transport } from '../net/transport';
import type { PrivateView, PublicView } from '../engine/views';

const SEND_FAILED = 'Gönderilemedi, tekrar dokun.';
const FAST_MS = 900;
const SAFETY_MS = 6000;
/** Kısa kopmalar ve TV yenilemesi oyuncuya gösterilmez. */
const TROUBLE_MS = 3000;
const TROUBLE: Record<Trouble, string> = {
  '': '',
  offline: '📡 İnternet bağlantın koptu. Yeniden bağlanılıyor…',
  tv: '📺 TV bağlı değil. TV açılınca parti kaldığı yerden devam eder.',
  gone: '🧹 Bu parti TV\'den silindi. “Vazgeç”e basıp yeni bir partiye katılabilirsin.',
};

export function usePhoneClient(transport: Transport<PublicView, PrivateView>, slot: string) {
  const store = useRef(sessionStore(localStorage, slot)).current;
  const [session, setSession] = useState<Session | null>(() => store.load());
  const [pub, setPub] = useState<PublicView | null>(null);
  const [me, setMe] = useState<PrivateView | null>(null);
  const [message, setMessage] = useState('');

  const [trouble, setTrouble] = useState<Trouble>('');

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
    setTrouble('');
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
    let bad: Trouble = '';
    let since = 0;
    const watch = setInterval(() => {
      const now = live?.trouble?.() ?? '';
      // Uyuyan telefonun bağlantısı uyanınca kurulur; süre o zaman başlar.
      if (now !== bad || document.visibilityState === 'hidden') (bad = now), (since = Date.now());
      if (!bad || bad === 'gone' || Date.now() - since >= TROUBLE_MS) setTrouble(bad);
    }, 500);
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
      if (!mine && !['gone', 'tv'].includes(live?.trouble?.() ?? '') && Date.now() - lastJoin > 4000) {
        lastJoin = Date.now();
        try {
          await transport.send(code, sessionToken, 'join', { name });
          live?.ping('cmd');
          setMessage('');
        } catch (e) {
          // Olmayan oda için deneme sürmez; oyuncu kodu düzeltir. Oturum kaydı silinmez.
          if (String(e).includes('no_room')) return dead ? undefined : drop('Oda bulunamadı. Kodu kontrol et.');
          setMessage('Bağlantı hatası.');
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
      clearInterval(watch);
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
    trouble: TROUBLE[trouble],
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
