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
    const code = roomCode(7);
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

    // Yalnızca değişen gider; telefon yine tam görünümü kurar.
    const wait = async (ok: () => Promise<boolean> | boolean) => {
      for (let i = 0; i < 40 && !(await ok()); i++) await new Promise((r) => setTimeout(r, 250));
      expect(await ok()).toBe(true);
    };
    const link = phone.live!(code, () => {});
    expect(await phone.getPublic(code)).toEqual({ v: 1 });
    for (const v of [2, 3, 4]) {
      await tv.publish(code, host, { v, at: v }, { [id]: { role: 'seer' } });
      await wait(async () => ((await phone.getPublic(code)) as { v: number }).v === v);
    }
    await wait(() => link.trouble!() === '');

    // TV kapanınca ve parti silinince telefon bunu öğrenir; silinen partinin içeriği kalmaz.
    const screen = tv.live!(code, () => {});
    screen.close();
    await wait(() => link.trouble!() === 'tv');
    // İçerik veritabanından silinir; açık telefon son ekranı gösterir, TV dönünce sürer.
    expect(await spy.getPublic(code)).toBeNull();
    expect(await phone.getPublic(code)).toEqual({ v: 4, at: 4 });
    expect(await phone.getPrivate(code, ali)).toEqual({ role: 'seer' });
    await tv.createRoom(code, host);
    await tv.publish(code, host, { v: 5 }, { [id]: { role: 'seer' } });
    await wait(async () => link.trouble!() === '' && ((await phone.getPublic(code)) as { v: number }).v === 5);

    // TV'nin bağlantısı koparsa sunucu aynısını kendisi yapar; dönünce içerik eksiksiz geri gelir.
    const sdk = await import('firebase/database');
    const tvDb = sdk.getDatabase((await import('firebase/app')).getApp('tv2'));
    sdk.goOffline(tvDb);
    await wait(async () => link.trouble!() === 'tv' && (await spy.getPublic(code)) === null);
    sdk.goOnline(tvDb);
    await wait(async () => link.trouble!() === '' && ((await spy.getPublic(code)) as { v: number } | null)?.v === 5);
    await tv.closeRoom!(code, host);
    await wait(() => link.trouble!() === 'gone');
    await wait(async () => (await phone.getPublic(code)) === null && (await phone.getPrivate(code, ali)) === null);
    await expect(spy.closeRoom!(code, mine)).rejects.toThrow('forbidden');
    await tv.publish(code, host, { v: 1 }, { [id]: { role: 'seer' } });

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
