// Gerçek Firebase projesini ve kurallarını doğrular: .env.local doldurup `npm run verify:firebase`.
// Normal testlerde atlanır. Bıraktığı küçük deneme odaları elle silinene dek kalır.
import { describe, expect, it } from 'vitest';
import { resolveFirebase } from '../src/net/config';
import { firebaseTransport } from '../src/net/firebase';
import { playerIdFor, randomToken, roomCode } from '../src/net/ids';
import { roundtrip } from './scenario';

describe.runIf(import.meta.env.MODE === 'live')('canlı Firebase', () => {
  const config = () => {
    const c = resolveFirebase(import.meta.env.VITE_FIREBASE_API_KEY, import.meta.env.VITE_FIREBASE_DATABASE_URL);
    if (!c) throw new Error('.env.local içinde VITE_FIREBASE_API_KEY ve VITE_FIREBASE_DATABASE_URL yok.');
    return c;
  };

  it('oda, komut, gizli durum uçtan uca', async () => {
    await roundtrip(firebaseTransport(config(), 'tv'));
  }, 60000);

  it('başka bir cihaz TV ya da oyuncu yerine geçemez', async () => {
    const tv = firebaseTransport(config(), 'tv2');
    const phone = firebaseTransport(config(), 'phone');
    const spy = firebaseTransport(config(), 'spy');
    const [host, ali, mine] = [randomToken(), randomToken(), randomToken()];
    const code = roomCode(8);
    const id = await playerIdFor(ali);

    await tv.createRoom(code, host);
    await phone.send(code, ali, 'join', { name: 'Ali' });
    await tv.publish(code, host, { v: 1 }, { [id]: { role: 'seer' } });

    await expect(spy.createRoom(code, mine)).rejects.toThrow('room_taken');
    await expect(spy.pull(code, mine)).rejects.toThrow('forbidden');
    await expect(spy.publish(code, mine, { v: 9 }, {})).rejects.toThrow('forbidden');
    expect(await spy.getPrivate(code, mine)).toBeNull();
    expect(await phone.getPrivate(code, ali)).toEqual({ role: 'seer' });
    expect((await tv.pull(code, host)).commands.map((c) => c.type)).toEqual(['join']);

    // Ham SDK ile kurallar doğrudan sınanır.
    const [{ getApp }, d] = await Promise.all([import('firebase/app'), import('firebase/database')]);
    const db = d.getDatabase(getApp('spy'));
    const no = async (work: Promise<unknown>) => expect(work).rejects.toThrow(/permission.denied/i);
    await no(d.get(d.ref(db, `private/${code}/${id}`)));
    await no(d.get(d.ref(db, `cmd/${code}`)));
    await no(d.get(d.ref(db, `players/${code}/${id}`)));
    await no(d.get(d.ref(db, `owners/${code}`)));
    await no(d.get(d.ref(db, 'public')));
    await no(d.set(d.ref(db, `public/${code}`), 'x'));
    await no(d.set(d.ref(db, `cmd/${code}/${id}/s1`), { type: 'leave', body: '{}', at: d.serverTimestamp(), n: 1 }));
    await no(d.set(d.ref(db, `players/${code}/host`), { uid: 'x', token: mine }));
  }, 60000);
});
